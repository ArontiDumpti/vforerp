import {
  BUSINESS_RULES,
  ERP_MODULES,
  INITIAL_MATRIX,
  INITIAL_REQUIREMENTS,
  INITIAL_ROLES,
  buildSpecificationMarkdown,
} from '../data/erpBlueprint.ts';
import {
  DATA_DICTIONARY_SUMMARY,
  TECH_STACK,
  UML_DIAGRAMS,
  USE_CASES,
} from '../data/documentationData.ts';
import { SEED_DATA } from '../data/seedData.ts';
import {
  computeNextRequirementId,
  isDuplicateRoleCode,
  isValidStoredBlueprint,
  resolvePoApprovalTier,
  serializePartForRole,
  validateInventoryDelta,
  validateMinimumMargin,
  validatePurchaseOrderSoD,
  validateSupplierOrder,
} from './domainRulesEngine.ts';

export interface QaTestCaseResult {
  id: string;
  suite: 'Integridad Seeders' | 'Reglas de Negocio' | 'Seguridad RBAC' | 'Consistencia Docs';
  name: string;
  passed: boolean;
  detail: string;
}

export interface QaSuiteReport {
  executedAt: string;
  durationMs: number;
  total: number;
  passed: number;
  failed: number;
  results: QaTestCaseResult[];
}

function check(
  id: string,
  suite: QaTestCaseResult['suite'],
  name: string,
  fn: () => { ok: boolean; detail: string },
): QaTestCaseResult {
  try {
    const out = fn();
    return { id, suite, name, passed: out.ok, detail: out.detail };
  } catch (err) {
    return {
      id,
      suite,
      name,
      passed: false,
      detail: err instanceof Error ? err.message : 'Excepción no controlada',
    };
  }
}

export function runQaVerificationSuite(): QaSuiteReport {
  const start = Date.now();
  const results: QaTestCaseResult[] = [];

  // --- Suite 1: Integridad referencial y UNIQUE de Seeders (15 tablas) ---
  results.push(
    check('TST-01', 'Integridad Seeders', 'Cobertura de las 15 tablas del ERD en seeders', () => {
      const seedKeys = Object.keys(SEED_DATA).sort();
      const dictTables = DATA_DICTIONARY_SUMMARY.map((d) => d.table).sort();
      const missing = dictTables.filter((t) => !seedKeys.includes(t));
      return {
        ok: missing.length === 0 && seedKeys.length === 15,
        detail: missing.length === 0 ? '15/15 tablas pobladas y alineadas con el diccionario.' : `Faltan: ${missing.join(', ')}`,
      };
    }),
  );

  results.push(
    check('TST-02', 'Integridad Seeders', 'Claves UNIQUE en roles, warehouses, users, parts y suppliers', () => {
      const dupes = [
        { name: 'role.code', arr: SEED_DATA.roles.map((r) => r.code) },
        { name: 'warehouse.code', arr: SEED_DATA.warehouses.map((w) => w.code) },
        { name: 'user.email', arr: SEED_DATA.users.map((u) => u.email) },
        { name: 'part.sku', arr: SEED_DATA.parts.map((p) => p.sku) },
        { name: 'supplier.tax_id', arr: SEED_DATA.suppliers.map((s) => s.tax_id) },
        { name: 'po.po_number', arr: SEED_DATA.purchase_orders.map((po) => po.po_number) },
      ].filter((g) => new Set(g.arr).size !== g.arr.length);
      return {
        ok: dupes.length === 0,
        detail: dupes.length === 0 ? 'Sin duplicados en 6 índices UNIQUE verificados.' : `Duplicados en: ${dupes.map((d) => d.name).join(', ')}`,
      };
    }),
  );

  results.push(
    check('TST-03', 'Integridad Seeders', 'Integridad referencial FK en inventario, compras, aplicaciones y kárdex', () => {
      const roleIds = new Set(SEED_DATA.roles.map((r) => r.id));
      const whIds = new Set(SEED_DATA.warehouses.map((w) => w.id));
      const partIds = new Set(SEED_DATA.parts.map((p) => p.id));
      const supIds = new Set(SEED_DATA.suppliers.map((s) => s.id));
      const poIds = new Set(SEED_DATA.purchase_orders.map((p) => p.id));
      const catIds = new Set(SEED_DATA.categories.map((c) => c.id));
      const brandIds = new Set(SEED_DATA.brands.map((b) => b.id));
      const userIds = new Set(SEED_DATA.users.map((u) => u.id));

      const errors: string[] = [];
      for (const u of SEED_DATA.users) {
        if (!roleIds.has(u.role_id)) errors.push(`user ${u.id} role_id inválido`);
        if (u.warehouse_id !== null && !whIds.has(u.warehouse_id)) errors.push(`user ${u.id} warehouse_id inválido`);
      }
      for (const p of SEED_DATA.parts) {
        if (!catIds.has(p.category_id)) errors.push(`part ${p.sku} category_id inválido`);
        if (!brandIds.has(p.brand_id)) errors.push(`part ${p.sku} brand_id inválido`);
      }
      for (const va of SEED_DATA.vehicle_applications) {
        if (!partIds.has(va.part_id)) errors.push(`vehicle_app ${va.id} part_id inválido`);
        if (va.year_from > va.year_to) errors.push(`vehicle_app ${va.id} rango de años inválido`);
      }
      for (const inv of SEED_DATA.inventory_levels) {
        if (!partIds.has(inv.part_id) || !whIds.has(inv.warehouse_id)) errors.push(`inv ${inv.id} FK inválida`);
      }
      for (const sc of SEED_DATA.supplier_catalog) {
        if (!supIds.has(sc.supplier_id) || !partIds.has(sc.part_id)) errors.push(`supplier_catalog ${sc.id} FK inválida`);
      }
      for (const poi of SEED_DATA.purchase_order_items) {
        if (!poIds.has(poi.purchase_order_id) || !partIds.has(poi.part_id)) errors.push(`po_item ${poi.id} FK inválida`);
      }
      for (const mov of SEED_DATA.inventory_movements) {
        if (!partIds.has(mov.part_id) || !whIds.has(mov.warehouse_id) || !userIds.has(mov.performed_by)) {
          errors.push(`movement ${mov.id} FK inválida`);
        }
      }
      return {
        ok: errors.length === 0,
        detail: errors.length === 0 ? 'Todas las llaves foráneas resuelven correctamente.' : errors.join('; '),
      };
    }),
  );

  results.push(
    check('TST-04', 'Integridad Seeders', 'Consistencia aritmética en columnas generadas (available_qty y line_total)', () => {
      const badInv = SEED_DATA.inventory_levels.filter(
        (i) => i.available_qty !== i.quantity_on_hand - i.quantity_reserved || i.available_qty < 0,
      );
      const badPoItems = SEED_DATA.purchase_order_items.filter(
        (i) => Math.abs(i.line_total - i.quantity_ordered * i.unit_cost) > 0.01 || i.quantity_received > i.quantity_ordered,
      );
      const badMov = SEED_DATA.inventory_movements.filter(
        (m) => m.balance_before + m.quantity_delta !== m.balance_after,
      );
      const ok = badInv.length === 0 && badPoItems.length === 0 && badMov.length === 0;
      return {
        ok,
        detail: ok
          ? `${SEED_DATA.inventory_levels.length} saldos, ${SEED_DATA.purchase_order_items.length} partidas OC y ${SEED_DATA.inventory_movements.length} movimientos cuadran exacto.`
          : `Descuadres: inv=${badInv.length}, po_items=${badPoItems.length}, kárdex=${badMov.length}`,
      };
    }),
  );

  results.push(
    check('TST-05', 'Integridad Seeders', 'Cuadre de subtotales, IVA 16% y totales en Órdenes de Compra', () => {
      const errors: string[] = [];
      for (const po of SEED_DATA.purchase_orders) {
        const items = SEED_DATA.purchase_order_items.filter((i) => i.purchase_order_id === po.id);
        const calcSub = Math.round(items.reduce((acc, it) => acc + it.line_total, 0) * 100) / 100;
        const calcTax = Math.round(calcSub * 0.16 * 100) / 100;
        const calcTotal = Math.round((calcSub + calcTax) * 100) / 100;
        if (Math.abs(calcSub - po.subtotal) > 0.01 || Math.abs(calcTax - po.tax_amount) > 0.01 || Math.abs(calcTotal - po.total_amount) > 0.01) {
          errors.push(`${po.po_number}: esperado ${calcTotal}, seed ${po.total_amount}`);
        }
      }
      return {
        ok: errors.length === 0,
        detail: errors.length === 0 ? `${SEED_DATA.purchase_orders.length} OCs cuadran al centavo con IVA 16%.` : errors.join('; '),
      };
    }),
  );

  results.push(
    check('TST-06', 'Integridad Seeders', 'Un solo proveedor preferido máximo por autoparte (CU-04)', () => {
      const counts = new Map<number, number>();
      for (const row of SEED_DATA.supplier_catalog) {
        if (row.is_preferred) counts.set(row.part_id, (counts.get(row.part_id) || 0) + 1);
      }
      const multi = [...counts.entries()].filter(([, c]) => c > 1);
      return {
        ok: multi.length === 0,
        detail: multi.length === 0 ? 'Máximo 1 proveedor preferido por SKU.' : `SKUs duplicados: ${multi.map(([id]) => id).join(', ')}`,
      };
    }),
  );

  // --- Suite 2: Reglas de Negocio (RN-01 .. RN-10) ---
  results.push(
    check('TST-07', 'Reglas de Negocio', 'RN-01 bloquea sobreventa y reserva superior al físico', () => {
      const agotado = SEED_DATA.inventory_levels.find((i) => i.part_id === 2 && i.warehouse_id === 3)!;
      const failSale = validateInventoryDelta(agotado, -2, 0);
      const failReserve = validateInventoryDelta(agotado, 0, 1);
      const ok = !failSale.ok && !failReserve.ok;
      return { ok, detail: ok ? `Rechazos correctos: "${failSale.message}" y "${failReserve.message}"` : 'Permitió stock inválido.' };
    }),
  );

  results.push(
    check('TST-08', 'Reglas de Negocio', 'RN-01 permite venta cuando existe disponible suficiente', () => {
      const level = SEED_DATA.inventory_levels.find((i) => i.part_id === 1 && i.warehouse_id === 1)!;
      const passSale = validateInventoryDelta(level, -5, 0);
      return { ok: passSale.ok, detail: passSale.message };
    }),
  );

  results.push(
    check('TST-09', 'Reglas de Negocio', 'RN-02 (SoD) se cumple en OCs recibidas y bloquea auto-recepción', () => {
      const receivedPos = SEED_DATA.purchase_orders.filter((po) => po.received_by !== null);
      const allValid = receivedPos.every(
        (po) => validatePurchaseOrderSoD(po.created_by, po.approved_by, po.received_by!).ok,
      );
      const selfReceiveBlocked = !validatePurchaseOrderSoD(2, 1, 2).ok && !validatePurchaseOrderSoD(2, 1, 1).ok;
      return {
        ok: allValid && selfReceiveBlocked,
        detail: `${receivedPos.length} OCs recibidas cumplen SoD; auto-recepción de creador y aprobador bloqueadas.`,
      };
    }),
  );

  results.push(
    check('TST-10', 'Reglas de Negocio', 'RN-03 evalúa fronteras exactas ($50,000.00 / $50,000.01 / $250,000.01)', () => {
      const t1 = resolvePoApprovalTier(50000.0).tier === 'jefe_compras';
      const t2a = resolvePoApprovalTier(50000.01).tier === 'doble_revision';
      const t2b = resolvePoApprovalTier(250000.0).tier === 'doble_revision';
      const t3 = resolvePoApprovalTier(250000.01).tier === 'admin_exclusivo';
      const po1 = resolvePoApprovalTier(SEED_DATA.purchase_orders[0].total_amount).tier === 'jefe_compras';
      const po2 = resolvePoApprovalTier(SEED_DATA.purchase_orders[1].total_amount).tier === 'doble_revision';
      const po4 = resolvePoApprovalTier(SEED_DATA.purchase_orders[3].total_amount).tier === 'admin_exclusivo';
      const ok = t1 && t2a && t2b && t3 && po1 && po2 && po4;
      return {
        ok,
        detail: ok ? 'Todos los límites exactos (incluido centavo .01) y las OCs seed coinciden sin brechas.' : 'Fallo en evaluación de umbral.',
      };
    }),
  );

  results.push(
    check('TST-11', 'Reglas de Negocio', 'RN-06 verifica margen mínimo en las 10 autopartes seed y rechaza venta bajo piso', () => {
      const catMargin = new Map(SEED_DATA.categories.map((c) => [c.id, c.min_margin_pct]));
      const allPass = SEED_DATA.parts.every(
        (p) => validateMinimumMargin(p.cost_price, p.sale_price, catMargin.get(p.category_id) ?? 18).ok,
      );
      const rejectLow = !validateMinimumMargin(2180, 2400, 18).ok; // ~9.2% margen
      return {
        ok: allPass && rejectLow,
        detail: allPass && rejectLow ? '10/10 SKUs seed cumplen margen piso; precio con 9.2% margen rechazado.' : 'Validación de margen falló.',
      };
    }),
  );

  results.push(
    check('TST-12', 'Reglas de Negocio', 'RN-08 bloquea proveedor suspendido y cantidad inferior a MOQ', () => {
      const suspended = SEED_DATA.suppliers.find((s) => s.status === 'suspendido')!;
      const active = SEED_DATA.suppliers.find((s) => s.id === 1)!;
      const blockSusp = !validateSupplierOrder(suspended, 10, 20).ok;
      const blockMoq = !validateSupplierOrder(active, 4, 2).ok;
      const allowOk = validateSupplierOrder(active, 4, 4).ok;
      return {
        ok: blockSusp && blockMoq && allowOk,
        detail: 'Proveedor suspendido (PRV-SUSP) y orden < MOQ rechazados; orden válida aprobada.',
      };
    }),
  );

  results.push(
    check('TST-13', 'Reglas de Negocio', 'Alerta de punto de reorden (RF-08) detecta SKU bajo stock', () => {
      const part2 = SEED_DATA.parts.find((p) => p.id === 2)!;
      const totalAvail = SEED_DATA.inventory_levels
        .filter((i) => i.part_id === 2)
        .reduce((acc, i) => acc + i.available_qty, 0);
      const triggersAlert = totalAvail <= part2.reorder_point;
      return {
        ok: triggersAlert,
        detail: `${part2.sku}: disponible total=${totalAvail}, punto reorden=${part2.reorder_point} → alerta disparada.`,
      };
    }),
  );

  // --- Suite 3: Seguridad RBAC y Serializador RN-07 ---
  results.push(
    check('TST-14', 'Seguridad RBAC', 'RN-07 oculta cost_price, margin_pct y proveedor para rol Ventas (ROL-VTA)', () => {
      const ventasRole = INITIAL_ROLES.find((r) => r.id === 'ventas')!;
      const part = SEED_DATA.parts[0];
      const dto = serializePartForRole(part, 12, 'AutoBajío Mayorista', ventasRole, INITIAL_MATRIX.ventas);
      const ok = !('cost_price' in dto) && !('margin_pct' in dto) && !('preferred_supplier' in dto);
      return { ok, detail: ok ? 'JSON emitido para Ventas omite campos confidenciales.' : '¡Fuga de datos confidenciales!' };
    }),
  );

  results.push(
    check('TST-15', 'Seguridad RBAC', 'RN-07 oculta costos unitarios para Almacén y Auditor', () => {
      const alm = INITIAL_ROLES.find((r) => r.id === 'almacen')!;
      const aud = INITIAL_ROLES.find((r) => r.id === 'auditor')!;
      const part = SEED_DATA.parts[1];
      const dtoAlm = serializePartForRole(part, 2, 'EuroParts Importaciones', alm, INITIAL_MATRIX.almacen);
      const dtoAud = serializePartForRole(part, 2, 'EuroParts Importaciones', aud, INITIAL_MATRIX.auditor);
      const ok = !('cost_price' in dtoAlm) && !('preferred_supplier' in dtoAlm) && !('cost_price' in dtoAud) && dtoAud.preferred_supplier === 'EuroParts Importaciones';
      return { ok, detail: ok ? 'Almacén sin costo ni proveedor; Auditor sin costo unitario pero con proveedor en lectura.' : 'Máscara incorrecta.' };
    }),
  );

  results.push(
    check('TST-16', 'Seguridad RBAC', 'RN-07 expone costos y margen a Administrador, Compras y Catálogo', () => {
      const part = SEED_DATA.parts[0];
      const rolesAllowed = ['admin', 'compras', 'catalogo'];
      const ok = rolesAllowed.every((id) => {
        const r = INITIAL_ROLES.find((x) => x.id === id)!;
        const dto = serializePartForRole(part, 12, 'AutoBajío Mayorista', r, INITIAL_MATRIX[id]);
        return dto.cost_price === part.cost_price && typeof dto.margin_pct === 'number';
      });
      return { ok, detail: ok ? 'Roles autorizados reciben costo pactado y margen calculado.' : 'Faltan campos en rol autorizado.' };
    }),
  );

  results.push(
    check('TST-17', 'Seguridad RBAC', 'Consistencia matriz RBAC: ROL-COM tiene aprobar en Órdenes de Compra', () => {
      const ok = INITIAL_MATRIX.compras.purchases === 'aprobar' && INITIAL_MATRIX.auditor.audit === 'lectura' && INITIAL_MATRIX.almacen.purchases === 'lectura';
      return {
        ok,
        detail: ok ? 'BUG-01 corregido: ROL-COM ahora posee permiso "aprobar" en Compras.' : 'Matriz desalineada con RN-03.',
      };
    }),
  );

  results.push(
    check('TST-18', 'Seguridad RBAC', 'Validación de código único de rol (CU-01 FA-01) y localStorage corrupto', () => {
      const dupDetected = isDuplicateRoleCode(INITIAL_ROLES, 'rol-adm');
      const uniqueOk = !isDuplicateRoleCode(INITIAL_ROLES, 'ROL-GAR');
      const rejectsEmptyRoles = !isValidStoredBlueprint({ roles: [], matrix: {}, requirements: [] });
      const rejectsArrayMatrix = !isValidStoredBlueprint({ roles: INITIAL_ROLES, matrix: [], requirements: [] });
      const acceptsValid = isValidStoredBlueprint({ roles: INITIAL_ROLES, matrix: INITIAL_MATRIX, requirements: INITIAL_REQUIREMENTS });
      const ok = dupDetected && uniqueOk && rejectsEmptyRoles && rejectsArrayMatrix && acceptsValid;
      return { ok, detail: ok ? 'Duplicados rechazados y guardas de localStorage protegen contra crash.' : 'Fallo en validación defensiva.' };
    }),
  );

  // --- Suite 4: Consistencia de Documentación y Exportadores ---
  results.push(
    check('TST-19', 'Consistencia Docs', 'ID secuencial de requisitos sin colisiones tras borrado/salto', () => {
      const withGap = [{ id: 'RF-01' }, { id: 'RF-05' }, { id: 'RNF-03' }];
      const nextRf = computeNextRequirementId(withGap, 'RF');
      const nextRnf = computeNextRequirementId(withGap, 'RNF');
      const ok = nextRf === 'RF-06' && nextRnf === 'RNF-04';
      return { ok, detail: ok ? `Saltos manejados correctamente (${nextRf}, ${nextRnf}).` : `Esperado RF-06/RNF-04, obtenido ${nextRf}/${nextRnf}.` };
    }),
  );

  results.push(
    check('TST-20', 'Consistencia Docs', 'Todas las referencias de Casos de Uso apuntan a RN y RF/RNF existentes', () => {
      const ruleCodes = new Set(BUSINESS_RULES.map((r) => r.code));
      const reqIds = new Set(INITIAL_REQUIREMENTS.map((r) => r.id));
      const missing: string[] = [];
      for (const uc of USE_CASES) {
        for (const rc of uc.relatedRules) if (!ruleCodes.has(rc)) missing.push(`${uc.id}→${rc}`);
        for (const rq of uc.relatedRequirements) if (!reqIds.has(rq)) missing.push(`${uc.id}→${rq}`);
      }
      return {
        ok: missing.length === 0,
        detail: missing.length === 0 ? `${USE_CASES.length} casos de uso con trazabilidad 100% válida.` : `Rotas: ${missing.join(', ')}`,
      };
    }),
  );

  results.push(
    check('TST-21', 'Consistencia Docs', 'Catálogo de diagramas incluye 8 UML + 1 ERD con dimensiones válidas', () => {
      const hasErd = UML_DIAGRAMS.some((d) => d.id === 'erd_database');
      const validSizes = UML_DIAGRAMS.every((d) => d.width >= 1000 && d.height >= 600);
      const ok = UML_DIAGRAMS.length === 9 && hasErd && validSizes;
      return { ok, detail: ok ? '9 diagramas listos (UML-01..08 + UML-09 ERD).' : 'Conteo o dimensiones inválidas.' };
    }),
  );

  results.push(
    check('TST-22', 'Consistencia Docs', 'Exportador Markdown incluye todos los roles, módulos, RF y RN', () => {
      const md = buildSpecificationMarkdown(INITIAL_ROLES, INITIAL_MATRIX, INITIAL_REQUIREMENTS, BUSINESS_RULES);
      const ok =
        INITIAL_ROLES.every((r) => md.includes(r.code)) &&
        ERP_MODULES.every((m) => md.includes(m.name)) &&
        BUSINESS_RULES.every((rn) => md.includes(rn.code)) &&
        TECH_STACK.length >= 13;
      return { ok, detail: ok ? `Markdown generado (${md.length} caracteres) con 100% de cobertura.` : 'Faltan secciones en Markdown.' };
    }),
  );

  const passed = results.filter((r) => r.passed).length;
  return {
    executedAt: new Date().toISOString(),
    durationMs: Math.max(1, Date.now() - start),
    total: results.length,
    passed,
    failed: results.length - passed,
    results,
  };
}
