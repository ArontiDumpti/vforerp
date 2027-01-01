import { UML_DIAGRAMS, type UmlDiagramMeta } from '../data/documentationData.ts';

export interface RenderedUmlImage {
  meta: UmlDiagramMeta;
  dataUrl: string;
  bytes: Uint8Array;
  width: number;
  height: number;
}

const INK = '#0f172a';
const MUTED = '#475569';
const LIGHT_MUTED = '#64748b';
const BORDER = '#94a3b8';
const LIGHT_BORDER = '#cbd5e1';
const BLUE = '#1d4ed8';
const BLUE_BG = '#eff6ff';
const SLATE_BG = '#f8fafc';
const GREEN = '#15803d';
const GREEN_BG = '#f0fdf4';
const AMBER = '#b45309';
const AMBER_BG = '#fffbeb';
const RED = '#b91c1c';
const RED_BG = '#fef2f2';
const FONT_SANS = '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = 8) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCanvasHeader(ctx: CanvasRenderingContext2D, meta: UmlDiagramMeta, w: number) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, meta.height);

  // Subtle top bar
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, 6);

  ctx.fillStyle = BLUE;
  ctx.font = `600 13px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  const headerPrefix =
    meta.id === 'erd_database'
      ? `${meta.code}  ·  DIAGRAMA ENTIDAD-RELACIÓN (MYSQL 8.0 INNODB)`
      : `${meta.code}  ·  DIAGRAMA UML (${meta.umlType.toUpperCase()})`;
  ctx.fillText(headerPrefix, 38, 38);

  ctx.fillStyle = INK;
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillText(meta.title, 38, 66);

  ctx.fillStyle = LIGHT_MUTED;
  ctx.font = `400 13px ${FONT_SANS}`;
  ctx.fillText(meta.summary, 38, 88);

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(38, 102);
  ctx.lineTo(w - 38, 102);
  ctx.stroke();

  // Footer watermark subtle credit
  ctx.fillStyle = '#94a3b8';
  ctx.font = `400 11px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText('TorqueERP Autopartes · Especificación técnica', w - 38, meta.height - 16);
  ctx.textAlign = 'left';
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color = INK,
  dashed = false,
  openHead = false,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.setLineDash(dashed ? [6, 4] : []);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);

  const angle = Math.atan2(y2 - y1, x2 - x1);
  const size = 9;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(angle - Math.PI / 6), y2 - size * Math.sin(angle - Math.PI / 6));
  if (openHead) {
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - size * Math.cos(angle + Math.PI / 6), y2 - size * Math.sin(angle + Math.PI / 6));
    ctx.stroke();
  } else {
    ctx.lineTo(x2 - size * Math.cos(angle + Math.PI / 6), y2 - size * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawActor(ctx: CanvasRenderingContext2D, cx: number, cy: number, label: string, sub: string) {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 2;
  // head
  ctx.beginPath();
  ctx.arc(cx, cy - 22, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // body
  ctx.beginPath();
  ctx.moveTo(cx, cy - 11);
  ctx.lineTo(cx, cy + 14);
  // arms
  ctx.moveTo(cx - 16, cy - 2);
  ctx.lineTo(cx + 16, cy - 2);
  // legs
  ctx.moveTo(cx, cy + 14);
  ctx.lineTo(cx - 13, cy + 32);
  ctx.moveTo(cx, cy + 14);
  ctx.lineTo(cx + 13, cy + 32);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = `600 12.5px ${FONT_SANS}`;
  ctx.fillText(label, cx, cy + 49);
  ctx.fillStyle = LIGHT_MUTED;
  ctx.font = `500 10.5px ${FONT_MONO}`;
  ctx.fillText(sub, cx, cy + 63);
  ctx.restore();
}

function drawEllipseUseCase(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, code: string, title: string, accent = BLUE) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = `600 10.5px ${FONT_MONO}`;
  ctx.fillText(code, cx, cy - 6);
  ctx.fillStyle = INK;
  ctx.font = `600 12px ${FONT_SANS}`;
  ctx.fillText(title, cx, cy + 11);
  ctx.restore();
}

function drawUseCases(ctx: CanvasRenderingContext2D, meta: UmlDiagramMeta) {
  drawCanvasHeader(ctx, meta, meta.width);

  // System boundary
  ctx.save();
  roundRect(ctx, 250, 128, 900, 646, 10);
  ctx.fillStyle = SLATE_BG;
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.font = `700 13px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('Límite del Sistema — TorqueERP Autopartes (RBAC + Operación)', 700, 154);
  ctx.restore();

  // Left Actors
  drawActor(ctx, 120, 215, 'Administrador', 'ROL-ADM');
  drawActor(ctx, 120, 425, 'Jefe de compras', 'ROL-COM');
  drawActor(ctx, 120, 635, 'Catálogo y precios', 'ROL-CAT');

  // Right Actors
  drawActor(ctx, 1280, 215, 'Almacén', 'ROL-ALM');
  drawActor(ctx, 1280, 425, 'Ventas / Mostrador', 'ROL-VTA');
  drawActor(ctx, 1280, 635, 'Auditor / Finanzas', 'ROL-AUD');

  // Use Cases left column
  const ucs = {
    cu01: { x: 455, y: 215, code: 'CU-01', title: 'Gestionar usuarios y RBAC' },
    cu02: { x: 455, y: 330, code: 'CU-02', title: 'Catálogo maestro y OEM' },
    cu04: { x: 455, y: 445, code: 'CU-04', title: 'Proveedores y costos N:M' },
    cu05: { x: 455, y: 560, code: 'CU-05', title: 'Emitir y aprobar OC' },
    cu10: { x: 455, y: 690, code: 'CU-10', title: 'Auditar kárdex y reportes' },
    // Right column
    cu06: { x: 930, y: 215, code: 'CU-06', title: 'Recibir mercancía (OC)' },
    cu08: { x: 930, y: 330, code: 'CU-08', title: 'Transferir entre almacenes' },
    cu09: { x: 930, y: 445, code: 'CU-09', title: 'Conteo cíclico y ajuste' },
    cu07: { x: 930, y: 560, code: 'CU-07', title: 'Reservar y vender piezas' },
    cu03: { x: 930, y: 690, code: 'CU-03', title: 'Consultar stock y máscara' },
  };

  // Lines actors -> use cases (solid)
  const link = (x1: number, y1: number, uc: { x: number; y: number }, side: 'left' | 'right') => {
    ctx.save();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(side === 'left' ? uc.x - 140 : uc.x + 140, uc.y);
    ctx.stroke();
    ctx.restore();
  };

  // Admin
  link(148, 215, ucs.cu01, 'left');
  link(148, 222, ucs.cu05, 'left');
  link(148, 228, ucs.cu10, 'left');
  // Compras
  link(148, 425, ucs.cu04, 'left');
  link(148, 432, ucs.cu05, 'left');
  // Catalogo
  link(148, 635, ucs.cu02, 'left');
  // Almacen
  link(1252, 215, ucs.cu06, 'right');
  link(1252, 220, ucs.cu08, 'right');
  link(1252, 226, ucs.cu09, 'right');
  // Ventas
  link(1252, 425, ucs.cu07, 'right');
  link(1252, 432, ucs.cu03, 'right');
  // Auditor
  link(1252, 635, ucs.cu10, 'right');
  link(1252, 628, ucs.cu03, 'right');

  // Include / Extend relationships
  drawArrow(ctx, ucs.cu05.x + 140, ucs.cu05.y, ucs.cu06.x - 140, ucs.cu06.y + 8, BLUE, true, true);
  ctx.fillStyle = BLUE;
  ctx.font = `500 10.5px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText('<<include>> Validar SoD', 692, 360);

  drawArrow(ctx, ucs.cu07.x, ucs.cu07.y + 34, ucs.cu03.x, ucs.cu03.y - 34, GREEN, true, true);
  ctx.fillStyle = GREEN;
  ctx.fillText('<<include>> Verificar stock', 1020, 627);

  drawArrow(ctx, ucs.cu09.x - 140, ucs.cu09.y + 8, ucs.cu10.x + 140, ucs.cu10.y - 8, AMBER, true, true);
  ctx.fillStyle = AMBER;
  ctx.fillText('<<include>> Asiento kárdex', 695, 588);

  // Draw all ellipses on top
  Object.entries(ucs).forEach(([k, u]) => {
    const color = k === 'cu01' || k === 'cu10' ? '#0f172a' : k === 'cu06' || k === 'cu08' ? GREEN : k === 'cu05' || k === 'cu09' ? AMBER : BLUE;
    drawEllipseUseCase(ctx, u.x, u.y, 140, 33, u.code, u.title, color);
  });

  // Legend
  ctx.fillStyle = MUTED;
  ctx.font = `400 11.5px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('Línea sólida: asociación Actor → Caso de uso   ·   Línea punteada <<include>>: dependencia obligatoria en transacción / validación RBAC.', 250, 796);
}

interface UmlClassBox {
  name: string;
  x: number;
  y: number;
  w: number;
  headerBg: string;
  attrs: string[];
  methods: string[];
}

function drawClassBox(ctx: CanvasRenderingContext2D, cls: UmlClassBox): { h: number } {
  const headH = 34;
  const attrH = cls.attrs.length * 16 + 14;
  const methH = cls.methods.length > 0 ? cls.methods.length * 16 + 14 : 0;
  const h = headH + attrH + methH;

  ctx.save();
  roundRect(ctx, cls.x, cls.y, cls.w, h, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Header band
  ctx.fillStyle = cls.headerBg;
  ctx.beginPath();
  ctx.roundRect(cls.x, cls.y, cls.w, headH, [6, 6, 0, 0]);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 12.5px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText(cls.name, cls.x + cls.w / 2, cls.y + 22);

  // Attributes
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = `400 10.8px ${FONT_MONO}`;
  cls.attrs.forEach((a, i) => {
    ctx.fillText(a, cls.x + 10, cls.y + headH + 16 + i * 16);
  });

  if (cls.methods.length > 0) {
    ctx.strokeStyle = LIGHT_BORDER;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cls.x, cls.y + headH + attrH);
    ctx.lineTo(cls.x + cls.w, cls.y + headH + attrH);
    ctx.stroke();

    ctx.fillStyle = BLUE;
    ctx.font = `500 10.5px ${FONT_MONO}`;
    cls.methods.forEach((m, i) => {
      ctx.fillText(m, cls.x + 10, cls.y + headH + attrH + 16 + i * 16);
    });
  }

  ctx.restore();
  return { h };
}

function drawClassDiagram(ctx: CanvasRenderingContext2D, meta: UmlDiagramMeta) {
  drawCanvasHeader(ctx, meta, meta.width);

  const classes: UmlClassBox[] = [
    {
      name: 'User',
      x: 42,
      y: 126,
      w: 255,
      headerBg: '#0f172a',
      attrs: ['+ id: bigint [PK]', '+ email: string [UQ]', '+ fullName: string', '+ roleId: bigint [FK]', '+ warehouseId: bigint? [FK]', '+ mfaEnabled: boolean'],
      methods: ['+ hasPermission(mod, lvl)', '+ revokeSessions()'],
    },
    {
      name: 'Role',
      x: 345,
      y: 126,
      w: 265,
      headerBg: '#0f172a',
      attrs: ['+ id: bigint [PK]', '+ code: string [UQ]', '+ name: string', '+ category: RoleCategory', '+ warehouseScope: enum', '+ costVisibility: enum'],
      methods: ['+ canSeeCosts(): boolean', '+ canApprovePo(amt)'],
    },
    {
      name: 'RolePermission',
      x: 660,
      y: 126,
      w: 260,
      headerBg: '#0f172a',
      attrs: ['+ id: bigint [PK]', '+ roleId: bigint [FK]', '+ moduleCode: string', '+ accessLevel: enum'],
      methods: ['+ satisfies(required)'],
    },
    {
      name: 'Warehouse',
      x: 42,
      y: 356,
      w: 255,
      headerBg: '#334155',
      attrs: ['+ id: bigint [PK]', '+ code: string [UQ]', '+ name: string', '+ city: string', '+ isActive: boolean'],
      methods: ['+ getAvailableStock(sku)'],
    },
    {
      name: 'Part',
      x: 345,
      y: 356,
      w: 265,
      headerBg: BLUE,
      attrs: ['+ id: bigint [PK]', '+ sku: string [UQ]', '+ oemNumber: string', '+ name: string', '+ costPrice: decimal(12,2)', '+ salePrice: decimal(12,2)', '+ reorderPoint: int'],
      methods: ['+ checkMarginFloor()', '+ deactivate()'],
    },
    {
      name: 'VehicleApplication',
      x: 345,
      y: 594,
      w: 265,
      headerBg: BLUE,
      attrs: ['+ id: bigint [PK]', '+ partId: bigint [FK]', '+ make: string', '+ model: string', '+ yearFrom: smallint', '+ yearTo: smallint'],
      methods: ['+ matches(model, year)'],
    },
    {
      name: 'InventoryLevel',
      x: 42,
      y: 560,
      w: 255,
      headerBg: GREEN,
      attrs: ['+ id: bigint [PK]', '+ partId: bigint [FK]', '+ warehouseId: bigint [FK]', '+ binLocation: string', '+ quantityOnHand: int', '+ quantityReserved: int', '+ availableQty: int [CALC]', '+ version: int'],
      methods: ['+ applyDelta(delta)', '+ reserve(qty)'],
    },
    {
      name: 'Supplier',
      x: 1020,
      y: 126,
      w: 330,
      headerBg: '#0f766e',
      attrs: ['+ id: bigint [PK]', '+ code: string [UQ]', '+ taxId: string [UQ]', '+ tradeName: string', '+ paymentTermsDays: int', '+ status: enum'],
      methods: ['+ isEligibleForPo()'],
    },
    {
      name: 'SupplierCatalog',
      x: 660,
      y: 332,
      w: 280,
      headerBg: '#0f766e',
      attrs: ['+ id: bigint [PK]', '+ supplierId: bigint [FK]', '+ partId: bigint [FK]', '+ supplierSku: string', '+ unitCost: decimal(12,2)', '+ moq: int', '+ isPreferred: boolean'],
      methods: ['+ validateMoq(qty)'],
    },
    {
      name: 'PurchaseOrder',
      x: 1020,
      y: 356,
      w: 330,
      headerBg: AMBER,
      attrs: ['+ id: bigint [PK]', '+ poNumber: string [UQ]', '+ supplierId: bigint [FK]', '+ warehouseId: bigint [FK]', '+ status: PoStatus', '+ totalAmount: decimal(14,2)', '+ createdBy: bigint [FK]'],
      methods: ['+ submitForApproval()', '+ approve(user)', '+ receive(user, items)'],
    },
    {
      name: 'PurchaseOrderItem',
      x: 1020,
      y: 604,
      w: 330,
      headerBg: AMBER,
      attrs: ['+ id: bigint [PK]', '+ purchaseOrderId: bigint [FK]', '+ partId: bigint [FK]', '+ quantityOrdered: int', '+ quantityReceived: int', '+ unitCost: decimal(12,2)'],
      methods: ['+ pendingQty(): int'],
    },
    {
      name: 'InventoryMovement',
      x: 660,
      y: 576,
      w: 280,
      headerBg: '#475569',
      attrs: ['+ id: bigint [PK]', '+ movementType: enum', '+ partId: bigint [FK]', '+ warehouseId: bigint [FK]', '+ quantityDelta: int', '+ balanceBefore: int', '+ balanceAfter: int', '+ performedBy: string'],
      methods: ['<<immutable: solo INSERT>>'],
    },
  ];

  // Associations behind boxes
  const assoc = (x1: number, y1: number, x2: number, y2: number, label1 = '', label2 = '') => {
    ctx.save();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.fillStyle = MUTED;
    ctx.font = `600 10px ${FONT_MONO}`;
    if (label1) ctx.fillText(label1, x1 + 6, y1 - 5);
    if (label2) ctx.fillText(label2, x2 - 28, y2 - 5);
    ctx.restore();
  };

  assoc(297, 195, 345, 195, '0..*', '1'); // User -> Role
  assoc(610, 195, 660, 195, '1', '1..*'); // Role -> RolePermission
  assoc(170, 300, 170, 356, '0..*', '0..1'); // User -> Warehouse
  assoc(170, 495, 170, 560, '1', '0..*'); // Warehouse -> InventoryLevel
  assoc(297, 650, 345, 480, '0..*', '1'); // InventoryLevel -> Part
  assoc(477, 540, 477, 594, '1', '0..*'); // Part -> VehicleApplication
  assoc(610, 440, 660, 440, '1', '0..*'); // Part -> SupplierCatalog
  assoc(940, 405, 1020, 210, '0..*', '1'); // SupplierCatalog -> Supplier
  assoc(1185, 292, 1185, 356, '1', '0..*'); // Supplier -> PurchaseOrder
  assoc(1185, 558, 1185, 604, '1', '1..*'); // PO -> POItem
  assoc(610, 515, 660, 645, '1', '0..*'); // Part -> InventoryMovement
  assoc(297, 690, 660, 690, '1', '0..*'); // Warehouse -> Movement

  classes.forEach((c) => drawClassBox(ctx, c));
}

function drawSequencePurchaseOrder(ctx: CanvasRenderingContext2D, meta: UmlDiagramMeta) {
  drawCanvasHeader(ctx, meta, meta.width);

  const lifelines = [
    { x: 145, label: 'Compras', sub: 'ROL-COM' },
    { x: 390, label: 'API Backend', sub: 'Node.js + RBAC' },
    { x: 645, label: 'Administrador', sub: 'ROL-ADM' },
    { x: 900, label: 'Almacén', sub: 'ROL-ALM' },
    { x: 1170, label: 'MySQL 8.0', sub: 'InnoDB TX' },
  ];

  const topY = 135;
  const botY = 768;

  lifelines.forEach((ll) => {
    roundRect(ctx, ll.x - 82, topY, 164, 48, 6);
    ctx.fillStyle = SLATE_BG;
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = `700 12.5px ${FONT_SANS}`;
    ctx.fillText(ll.label, ll.x, topY + 21);
    ctx.fillStyle = BLUE;
    ctx.font = `500 10.5px ${FONT_MONO}`;
    ctx.fillText(ll.sub, ll.x, topY + 37);

    ctx.save();
    ctx.strokeStyle = '#94a3b8';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ll.x, topY + 48);
    ctx.lineTo(ll.x, botY);
    ctx.stroke();
    ctx.restore();
  });

  // Activation bars
  const act = (x: number, y: number, h: number, color = '#dbeafe') => {
    ctx.fillStyle = color;
    ctx.strokeStyle = BLUE;
    ctx.lineWidth = 1;
    ctx.fillRect(x - 6, y, 12, h);
    ctx.strokeRect(x - 6, y, 12, h);
  };
  act(390, 215, 290);
  act(1170, 250, 75, '#dcfce7');
  act(645, 395, 70, '#fef3c7');
  act(390, 540, 200);
  act(1170, 575, 130, '#dcfce7');

  const msg = (x1: number, x2: number, y: number, text: string, dashed = false, color = INK) => {
    drawArrow(ctx, x1, y, x2, y, color, dashed, dashed);
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = `500 11px ${FONT_MONO}`;
    ctx.fillText(text, (x1 + x2) / 2, y - 6);
  };

  msg(145, 384, 224, '1. POST /api/purchase-orders (items, proveedor)');
  msg(396, 1164, 260, '2. Validar proveedor activo + MOQ (RN-08)');
  msg(1164, 396, 305, '3. OK · subtotal + IVA 16% calculado', true, GREEN);

  // Alt frame RN-03
  ctx.save();
  roundRect(ctx, 285, 330, 445, 165, 4);
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = AMBER_BG;
  ctx.fillRect(285, 330, 148, 22);
  ctx.strokeRect(285, 330, 148, 22);
  ctx.fillStyle = AMBER;
  ctx.textAlign = 'left';
  ctx.font = `700 10.5px ${FONT_MONO}`;
  ctx.fillText('alt  [total > $50,000]', 292, 345);
  ctx.restore();

  msg(396, 639, 405, '4. Solicitar aprobación escalonada (RN-03)', false, AMBER);
  msg(639, 396, 452, '5. Firma aprobación → status = enviada', true, GREEN);
  msg(384, 145, 495, '6. HTTP 201 · OC-2026-NNNN', true, MUTED);

  // Receive section
  msg(900, 396, 550, '7. POST /api/purchase-orders/:id/receive');
  msg(396, 1164, 588, '8. Verificar SoD: receptor != creador/aprobador (RN-02)', false, RED);
  msg(396, 1164, 628, '9. START TX · SELECT ... FOR UPDATE (inventory_levels)', false, GREEN);
  msg(396, 1164, 665, '10. UPDATE stock + INSERT kárdex (entrada_compra)', false, GREEN);
  msg(1164, 396, 700, '11. COMMIT OK · stock actualizado', true, GREEN);
  msg(396, 900, 735, '12. HTTP 200 · Recepción confirmada', true, MUTED);
}

function drawSequenceRbacMasking(ctx: CanvasRenderingContext2D, meta: UmlDiagramMeta) {
  drawCanvasHeader(ctx, meta, meta.width);

  const lifelines = [
    { x: 135, label: 'Cliente React', sub: 'ROL-VTA' },
    { x: 390, label: 'Auth Middleware', sub: 'JWT + MFA' },
    { x: 660, label: 'RBAC Guard', sub: 'Matriz Permisos' },
    { x: 930, label: 'Repositorio', sub: 'MySQL Pool' },
    { x: 1195, label: 'Serializer', sub: 'Filtro RN-07' },
  ];

  const topY = 135;
  const botY = 700;

  lifelines.forEach((ll) => {
    roundRect(ctx, ll.x - 84, topY, 168, 48, 6);
    ctx.fillStyle = SLATE_BG;
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = `700 12.5px ${FONT_SANS}`;
    ctx.fillText(ll.label, ll.x, topY + 21);
    ctx.fillStyle = BLUE;
    ctx.font = `500 10.5px ${FONT_MONO}`;
    ctx.fillText(ll.sub, ll.x, topY + 37);

    ctx.save();
    ctx.strokeStyle = '#94a3b8';
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(ll.x, topY + 48);
    ctx.lineTo(ll.x, botY);
    ctx.stroke();
    ctx.restore();
  });

  const msg = (x1: number, x2: number, y: number, text: string, dashed = false, color = INK) => {
    drawArrow(ctx, x1, y, x2, y, color, dashed, dashed);
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = `500 11px ${FONT_MONO}`;
    ctx.fillText(text, (x1 + x2) / 2, y - 6);
  };

  msg(135, 390, 230, '1. GET /api/inventory?sku=FRN-BRM-0982 + Bearer token');
  ctx.fillStyle = BLUE_BG;
  roundRect(ctx, 400, 248, 220, 40, 4);
  ctx.fill();
  ctx.strokeStyle = BLUE;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = BLUE;
  ctx.font = `500 10.5px ${FONT_MONO}`;
  ctx.fillText('Verifica firma JWT y sesión', 410, 265);
  ctx.fillText('no revocada (RNF-02)', 410, 280);

  msg(390, 660, 325, '2. authorize("inventory", "lectura", warehouseId)');
  msg(660, 930, 380, '3. Permitido · consultar stock físico/reservado');
  msg(930, 1195, 435, '4. Filas completas (incluye cost_price, supplier_id)');

  // Redact box
  ctx.save();
  roundRect(ctx, 1050, 460, 290, 74, 6);
  ctx.fillStyle = RED_BG;
  ctx.fill();
  ctx.strokeStyle = RED;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = RED;
  ctx.textAlign = 'left';
  ctx.font = `700 11px ${FONT_MONO}`;
  ctx.fillText('costVisibility == Solo precio lista', 1064, 482);
  ctx.fillStyle = INK;
  ctx.font = `400 10.5px ${FONT_MONO}`;
  ctx.fillText('- Elimina cost_price y margen', 1064, 502);
  ctx.fillText('- Elimina supplier_id y RFC', 1064, 519);
  ctx.restore();

  msg(1195, 135, 585, '5. HTTP 200 JSON seguro (solo sku, disponible, sale_price)', true, GREEN);

  // 403 note
  roundRect(ctx, 200, 622, 1000, 48, 6);
  ctx.fillStyle = SLATE_BG;
  ctx.fill();
  ctx.strokeStyle = BORDER;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = `500 11.5px ${FONT_SANS}`;
  ctx.fillText('Si el rol carece de permiso en el módulo o intenta consultar otra sucursal no autorizada, RBAC Guard responde HTTP 403 y registra intento en bitácora.', 700, 650);
}

function drawStatePurchaseOrder(ctx: CanvasRenderingContext2D, meta: UmlDiagramMeta) {
  drawCanvasHeader(ctx, meta, meta.width);

  const stateBox = (x: number, y: number, w: number, h: number, title: string, sub: string, fill: string, stroke: string) => {
    roundRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillText(title, x + w / 2, y + 32);
    ctx.fillStyle = MUTED;
    ctx.font = `400 11px ${FONT_SANS}`;
    ctx.fillText(sub, x + w / 2, y + 52);
  };

  // Start node
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(88, 285, 14, 0, Math.PI * 2);
  ctx.fill();

  stateBox(160, 245, 185, 80, 'Borrador', 'Editable por Compras', SLATE_BG, '#334155');
  stateBox(435, 165, 220, 80, 'Pendiente aprobación', 'Monto > $50k MXN (RN-03)', AMBER_BG, AMBER);
  stateBox(435, 325, 220, 80, 'Enviada', 'Visible para Almacén', BLUE_BG, BLUE);
  stateBox(760, 245, 210, 80, 'Recibida parcial', 'Entregas pendientes', AMBER_BG, AMBER);
  stateBox(1070, 245, 200, 80, 'Recibida', 'Cierre + kárdex completo', GREEN_BG, GREEN);
  stateBox(435, 495, 220, 74, 'Cancelada', 'Bloqueo definitivo', RED_BG, RED);

  // End node
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(1330, 285, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(1330, 285, 9, 0, Math.PI * 2);
  ctx.fill();

  // Transitions
  drawArrow(ctx, 102, 285, 160, 285);
  drawArrow(ctx, 345, 265, 435, 210, AMBER);
  drawArrow(ctx, 345, 305, 435, 360, BLUE);
  drawArrow(ctx, 545, 245, 545, 325, GREEN);
  drawArrow(ctx, 435, 190, 260, 245, RED, true);
  drawArrow(ctx, 655, 350, 760, 295, AMBER);
  drawArrow(ctx, 655, 375, 1070, 310, GREEN);
  drawArrow(ctx, 970, 285, 1070, 285, GREEN);
  drawArrow(ctx, 1270, 285, 1314, 285);
  drawArrow(ctx, 250, 325, 435, 520, RED);
  drawArrow(ctx, 545, 405, 545, 495, RED);

  // Labels
  ctx.fillStyle = MUTED;
  ctx.font = `500 10.5px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText('[total > $50k]', 385, 215);
  ctx.fillText('[total <= $50k]', 385, 352);
  ctx.fillText('[aprobada]', 590, 290);
  ctx.fillText('[rechazada]', 320, 195);
  ctx.fillText('[entrega parcial]', 705, 302);
  ctx.fillText('[entrega completa]', 885, 362);
  ctx.fillText('[completa saldo]', 1020, 272);
  ctx.fillText('[cancelar]', 315, 450);
  ctx.fillText('[sin recepciones]', 615, 456);
}

function drawActivityTransfer(ctx: CanvasRenderingContext2D, meta: UmlDiagramMeta) {
  drawCanvasHeader(ctx, meta, meta.width);

  const lanes = [
    { x: 40, w: 300, title: 'Ventas / Solicitante', bg: '#ffffff' },
    { x: 340, w: 320, title: 'Almacén Origen (ROL-ALM)', bg: '#f8fafc' },
    { x: 660, w: 380, title: 'Backend / MySQL 8.0', bg: '#ffffff' },
    { x: 1040, w: 320, title: 'Almacén Destino (ROL-ALM)', bg: '#f8fafc' },
  ];

  lanes.forEach((l) => {
    ctx.fillStyle = l.bg;
    ctx.fillRect(l.x, 128, l.w, 640);
    ctx.strokeStyle = BORDER;
    ctx.lineWidth = 1.3;
    ctx.strokeRect(l.x, 128, l.w, 640);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(l.x, 128, l.w, 38);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = `700 12.5px ${FONT_SANS}`;
    ctx.fillText(l.title, l.x + l.w / 2, 152);
  });

  const action = (x: number, y: number, w: number, h: number, text: string, sub = '', stroke = BLUE, fill = BLUE_BG) => {
    roundRect(ctx, x, y, w, h, 10);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = `600 12px ${FONT_SANS}`;
    ctx.fillText(text, x + w / 2, y + (sub ? 22 : h / 2 + 4));
    if (sub) {
      ctx.fillStyle = MUTED;
      ctx.font = `400 10.5px ${FONT_MONO}`;
      ctx.fillText(sub, x + w / 2, y + 39);
    }
  };

  const diamond = (cx: number, cy: number, label: string) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 30);
    ctx.lineTo(cx + 68, cy);
    ctx.lineTo(cx, cy + 30);
    ctx.lineTo(cx - 68, cy);
    ctx.closePath();
    ctx.fillStyle = AMBER_BG;
    ctx.fill();
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = `600 11px ${FONT_SANS}`;
    ctx.fillText(label, cx, cy + 4);
    ctx.restore();
  };

  // Start
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(190, 200, 12, 0, Math.PI * 2);
  ctx.fill();

  action(72, 238, 236, 54, 'Solicitar transferencia', 'SKU, cantidad, sucursal');
  action(382, 238, 236, 54, 'Validar y despachar piezas', 'Prepara empaque + folio TRF', '#334155', SLATE_BG);
  action(708, 238, 284, 54, 'Transacción de salida', 'SELECT FOR UPDATE + RN-01', GREEN, GREEN_BG);
  action(708, 340, 284, 54, 'Registrar tránsito + kárdex', 'transferencia_salida', GREEN, GREEN_BG);
  action(1082, 340, 236, 54, 'Recibir y contar físicamente', 'Compara contra folio TRF', '#334155', SLATE_BG);
  diamond(1200, 466, '¿Cantidades OK?');
  action(1082, 548, 236, 54, 'Abrir incidencia auditable', 'No auto-ajusta saldo (RN-09)', RED, RED_BG);
  action(708, 548, 284, 54, 'Acreditar almacén destino', 'transferencia_entrada + cierre', GREEN, GREEN_BG);
  action(708, 650, 284, 54, 'Difundir stock en tiempo real', 'WebSocket / actualización UI', BLUE, BLUE_BG);

  // End
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(1200, 677, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(1200, 677, 8, 0, Math.PI * 2);
  ctx.fill();

  drawArrow(ctx, 190, 212, 190, 238);
  drawArrow(ctx, 308, 265, 382, 265);
  drawArrow(ctx, 618, 265, 708, 265);
  drawArrow(ctx, 850, 292, 850, 340);
  drawArrow(ctx, 992, 367, 1082, 367);
  drawArrow(ctx, 1200, 394, 1200, 436);
  drawArrow(ctx, 1200, 496, 1200, 548, RED);
  drawArrow(ctx, 1132, 466, 992, 560, GREEN);
  drawArrow(ctx, 850, 602, 850, 650);
  drawArrow(ctx, 992, 677, 1186, 677);

  ctx.fillStyle = RED;
  ctx.font = `600 10.5px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('No', 1210, 526);
  ctx.fillStyle = GREEN;
  ctx.fillText('Sí', 1070, 502);
}

function drawDeploymentNode(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, title: string, stereotype: string, items: string[], accent = BLUE) {
  ctx.save();
  // 3D depth top & right bevel
  const d = 10;
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + d, y - d);
  ctx.lineTo(x + w + d, y - d);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.stroke();

  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w + d, y - d);
  ctx.lineTo(x + w + d, y + h - d);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Main face
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(x, y, w, h);

  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = `600 10.5px ${FONT_MONO}`;
  ctx.fillText(`<<${stereotype}>>`, x + w / 2, y + 22);
  ctx.fillStyle = INK;
  ctx.font = `700 13.5px ${FONT_SANS}`;
  ctx.fillText(title, x + w / 2, y + 42);

  ctx.strokeStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 54);
  ctx.lineTo(x + w - 12, y + 54);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = `400 11px ${FONT_MONO}`;
  items.forEach((it, i) => {
    ctx.fillText(it, x + 16, y + 76 + i * 20);
  });
  ctx.restore();
}

function drawDeploymentCloudRun(ctx: CanvasRenderingContext2D, meta: UmlDiagramMeta) {
  drawCanvasHeader(ctx, meta, meta.width);

  // GCP Region boundary
  roundRect(ctx, 410, 140, 940, 560, 12);
  ctx.fillStyle = SLATE_BG;
  ctx.fill();
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([8, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = BLUE;
  ctx.font = `700 12.5px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('Google Cloud Platform  ·  Región objetivo (ej. us-central1)', 432, 168);

  drawDeploymentNode(
    ctx,
    50,
    270,
    270,
    185,
    'Navegador / Cliente Web',
    'device',
    ['• React 19 SPA (Vite build)', '• Matriz RBAC y simulador', '• localStorage (fase local)', '• Exportador Word (.docx)', '• TLS 1.3 HTTPS / WSS'],
    '#334155',
  );

  drawDeploymentNode(
    ctx,
    460,
    235,
    330,
    235,
    'Google Cloud Run',
    'container · stateless',
    ['• Contenedor Node.js 22 LTS', '• Express API + /api/health', '• Middleware Auth + RBAC', '• Serializador filtro RN-07', '• WebSocket server (/ws)', '• Auto-escalado 0..N inst.', '• PORT inyectado (8080)'],
    BLUE,
  );

  drawDeploymentNode(
    ctx,
    920,
    235,
    360,
    210,
    'Cloud SQL for MySQL',
    'database · InnoDB 8.0',
    ['• Motor MySQL 8.0 utf8mb4', '• 15 tablas normalizadas (3NF)', '• FULLTEXT + CHECK + UNIQUE', '• Triggers kárdex inmutable', '• SELECT ... FOR UPDATE', '• Backups automáticos diarios'],
    GREEN,
  );

  drawDeploymentNode(
    ctx,
    460,
    530,
    330,
    130,
    'Secret Manager + IAM',
    'security',
    ['• MYSQL_USER / MYSQL_PASSWORD', '• Claves de firma JWT', '• Mínimo privilegio por servicio'],
    AMBER,
  );

  drawDeploymentNode(
    ctx,
    920,
    530,
    360,
    130,
    'Cloud Logging & Monitoring',
    'observability',
    ['• Logs estructurados HTTP/RBAC', '• Alertas 403 / 5xx y latencia', '• Trazabilidad de despliegue'],
    '#475569',
  );

  // Links
  drawArrow(ctx, 330, 355, 460, 355, INK);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = `600 10.5px ${FONT_MONO}`;
  ctx.fillText('HTTPS / WSS', 395, 344);

  drawArrow(ctx, 800, 340, 920, 340, GREEN);
  ctx.fillStyle = GREEN;
  ctx.fillText('Auth Proxy', 860, 326);
  ctx.fillText('Unix Socket', 860, 358);

  drawArrow(ctx, 625, 520, 625, 470, AMBER, true);
  drawArrow(ctx, 800, 445, 920, 575, '#475569', true);
}

function drawComponentBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, title: string, stereotype: string, detail: string, accent = BLUE) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // UML component icon top right
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = accent;
  ctx.fillRect(x + w - 26, y + 10, 14, 16);
  ctx.strokeRect(x + w - 26, y + 10, 14, 16);
  ctx.fillRect(x + w - 30, y + 13, 7, 4);
  ctx.strokeRect(x + w - 30, y + 13, 7, 4);
  ctx.fillRect(x + w - 30, y + 19, 7, 4);
  ctx.strokeRect(x + w - 30, y + 19, 7, 4);

  ctx.textAlign = 'left';
  ctx.fillStyle = accent;
  ctx.font = `600 10px ${FONT_MONO}`;
  ctx.fillText(`<<${stereotype}>>`, x + 14, y + 22);
  ctx.fillStyle = INK;
  ctx.font = `700 13px ${FONT_MONO}`;
  ctx.fillText(title, x + 14, y + 44);
  ctx.fillStyle = MUTED;
  ctx.font = `400 11px ${FONT_SANS}`;
  ctx.fillText(detail, x + 14, y + 66);
  ctx.restore();
}

function drawComponentsFrontend(ctx: CanvasRenderingContext2D, meta: UmlDiagramMeta) {
  drawCanvasHeader(ctx, meta, meta.width);

  // Layer bands
  const bands = [
    { y: 128, h: 125, label: 'CAPA DE PRESENTACIÓN (React 19 + Tailwind CSS v4)' },
    { y: 280, h: 135, label: 'COMPONENTES DE DOMINIO RBAC Y DOCUMENTACIÓN' },
    { y: 442, h: 135, label: 'DATOS, RENDERIZADO UML Y EXPORTACIÓN' },
    { y: 600, h: 90, label: 'PERSISTENCIA Y SALIDAS LOCALES' },
  ];
  bands.forEach((b) => {
    roundRect(ctx, 42, b.y, 1316, b.h, 8);
    ctx.fillStyle = SLATE_BG;
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();
    ctx.fillStyle = LIGHT_MUTED;
    ctx.font = `600 10.5px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText(b.label, 58, b.y + 19);
  });

  drawComponentBox(ctx, 460, 158, 480, 82, 'src/App.tsx', 'root view', 'Landing page RBAC, filtros de requisitos/reglas y navegación por estado.', '#0f172a');

  drawComponentBox(ctx, 64, 312, 290, 86, 'PermissionsMatrix.tsx', 'component', 'Matriz editable Módulo × Rol (ciclo niveles).', BLUE);
  drawComponentBox(ctx, 382, 312, 290, 86, 'RoleModal.tsx', 'component', 'Alta de roles personalizados + políticas SoD.', BLUE);
  drawComponentBox(ctx, 700, 312, 310, 86, 'RoleWorkspacePreview.tsx', 'component', 'Simulador visual de máscara de costos (RN-07).', BLUE);
  drawComponentBox(ctx, 1038, 312, 298, 86, 'DocumentationSection.tsx', 'component', 'Casos de uso CU-01..10, galería UML y botón Word.', BLUE);

  drawComponentBox(ctx, 64, 474, 290, 86, 'data/erpBlueprint.ts', 'model', 'Roles, matriz inicial, RF/RNF y RN-01..12.', GREEN);
  drawComponentBox(ctx, 382, 474, 290, 86, 'data/documentationData.ts', 'model', 'Casos de uso, stack, diccionario y fases.', GREEN);
  drawComponentBox(ctx, 700, 474, 310, 86, 'lib/umlCanvasRenderer.ts', 'service', 'Generador Canvas 2D (8 UML + 1 ERD).', AMBER);
  drawComponentBox(ctx, 1038, 474, 298, 86, 'lib/generateWordDoc.ts', 'service', 'Empaquetador OOXML (.docx) con librería docx.', AMBER);

  drawComponentBox(ctx, 180, 624, 340, 56, 'Browser localStorage', 'storage', 'Persistencia local de cambios RBAC.', '#334155');
  drawComponentBox(ctx, 880, 624, 360, 56, 'TorqueERP_Documentacion.docx', 'artifact', 'Descarga directa Word + MD + JSON.', '#0f766e');

  drawArrow(ctx, 560, 240, 210, 312, BORDER, true, true);
  drawArrow(ctx, 640, 240, 527, 312, BORDER, true, true);
  drawArrow(ctx, 760, 240, 855, 312, BORDER, true, true);
  drawArrow(ctx, 840, 240, 1185, 312, BORDER, true, true);

  drawArrow(ctx, 210, 398, 210, 474, BORDER, true, true);
  drawArrow(ctx, 1185, 398, 1185, 474, AMBER, true, true);
  drawArrow(ctx, 1120, 398, 855, 474, AMBER, true, true);
  drawArrow(ctx, 1060, 398, 527, 474, GREEN, true, true);

  drawArrow(ctx, 260, 560, 340, 624, '#334155', true, true);
  drawArrow(ctx, 1185, 560, 1060, 624, '#0f766e', true, true);
  drawArrow(ctx, 1010, 517, 1038, 517, AMBER);
}

interface ErdBox {
  name: string;
  domain: string;
  x: number;
  y: number;
  w: number;
  headerBg: string;
  cols: string[];
}

function drawErdTable(ctx: CanvasRenderingContext2D, t: ErdBox): { h: number } {
  const headH = 30;
  const rowH = 15;
  const h = headH + t.cols.length * rowH + 10;

  ctx.save();
  roundRect(ctx, t.x, t.y, t.w, h, 5);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.fillStyle = t.headerBg;
  ctx.beginPath();
  ctx.roundRect(t.x, t.y, t.w, headH, [5, 5, 0, 0]);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 11.5px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText(t.name, t.x + 10, t.y + 19);

  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.font = `500 9.2px ${FONT_SANS}`;
  ctx.textAlign = 'right';
  ctx.fillText(t.domain, t.x + t.w - 8, t.y + 18);

  ctx.textAlign = 'left';
  t.cols.forEach((c, i) => {
    const isKey = c.startsWith('PK ') || c.startsWith('FK ') || c.startsWith('UQ ');
    ctx.fillStyle = c.startsWith('PK ') ? BLUE : c.startsWith('FK ') ? '#0f766e' : c.startsWith('UQ ') ? AMBER : INK;
    ctx.font = `${isKey ? 600 : 400} 9.8px ${FONT_MONO}`;
    ctx.fillText(c, t.x + 9, t.y + headH + 14 + i * rowH);
  });
  ctx.restore();
  return { h };
}

function drawErdDatabase(ctx: CanvasRenderingContext2D, meta: UmlDiagramMeta) {
  drawCanvasHeader(ctx, meta, meta.width);

  // Subtle background grid
  ctx.save();
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 1;
  for (let gx = 40; gx < meta.width - 20; gx += 30) {
    ctx.beginPath();
    ctx.moveTo(gx, 118);
    ctx.lineTo(gx, meta.height - 40);
    ctx.stroke();
  }
  for (let gy = 118; gy < meta.height - 40; gy += 30) {
    ctx.beginPath();
    ctx.moveTo(40, gy);
    ctx.lineTo(meta.width - 20, gy);
    ctx.stroke();
  }
  ctx.restore();

  const tables: Record<string, ErdBox> = {
    roles: {
      name: 'roles',
      domain: 'RBAC',
      x: 40, y: 126, w: 245, headerBg: '#0f172a',
      cols: ['PK id BIGINT', 'UQ code VARCHAR(24)', '   name VARCHAR(100)', '   category ENUM', '   warehouse_scope ENUM', '   cost_visibility ENUM', '   mfa_required TINYINT(1)'],
    },
    role_permissions: {
      name: 'role_permissions',
      domain: 'RBAC',
      x: 335, y: 126, w: 250, headerBg: '#0f172a',
      cols: ['PK id BIGINT', 'FK role_id BIGINT', 'UQ module_code VARCHAR(32)', '   access_level ENUM'],
    },
    users: {
      name: 'users',
      domain: 'RBAC',
      x: 40, y: 294, w: 245, headerBg: '#0f172a',
      cols: ['PK id BIGINT', 'UQ email VARCHAR(160)', '   full_name VARCHAR(140)', 'FK role_id BIGINT', 'FK warehouse_id BIGINT?', '   is_active TINYINT(1)'],
    },
    rbac_audit_log: {
      name: 'rbac_audit_log',
      domain: 'AUD',
      x: 335, y: 256, w: 250, headerBg: '#475569',
      cols: ['PK id BIGINT', 'FK actor_user_id BIGINT', 'FK target_role_id BIGINT', '   previous_json JSON', '   next_json JSON', '   created_at DATETIME(3)'],
    },
    warehouses: {
      name: 'warehouses',
      domain: 'ORG',
      x: 40, y: 454, w: 245, headerBg: '#334155',
      cols: ['PK id BIGINT', 'UQ code VARCHAR(20)', '   name VARCHAR(120)', '   city VARCHAR(80)', '   manager_name VARCHAR', '   is_active TINYINT(1)'],
    },
    categories: {
      name: 'categories',
      domain: 'CAT',
      x: 635, y: 126, w: 230, headerBg: BLUE,
      cols: ['PK id BIGINT', 'UQ code VARCHAR(24)', '   name VARCHAR(100)', 'FK parent_id BIGINT?'],
    },
    brands: {
      name: 'brands',
      domain: 'CAT',
      x: 910, y: 126, w: 220, headerBg: BLUE,
      cols: ['PK id BIGINT', 'UQ name VARCHAR(80)', '   country_origin VARCHAR', '   tier ENUM(OEM/...)'],
    },
    parts: {
      name: 'parts',
      domain: 'CAT',
      x: 635, y: 264, w: 270, headerBg: BLUE,
      cols: ['PK id BIGINT', 'UQ sku VARCHAR(40)', '   oem_number VARCHAR(60)', '   name VARCHAR(180)', 'FK category_id BIGINT', 'FK brand_id BIGINT', '   cost_price DECIMAL(12,2)', '   sale_price DECIMAL(12,2)', '   min/reorder/max INT'],
    },
    vehicle_applications: {
      name: 'vehicle_applications',
      domain: 'CAT',
      x: 635, y: 472, w: 270, headerBg: BLUE,
      cols: ['PK id BIGINT', 'FK part_id BIGINT', '   make VARCHAR(60)', '   model VARCHAR(80)', '   year_from SMALLINT', '   year_to SMALLINT', '   engine VARCHAR(60)'],
    },
    inventory_levels: {
      name: 'inventory_levels',
      domain: 'INV',
      x: 40, y: 618, w: 270, headerBg: GREEN,
      cols: ['PK id BIGINT', 'FK part_id BIGINT', 'FK warehouse_id BIGINT', '   bin_location VARCHAR', '   quantity_on_hand INT', '   quantity_reserved INT', '   available_qty [STORED]', '   version INT UNSIGNED'],
    },
    inventory_movements: {
      name: 'inventory_movements',
      domain: 'KDX',
      x: 360, y: 618, w: 280, headerBg: '#475569',
      cols: ['PK id BIGINT', '   movement_type ENUM', 'FK part_id BIGINT', 'FK warehouse_id BIGINT', '   quantity_delta INT', '   balance_before INT', '   balance_after INT', '   reference_id VARCHAR', '   performed_by VARCHAR'],
    },
    suppliers: {
      name: 'suppliers',
      domain: 'PRV',
      x: 1170, y: 126, w: 250, headerBg: '#0f766e',
      cols: ['PK id BIGINT', 'UQ code VARCHAR(24)', 'UQ tax_id VARCHAR(40)', '   trade_name VARCHAR', '   payment_terms_days INT', '   avg_lead_time_days INT', '   rating DECIMAL(3,2)', '   status ENUM'],
    },
    supplier_catalog: {
      name: 'supplier_catalog',
      domain: 'PRV',
      x: 945, y: 312, w: 245, headerBg: '#0f766e',
      cols: ['PK id BIGINT', 'FK supplier_id BIGINT', 'FK part_id BIGINT', '   supplier_sku VARCHAR', '   unit_cost DECIMAL(12,2)', '   moq INT UNSIGNED', '   lead_time_days INT', '   is_preferred TINYINT(1)'],
    },
    purchase_orders: {
      name: 'purchase_orders',
      domain: 'OC',
      x: 1170, y: 500, w: 250, headerBg: AMBER,
      cols: ['PK id BIGINT', 'UQ po_number VARCHAR(32)', 'FK supplier_id BIGINT', 'FK warehouse_id BIGINT', '   status ENUM', '   expected_date DATE', '   total_amount DECIMAL', 'FK created_by BIGINT'],
    },
    purchase_order_items: {
      name: 'purchase_order_items',
      domain: 'OC',
      x: 700, y: 650, w: 270, headerBg: AMBER,
      cols: ['PK id BIGINT', 'FK purchase_order_id', 'FK part_id BIGINT', '   quantity_ordered INT', '   quantity_received INT', '   unit_cost DECIMAL(12,2)', '   line_total [STORED]'],
    },
  };

  // Draw relationship lines first (behind tables)
  const relLine = (x1: number, y1: number, x2: number, y2: number, card: string, color = '#64748b') => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const mx = (x1 + x2) / 2;
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(mx, y1, mx, y2, x2, y2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx - 14, (y1 + y2) / 2 - 7, 28, 14);
    ctx.fillStyle = color;
    ctx.font = `700 9.5px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(card, mx, (y1 + y2) / 2 + 3);
    ctx.restore();
  };

  relLine(285, 180, 335, 180, '1:N', '#0f172a'); // roles -> role_permissions
  relLine(162, 271, 162, 294, '1:N', '#0f172a'); // roles -> users
  relLine(285, 345, 335, 320, '1:N', '#475569'); // users -> rbac_audit_log
  relLine(162, 424, 162, 454, '1:N', '#334155'); // users -> warehouses
  relLine(162, 584, 162, 618, '1:N', GREEN); // warehouses -> inventory_levels
  relLine(285, 535, 360, 680, '1:N', '#475569'); // warehouses -> inventory_movements
  relLine(750, 226, 750, 264, '1:N', BLUE); // categories -> parts
  relLine(1020, 226, 905, 310, '1:N', BLUE); // brands -> parts
  relLine(770, 444, 770, 472, '1:N', BLUE); // parts -> vehicle_applications
  relLine(635, 420, 310, 660, '1:N', GREEN); // parts -> inventory_levels
  relLine(635, 450, 500, 618, '1:N', '#475569'); // parts -> inventory_movements
  relLine(905, 370, 945, 370, '1:N', '#0f766e'); // parts -> supplier_catalog (puente N:M)
  relLine(1190, 365, 1170, 230, '1:N', '#0f766e'); // supplier_catalog -> suppliers (puente N:M)
  relLine(1295, 286, 1295, 500, '1:N', AMBER); // suppliers -> purchase_orders
  relLine(1170, 595, 970, 710, '1:N', AMBER); // purchase_orders -> purchase_order_items
  relLine(835, 444, 835, 650, '1:N', AMBER); // parts -> purchase_order_items

  Object.values(tables).forEach((t) => drawErdTable(ctx, t));

  // Bottom legend strip
  roundRect(ctx, 40, 822, 1380, 54, 6);
  ctx.fillStyle = SLATE_BG;
  ctx.fill();
  ctx.strokeStyle = LIGHT_BORDER;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = `700 11px ${FONT_SANS}`;
  ctx.fillText('Motor: MySQL 8.0 InnoDB  ·  Collation: utf8mb4_unicode_ci  ·  Normalización: 3NF  ·  15 tablas relacionales', 58, 845);
  ctx.fillStyle = MUTED;
  ctx.font = `400 10.5px ${FONT_MONO}`;
  ctx.fillText('PK = Clave primaria   FK = Clave foránea   UQ = Índice único   [STORED] = Columna generada persistida   ·   Kárdex y rbac_audit_log son solo INSERT (inmutables).', 58, 864);
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binStr = atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return bytes;
}

export function renderUmlDiagram(id: UmlDiagramMeta['id']): RenderedUmlImage {
  const meta = UML_DIAGRAMS.find((d) => d.id === id) || UML_DIAGRAMS[0];
  const scale = 2; // Crisp retina PNG for Word & web preview
  const canvas = document.createElement('canvas');
  canvas.width = meta.width * scale;
  canvas.height = meta.height * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo Canvas 2D para UML.');
  }
  ctx.scale(scale, scale);

  switch (id) {
    case 'use_cases':
      drawUseCases(ctx, meta);
      break;
    case 'class_diagram':
      drawClassDiagram(ctx, meta);
      break;
    case 'seq_purchase_order':
      drawSequencePurchaseOrder(ctx, meta);
      break;
    case 'seq_rbac_masking':
      drawSequenceRbacMasking(ctx, meta);
      break;
    case 'state_purchase_order':
      drawStatePurchaseOrder(ctx, meta);
      break;
    case 'activity_transfer':
      drawActivityTransfer(ctx, meta);
      break;
    case 'deployment_cloud_run':
      drawDeploymentCloudRun(ctx, meta);
      break;
    case 'components_frontend':
      drawComponentsFrontend(ctx, meta);
      break;
    case 'erd_database':
      drawErdDatabase(ctx, meta);
      break;
  }

  const dataUrl = canvas.toDataURL('image/png');
  return {
    meta,
    dataUrl,
    bytes: dataUrlToBytes(dataUrl),
    width: meta.width,
    height: meta.height,
  };
}

export function renderAllUmlDiagrams(): RenderedUmlImage[] {
  return UML_DIAGRAMS.map((m) => renderUmlDiagram(m.id));
}
