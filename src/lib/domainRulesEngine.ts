import {
  type PermissionLevel,
  type RequirementItem,
  type RoleDefinition,
} from '../data/erpBlueprint.ts';
import type { SeedInventoryLevel, SeedPart, SeedSupplier } from '../data/seedData.ts';

export interface RuleResult {
  ok: boolean;
  code: string;
  message: string;
}

/**
 * RN-01: Stock físico nunca negativo ni inferior al reservado.
 */
export function validateInventoryDelta(
  level: Pick<SeedInventoryLevel, 'quantity_on_hand' | 'quantity_reserved'>,
  deltaOnHand: number,
  deltaReserved = 0,
): RuleResult {
  const nextOnHand = level.quantity_on_hand + deltaOnHand;
  const nextReserved = level.quantity_reserved + deltaReserved;
  if (nextOnHand < 0) {
    return { ok: false, code: 'RN-01', message: `Stock físico negativo rechazado (${nextOnHand}).` };
  }
  if (nextReserved < 0) {
    return { ok: false, code: 'RN-01', message: `Stock reservado negativo rechazado (${nextReserved}).` };
  }
  if (nextReserved > nextOnHand) {
    return {
      ok: false,
      code: 'RN-01',
      message: `Reservado (${nextReserved}) no puede superar existencia física (${nextOnHand}).`,
    };
  }
  return { ok: true, code: 'RN-01', message: `Saldo válido: disponible = ${nextOnHand - nextReserved}.` };
}

/**
 * RN-02: Segregación de funciones (SoD) entre quien crea/aprueba una OC y quien recibe en almacén.
 */
export function validatePurchaseOrderSoD(
  createdByUserId: number,
  approvedByUserId: number | null,
  receiverUserId: number,
): RuleResult {
  if (receiverUserId === createdByUserId) {
    return { ok: false, code: 'RN-02', message: 'Conflicto SoD: el creador de la OC no puede recibirla.' };
  }
  if (approvedByUserId !== null && receiverUserId === approvedByUserId) {
    return { ok: false, code: 'RN-02', message: 'Conflicto SoD: el aprobador de la OC no puede recibirla.' };
  }
  return { ok: true, code: 'RN-02', message: 'Segregación SoD cumplida.' };
}

export type ApprovalTier = 'jefe_compras' | 'doble_revision' | 'admin_exclusivo';

/**
 * RN-03: Aprobación escalonada por monto exacto de la OC (sin brechas entre $50,000.00 y $50,000.01).
 */
export function resolvePoApprovalTier(totalAmount: number): { tier: ApprovalTier; label: string } {
  const rounded = Math.round(totalAmount * 100) / 100;
  if (rounded <= 50000) {
    return { tier: 'jefe_compras', label: 'Autoriza Jefe de compras (<= $50,000.00 MXN)' };
  }
  if (rounded <= 250000) {
    return { tier: 'doble_revision', label: 'Requiere doble revisión con Dirección ($50,000.01 – $250,000.00 MXN)' };
  }
  return { tier: 'admin_exclusivo', label: 'Autorización exclusiva de Administración (> $250,000.00 MXN)' };
}

/**
 * RN-06: Protección de margen mínimo de venta sobre costo (default 18%).
 */
export function validateMinimumMargin(
  costPrice: number,
  salePrice: number,
  minMarginPct = 18,
): RuleResult {
  if (salePrice <= 0 || costPrice < 0) {
    return { ok: false, code: 'RN-06', message: 'Precio de venta y costo deben ser positivos.' };
  }
  const marginPct = ((salePrice - costPrice) / salePrice) * 100;
  if (marginPct < minMarginPct) {
    return {
      ok: false,
      code: 'RN-06',
      message: `Margen (${marginPct.toFixed(1)}%) por debajo del piso permitido (${minMarginPct}%).`,
    };
  }
  return { ok: true, code: 'RN-06', message: `Margen válido: ${marginPct.toFixed(1)}%.` };
}

/**
 * RN-08: Proveedor activo y respeto a MOQ vigente.
 */
export function validateSupplierOrder(
  supplier: Pick<SeedSupplier, 'status' | 'trade_name'>,
  moq: number,
  quantityOrdered: number,
): RuleResult {
  if (supplier.status !== 'activo') {
    return {
      ok: false,
      code: 'RN-08',
      message: `Proveedor ${supplier.trade_name} tiene estatus "${supplier.status}" y no puede recibir órdenes.`,
    };
  }
  if (quantityOrdered < moq) {
    return {
      ok: false,
      code: 'RN-08',
      message: `Cantidad (${quantityOrdered}) inferior al MOQ vigente (${moq}).`,
    };
  }
  return { ok: true, code: 'RN-08', message: 'Proveedor activo y MOQ cumplido.' };
}

export interface SerializedPartDto {
  sku: string;
  name: string;
  available_qty: number;
  sale_price: number;
  cost_price?: number;
  margin_pct?: number;
  preferred_supplier?: string;
}

/**
 * RN-07: Serializador DTO que omite campos confidenciales según el rol antes de emitir respuesta JSON.
 */
export function serializePartForRole(
  part: Pick<SeedPart, 'sku' | 'name' | 'cost_price' | 'sale_price'>,
  availableQty: number,
  preferredSupplierName: string | null,
  role: Pick<RoleDefinition, 'id' | 'costVisibility'>,
  roleMatrix: Record<string, PermissionLevel>,
): SerializedPartDto {
  const dto: SerializedPartDto = {
    sku: part.sku,
    name: part.name,
    available_qty: availableQty,
    sale_price: part.sale_price,
  };
  if (role.costVisibility === 'Costo y margen') {
    dto.cost_price = part.cost_price;
    dto.margin_pct =
      part.sale_price > 0
        ? Math.round(((part.sale_price - part.cost_price) / part.sale_price) * 1000) / 10
        : 0;
  }
  if ((roleMatrix.suppliers || 'ninguno') !== 'ninguno' && preferredSupplierName) {
    dto.preferred_supplier = preferredSupplierName;
  }
  return dto;
}

/**
 * Genera el siguiente ID de requisito evitando colisiones por borrado o saltos numéricos (BUG-02).
 */
export function computeNextRequirementId(
  requirements: Pick<RequirementItem, 'id'>[],
  prefix: 'RF' | 'RNF',
): string {
  let maxNum = 0;
  for (const r of requirements) {
    const match = r.id.match(new RegExp(`^${prefix}-(\\d+)$`));
    if (match) {
      const val = Number.parseInt(match[1], 10);
      if (val > maxNum) maxNum = val;
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(2, '0')}`;
}

/**
 * Valida la integridad de un objeto blueprint cargado desde localStorage (BUG-03).
 */
export function isValidStoredBlueprint(raw: unknown): raw is {
  roles: RoleDefinition[];
  matrix: Record<string, Record<string, PermissionLevel>>;
  requirements: RequirementItem[];
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.roles) || obj.roles.length === 0) return false;
  if (!obj.matrix || typeof obj.matrix !== 'object' || Array.isArray(obj.matrix)) return false;
  if (!Array.isArray(obj.requirements)) return false;
  return obj.roles.every(
    (r) =>
      Boolean(r) &&
      typeof r === 'object' &&
      typeof (r as RoleDefinition).id === 'string' &&
      typeof (r as RoleDefinition).code === 'string',
  );
}

/**
 * Valida código único de rol (CU-01 FA-01).
 */
export function isDuplicateRoleCode(roles: Pick<RoleDefinition, 'code'>[], code: string): boolean {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return false;
  return roles.some((r) => r.code.trim().toUpperCase() === normalized);
}
