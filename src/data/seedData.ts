import {
  ERP_MODULES,
  INITIAL_MATRIX,
  INITIAL_ROLES,
  type PermissionLevel,
  type RoleDefinition,
} from './erpBlueprint.ts';

export interface SeedRolePermission {
  id: number;
  role_id: string;
  module_code: string;
  access_level: PermissionLevel;
}

export interface SeedWarehouse {
  id: number;
  code: string;
  name: string;
  city: string;
  state_region: string;
  manager_name: string;
  is_active: boolean;
}

export interface SeedUser {
  id: number;
  email: string;
  full_name: string;
  role_id: string;
  warehouse_id: number | null;
  mfa_enabled: boolean;
  is_active: boolean;
}

export interface SeedRbacAuditLog {
  id: number;
  actor_user_id: number;
  target_role_id: string;
  previous_json: string;
  next_json: string;
  created_at: string;
}

export interface SeedCategory {
  id: number;
  code: string;
  name: string;
  parent_id: number | null;
  min_margin_pct: number;
}

export interface SeedBrand {
  id: number;
  name: string;
  country_origin: string;
  tier: 'OEM' | 'OES' | 'Aftermarket Premium' | 'Aftermarket Estándar';
}

export interface SeedPart {
  id: number;
  sku: string;
  oem_number: string;
  name: string;
  category_id: number;
  brand_id: number;
  cost_price: number;
  sale_price: number;
  min_stock: number;
  reorder_point: number;
  max_stock: number;
  is_active: boolean;
}

export interface SeedVehicleApplication {
  id: number;
  part_id: number;
  make: string;
  model: string;
  year_from: number;
  year_to: number;
  engine: string;
}

export interface SeedInventoryLevel {
  id: number;
  part_id: number;
  warehouse_id: number;
  bin_location: string;
  quantity_on_hand: number;
  quantity_reserved: number;
  available_qty: number; // Columna generada STORED: on_hand - reserved
  version: number;
}

export interface SeedSupplier {
  id: number;
  code: string;
  tax_id: string;
  trade_name: string;
  payment_terms_days: number;
  avg_lead_time_days: number;
  rating: number;
  status: 'activo' | 'en_revision' | 'suspendido';
}

export interface SeedSupplierCatalog {
  id: number;
  supplier_id: number;
  part_id: number;
  supplier_sku: string;
  unit_cost: number;
  moq: number;
  lead_time_days: number;
  is_preferred: boolean;
}

export type PoStatus =
  | 'borrador'
  | 'pendiente_aprobacion'
  | 'enviada'
  | 'recibida_parcial'
  | 'recibida'
  | 'cancelada';

export interface SeedPurchaseOrder {
  id: number;
  po_number: string;
  supplier_id: number;
  warehouse_id: number;
  status: PoStatus;
  expected_date: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  created_by: number;
  approved_by: number | null;
  received_by: number | null;
}

export interface SeedPurchaseOrderItem {
  id: number;
  purchase_order_id: number;
  part_id: number;
  quantity_ordered: number;
  quantity_received: number;
  unit_cost: number;
  line_total: number; // STORED: quantity_ordered * unit_cost
}

export interface SeedInventoryMovement {
  id: number;
  movement_type:
    | 'entrada_compra'
    | 'salida_venta'
    | 'transferencia_salida'
    | 'transferencia_entrada'
    | 'ajuste_positivo'
    | 'ajuste_negativo';
  part_id: number;
  warehouse_id: number;
  quantity_delta: number;
  balance_before: number;
  balance_after: number;
  reference_id: string;
  reason: string;
  performed_by: number;
  created_at: string;
}

export interface TorqueErpSeedDataset {
  roles: RoleDefinition[];
  role_permissions: SeedRolePermission[];
  warehouses: SeedWarehouse[];
  users: SeedUser[];
  rbac_audit_log: SeedRbacAuditLog[];
  categories: SeedCategory[];
  brands: SeedBrand[];
  parts: SeedPart[];
  vehicle_applications: SeedVehicleApplication[];
  inventory_levels: SeedInventoryLevel[];
  suppliers: SeedSupplier[];
  supplier_catalog: SeedSupplierCatalog[];
  purchase_orders: SeedPurchaseOrder[];
  purchase_order_items: SeedPurchaseOrderItem[];
  inventory_movements: SeedInventoryMovement[];
}

const buildRolePermissions = (): SeedRolePermission[] => {
  const rows: SeedRolePermission[] = [];
  let id = 1;
  for (const role of INITIAL_ROLES) {
    for (const mod of ERP_MODULES) {
      rows.push({
        id: id++,
        role_id: role.id,
        module_code: mod.id,
        access_level: INITIAL_MATRIX[role.id]?.[mod.id] || 'ninguno',
      });
    }
  }
  return rows;
};

export const SEED_DATA: TorqueErpSeedDataset = {
  roles: INITIAL_ROLES,
  role_permissions: buildRolePermissions(),
  warehouses: [
    { id: 1, code: 'ALM-CDMX', name: 'CEDIS Norte Vallejo', city: 'Ciudad de México', state_region: 'CDMX', manager_name: 'Carlos Méndez', is_active: true },
    { id: 2, code: 'ALM-GDL', name: 'Sucursal Occidente Zapopan', city: 'Guadalajara', state_region: 'Jalisco', manager_name: 'Lucía Herrera', is_active: true },
    { id: 3, code: 'ALM-MTY', name: 'Sucursal Industrial Apodaca', city: 'Monterrey', state_region: 'Nuevo León', manager_name: 'Jorge Salinas', is_active: true },
  ],
  users: [
    { id: 1, email: 'admin@torqueerp.mx', full_name: 'Raúl Morales', role_id: 'admin', warehouse_id: null, mfa_enabled: true, is_active: true },
    { id: 2, email: 'compras@torqueerp.mx', full_name: 'Fernanda Soto', role_id: 'compras', warehouse_id: null, mfa_enabled: true, is_active: true },
    { id: 3, email: 'almacen.cdmx@torqueerp.mx', full_name: 'Carlos Méndez', role_id: 'almacen', warehouse_id: 1, mfa_enabled: false, is_active: true },
    { id: 4, email: 'almacen.gdl@torqueerp.mx', full_name: 'Lucía Herrera', role_id: 'almacen', warehouse_id: 2, mfa_enabled: false, is_active: true },
    { id: 5, email: 'ventas.cdmx@torqueerp.mx', full_name: 'Diego Navarro', role_id: 'ventas', warehouse_id: 1, mfa_enabled: false, is_active: true },
    { id: 6, email: 'catalogo@torqueerp.mx', full_name: 'Sofía Delgado', role_id: 'catalogo', warehouse_id: null, mfa_enabled: true, is_active: true },
    { id: 7, email: 'auditoria@torqueerp.mx', full_name: 'Héctor Vázquez', role_id: 'auditor', warehouse_id: null, mfa_enabled: true, is_active: true },
  ],
  rbac_audit_log: [
    {
      id: 1,
      actor_user_id: 1,
      target_role_id: 'compras',
      previous_json: '{"module":"purchases","access_level":"editar"}',
      next_json: '{"module":"purchases","access_level":"aprobar"}',
      created_at: '2026-12-28T14:22:10.000Z',
    },
    {
      id: 2,
      actor_user_id: 1,
      target_role_id: 'ventas',
      previous_json: '{"cost_visibility":"Costo y margen"}',
      next_json: '{"cost_visibility":"Solo precio de lista"}',
      created_at: '2026-12-29T09:15:40.000Z',
    },
    {
      id: 3,
      actor_user_id: 1,
      target_role_id: 'auditor',
      previous_json: '{"mfa_required":false}',
      next_json: '{"mfa_required":true}',
      created_at: '2026-12-30T17:04:55.000Z',
    },
  ],
  categories: [
    { id: 1, code: 'CAT-FRN', name: 'Sistema de frenos', parent_id: null, min_margin_pct: 20 },
    { id: 2, code: 'CAT-MTR', name: 'Motor y sobrealimentación', parent_id: null, min_margin_pct: 18 },
    { id: 3, code: 'CAT-SUS', name: 'Suspensión y dirección', parent_id: null, min_margin_pct: 18 },
    { id: 4, code: 'CAT-ENC', name: 'Encendido y filtros', parent_id: null, min_margin_pct: 22 },
    { id: 5, code: 'CAT-BAL', name: 'Balatas y discos', parent_id: 1, min_margin_pct: 20 },
  ],
  brands: [
    { id: 1, name: 'Brembo', country_origin: 'Italia', tier: 'OEM' },
    { id: 2, name: 'BorgWarner', country_origin: 'Alemania', tier: 'OEM' },
    { id: 3, name: 'Bilstein', country_origin: 'Alemania', tier: 'Aftermarket Premium' },
    { id: 4, name: 'Bosch', country_origin: 'Alemania', tier: 'OES' },
    { id: 5, name: 'Denso', country_origin: 'Japón', tier: 'OEM' },
    { id: 6, name: 'NGK', country_origin: 'Japón', tier: 'OEM' },
  ],
  parts: [
    { id: 1, sku: 'FRN-BRM-0982', oem_number: '5Q0-615-301F', name: 'Kit Discos y Balatas Cerámicas Delanteras', category_id: 5, brand_id: 1, cost_price: 2180.0, sale_price: 3490.0, min_stock: 4, reorder_point: 8, max_stock: 30, is_active: true },
    { id: 2, sku: 'MTR-BWG-7183', oem_number: '06K-145-722H', name: 'Turbocargador K04 Twin-Scroll', category_id: 2, brand_id: 2, cost_price: 11450.0, sale_price: 16900.0, min_stock: 1, reorder_point: 3, max_stock: 8, is_active: true },
    { id: 3, sku: 'SUS-BLS-4410', oem_number: '3C0-413-031E', name: 'Par Amortiguadores Gas B6 Sport', category_id: 3, brand_id: 3, cost_price: 4200.0, sale_price: 6250.0, min_stock: 2, reorder_point: 5, max_stock: 18, is_active: true },
    { id: 4, sku: 'ENC-BSH-1104', oem_number: '04E-905-110K', name: 'Juego 4 Bobinas de Encendido Directo', category_id: 4, brand_id: 4, cost_price: 1650.0, sale_price: 2590.0, min_stock: 6, reorder_point: 12, max_stock: 40, is_active: true },
    { id: 5, sku: 'ENC-NGK-9421', oem_number: '06K-905-601B', name: 'Set 4 Bujías Iridium IX Alta Duración', category_id: 4, brand_id: 6, cost_price: 540.0, sale_price: 890.0, min_stock: 10, reorder_point: 20, max_stock: 80, is_active: true },
    { id: 6, sku: 'MTR-DNS-3309', oem_number: '23250-0T020', name: 'Inyector de Combustible Multipunto', category_id: 2, brand_id: 5, cost_price: 920.0, sale_price: 1450.0, min_stock: 8, reorder_point: 14, max_stock: 50, is_active: true },
    { id: 7, sku: 'FRN-BSH-5520', oem_number: '1K0-698-451G', name: 'Balatas Traseras QuietCast Cerámicas', category_id: 5, brand_id: 4, cost_price: 680.0, sale_price: 1120.0, min_stock: 5, reorder_point: 10, max_stock: 36, is_active: true },
    { id: 8, sku: 'SUS-BLS-8822', oem_number: '5Q0-513-029N', name: 'Amortiguador Trasero B4 OE Replacement', category_id: 3, brand_id: 3, cost_price: 1290.0, sale_price: 1990.0, min_stock: 4, reorder_point: 8, max_stock: 24, is_active: true },
    { id: 9, sku: 'ENC-DNS-2019', oem_number: '17801-0P050', name: 'Filtro de Aire Panel Sintético Lavable', category_id: 4, brand_id: 5, cost_price: 295.0, sale_price: 495.0, min_stock: 10, reorder_point: 18, max_stock: 60, is_active: true },
    { id: 10, sku: 'MTR-BWG-0091', oem_number: '06J-145-702L', name: 'Válvula Diverter Reforzada (Inactiva)', category_id: 2, brand_id: 2, cost_price: 1100.0, sale_price: 1590.0, min_stock: 0, reorder_point: 0, max_stock: 5, is_active: false },
  ],
  vehicle_applications: [
    { id: 1, part_id: 1, make: 'Volkswagen', model: 'Golf GTI MK7', year_from: 2015, year_to: 2021, engine: '2.0L TSI' },
    { id: 2, part_id: 1, make: 'Audi', model: 'A3', year_from: 2015, year_to: 2020, engine: '2.0L TFSI' },
    { id: 3, part_id: 2, make: 'Volkswagen', model: 'Golf R', year_from: 2016, year_to: 2021, engine: '2.0L TSI EA888' },
    { id: 4, part_id: 2, make: 'Audi', model: 'S3', year_from: 2016, year_to: 2022, engine: '2.0L TFSI' },
    { id: 5, part_id: 3, make: 'Volkswagen', model: 'Passat', year_from: 2014, year_to: 2020, engine: '2.5L / 2.0T' },
    { id: 6, part_id: 4, make: 'Volkswagen', model: 'Jetta MK7', year_from: 2019, year_to: 2025, engine: '1.4L TSI' },
    { id: 7, part_id: 4, make: 'SEAT', model: 'León', year_from: 2017, year_to: 2022, engine: '1.4L TSI' },
    { id: 8, part_id: 5, make: 'Volkswagen', model: 'Tiguan', year_from: 2018, year_to: 2024, engine: '2.0L TSI' },
    { id: 9, part_id: 6, make: 'Toyota', model: 'Corolla', year_from: 2016, year_to: 2023, engine: '1.8L / 2.0L' },
    { id: 10, part_id: 7, make: 'Volkswagen', model: 'Jetta MK6', year_from: 2013, year_to: 2018, engine: '2.0L / 1.8T' },
    { id: 11, part_id: 8, make: 'Audi', model: 'A3', year_from: 2014, year_to: 2020, engine: '1.8T / 2.0T' },
    { id: 12, part_id: 9, make: 'Toyota', model: 'RAV4', year_from: 2019, year_to: 2025, engine: '2.5L' },
    { id: 13, part_id: 9, make: 'Toyota', model: 'Camry', year_from: 2018, year_to: 2024, engine: '2.5L' },
    { id: 14, part_id: 10, make: 'Volkswagen', model: 'GTI MK6', year_from: 2010, year_to: 2014, engine: '2.0L TSI' },
  ],
  inventory_levels: [
    { id: 1, part_id: 1, warehouse_id: 1, bin_location: 'A-01-B2', quantity_on_hand: 15, quantity_reserved: 3, available_qty: 12, version: 4 },
    { id: 2, part_id: 1, warehouse_id: 2, bin_location: 'B-02-A1', quantity_on_hand: 6, quantity_reserved: 1, available_qty: 5, version: 2 },
    { id: 3, part_id: 2, warehouse_id: 1, bin_location: 'C-04-A1', quantity_on_hand: 3, quantity_reserved: 1, available_qty: 2, version: 5 }, // bajo punto reorden (3)
    { id: 4, part_id: 2, warehouse_id: 3, bin_location: 'M-01-C3', quantity_on_hand: 1, quantity_reserved: 1, available_qty: 0, version: 3 }, // agotado disponible
    { id: 5, part_id: 3, warehouse_id: 1, bin_location: 'D-02-A2', quantity_on_hand: 7, quantity_reserved: 0, available_qty: 7, version: 1 },
    { id: 6, part_id: 3, warehouse_id: 2, bin_location: 'B-05-B1', quantity_on_hand: 3, quantity_reserved: 1, available_qty: 2, version: 2 },
    { id: 7, part_id: 4, warehouse_id: 1, bin_location: 'A-03-C1', quantity_on_hand: 22, quantity_reserved: 4, available_qty: 18, version: 6 },
    { id: 8, part_id: 4, warehouse_id: 3, bin_location: 'M-02-A4', quantity_on_hand: 8, quantity_reserved: 2, available_qty: 6, version: 3 },
    { id: 9, part_id: 5, warehouse_id: 1, bin_location: 'E-01-A1', quantity_on_hand: 40, quantity_reserved: 6, available_qty: 34, version: 8 },
    { id: 10, part_id: 5, warehouse_id: 2, bin_location: 'B-01-A2', quantity_on_hand: 14, quantity_reserved: 2, available_qty: 12, version: 2 },
    { id: 11, part_id: 6, warehouse_id: 1, bin_location: 'C-02-B3', quantity_on_hand: 12, quantity_reserved: 2, available_qty: 10, version: 3 },
    { id: 12, part_id: 6, warehouse_id: 3, bin_location: 'M-03-B2', quantity_on_hand: 5, quantity_reserved: 1, available_qty: 4, version: 1 },
    { id: 13, part_id: 7, warehouse_id: 1, bin_location: 'A-02-B1', quantity_on_hand: 16, quantity_reserved: 2, available_qty: 14, version: 4 },
    { id: 14, part_id: 7, warehouse_id: 2, bin_location: 'B-03-C1', quantity_on_hand: 7, quantity_reserved: 0, available_qty: 7, version: 1 },
    { id: 15, part_id: 8, warehouse_id: 1, bin_location: 'D-03-B2', quantity_on_hand: 11, quantity_reserved: 1, available_qty: 10, version: 2 },
    { id: 16, part_id: 9, warehouse_id: 1, bin_location: 'E-02-C2', quantity_on_hand: 28, quantity_reserved: 3, available_qty: 25, version: 5 },
    { id: 17, part_id: 9, warehouse_id: 2, bin_location: 'B-04-A1', quantity_on_hand: 9, quantity_reserved: 0, available_qty: 9, version: 2 },
    { id: 18, part_id: 10, warehouse_id: 1, bin_location: 'Z-99-OBS', quantity_on_hand: 1, quantity_reserved: 0, available_qty: 1, version: 1 },
  ],
  suppliers: [
    { id: 1, code: 'PRV-ABJ', tax_id: 'ABJ1403219A2', trade_name: 'AutoBajío Mayorista', payment_terms_days: 30, avg_lead_time_days: 4, rating: 4.8, status: 'activo' },
    { id: 2, code: 'PRV-EUP', tax_id: 'EUP1807124B7', trade_name: 'EuroParts Importaciones', payment_terms_days: 45, avg_lead_time_days: 10, rating: 4.6, status: 'activo' },
    { id: 3, code: 'PRV-NPA', tax_id: 'NPA2001095K1', trade_name: 'Nippon AutoSupply MX', payment_terms_days: 30, avg_lead_time_days: 6, rating: 4.4, status: 'activo' },
    { id: 4, code: 'PRV-SUSP', tax_id: 'RPF1209052M8', trade_name: 'Refacciones del Pacífico', payment_terms_days: 15, avg_lead_time_days: 14, rating: 2.3, status: 'suspendido' },
  ],
  supplier_catalog: [
    { id: 1, supplier_id: 1, part_id: 1, supplier_sku: 'ABJ-BRM-982', unit_cost: 2180.0, moq: 4, lead_time_days: 3, is_preferred: true },
    { id: 2, supplier_id: 2, part_id: 1, supplier_sku: 'EUR-5Q0-301F', unit_cost: 2295.0, moq: 2, lead_time_days: 8, is_preferred: false },
    { id: 3, supplier_id: 2, part_id: 2, supplier_sku: 'EUR-K04-722H', unit_cost: 11450.0, moq: 1, lead_time_days: 11, is_preferred: true },
    { id: 4, supplier_id: 1, part_id: 3, supplier_sku: 'ABJ-BLS-4410', unit_cost: 4200.0, moq: 2, lead_time_days: 5, is_preferred: true },
    { id: 5, supplier_id: 2, part_id: 4, supplier_sku: 'EUR-BSH-1104', unit_cost: 1650.0, moq: 6, lead_time_days: 6, is_preferred: true },
    { id: 6, supplier_id: 1, part_id: 4, supplier_sku: 'ABJ-BSH-1104', unit_cost: 1710.0, moq: 4, lead_time_days: 2, is_preferred: false },
    { id: 7, supplier_id: 3, part_id: 5, supplier_sku: 'NPA-NGK-9421', unit_cost: 540.0, moq: 10, lead_time_days: 4, is_preferred: true },
    { id: 8, supplier_id: 3, part_id: 6, supplier_sku: 'NPA-DNS-3309', unit_cost: 920.0, moq: 4, lead_time_days: 6, is_preferred: true },
    { id: 9, supplier_id: 1, part_id: 7, supplier_sku: 'ABJ-BSH-5520', unit_cost: 680.0, moq: 6, lead_time_days: 3, is_preferred: true },
    { id: 10, supplier_id: 2, part_id: 8, supplier_sku: 'EUR-BLS-8822', unit_cost: 1290.0, moq: 4, lead_time_days: 9, is_preferred: true },
    { id: 11, supplier_id: 3, part_id: 9, supplier_sku: 'NPA-DNS-2019', unit_cost: 295.0, moq: 10, lead_time_days: 5, is_preferred: true },
    { id: 12, supplier_id: 4, part_id: 9, supplier_sku: 'RPF-AIR-2019', unit_cost: 280.0, moq: 20, lead_time_days: 15, is_preferred: false },
  ],
  purchase_orders: [
    // Tier 1: <= $50,000 (Compras autoriza)
    { id: 1, po_number: 'OC-2026-0001', supplier_id: 1, warehouse_id: 1, status: 'recibida', expected_date: '2026-12-20', subtotal: 21800.0, tax_amount: 3488.0, total_amount: 25288.0, created_by: 2, approved_by: 2, received_by: 3 },
    // Tier 2: $50,000.01 a $250,000 (Doble revisión)
    { id: 2, po_number: 'OC-2026-0002', supplier_id: 2, warehouse_id: 1, status: 'enviada', expected_date: '2027-01-08', subtotal: 57250.0, tax_amount: 9160.0, total_amount: 66410.0, created_by: 2, approved_by: 1, received_by: null },
    // Tier 2 parcial
    { id: 3, po_number: 'OC-2026-0003', supplier_id: 1, warehouse_id: 2, status: 'recibida_parcial', expected_date: '2027-01-03', subtotal: 46800.0, tax_amount: 7488.0, total_amount: 54288.0, created_by: 2, approved_by: 1, received_by: 4 },
    // Tier 3: > $250,000 (Solo Administrador general)
    { id: 4, po_number: 'OC-2026-0004', supplier_id: 2, warehouse_id: 3, status: 'pendiente_aprobacion', expected_date: '2027-01-20', subtotal: 229000.0, tax_amount: 36640.0, total_amount: 265640.0, created_by: 2, approved_by: null, received_by: null },
    // Borrador
    { id: 5, po_number: 'OC-2026-0005', supplier_id: 3, warehouse_id: 1, status: 'borrador', expected_date: '2027-01-15', subtotal: 10800.0, tax_amount: 1728.0, total_amount: 12528.0, created_by: 2, approved_by: null, received_by: null },
  ],
  purchase_order_items: [
    { id: 1, purchase_order_id: 1, part_id: 1, quantity_ordered: 10, quantity_received: 10, unit_cost: 2180.0, line_total: 21800.0 },
    { id: 2, purchase_order_id: 2, part_id: 2, quantity_ordered: 5, quantity_received: 0, unit_cost: 11450.0, line_total: 57250.0 },
    { id: 3, purchase_order_id: 3, part_id: 3, quantity_ordered: 8, quantity_received: 4, unit_cost: 4200.0, line_total: 33600.0 },
    { id: 4, purchase_order_id: 3, part_id: 4, quantity_ordered: 8, quantity_received: 8, unit_cost: 1650.0, line_total: 13200.0 },
    { id: 5, purchase_order_id: 4, part_id: 2, quantity_ordered: 20, quantity_received: 0, unit_cost: 11450.0, line_total: 229000.0 },
    { id: 6, purchase_order_id: 5, part_id: 5, quantity_ordered: 20, quantity_received: 0, unit_cost: 540.0, line_total: 10800.0 },
  ],
  inventory_movements: [
    { id: 1, movement_type: 'entrada_compra', part_id: 1, warehouse_id: 1, quantity_delta: 10, balance_before: 7, balance_after: 17, reference_id: 'OC-2026-0001', reason: 'Recepción de proveedor AutoBajío', performed_by: 3, created_at: '2026-12-20T16:10:00.000Z' },
    { id: 2, movement_type: 'salida_venta', part_id: 1, warehouse_id: 1, quantity_delta: -2, balance_before: 17, balance_after: 15, reference_id: 'FAC-2026-4410', reason: 'Venta mostrador taller convenio', performed_by: 5, created_at: '2026-12-22T11:30:00.000Z' },
    { id: 3, movement_type: 'entrada_compra', part_id: 3, warehouse_id: 2, quantity_delta: 4, balance_before: 0, balance_after: 4, reference_id: 'OC-2026-0003', reason: 'Entrega parcial en Zapopan', performed_by: 4, created_at: '2026-12-26T13:00:00.000Z' },
    { id: 4, movement_type: 'transferencia_salida', part_id: 3, warehouse_id: 2, quantity_delta: -1, balance_before: 4, balance_after: 3, reference_id: 'TRF-2026-0112', reason: 'Traspaso urgente a CDMX Norte', performed_by: 4, created_at: '2026-12-27T09:00:00.000Z' },
    { id: 5, movement_type: 'transferencia_entrada', part_id: 3, warehouse_id: 1, quantity_delta: 1, balance_before: 6, balance_after: 7, reference_id: 'TRF-2026-0112', reason: 'Recepción confirmada en destino', performed_by: 3, created_at: '2026-12-28T15:40:00.000Z' },
    { id: 6, movement_type: 'salida_venta', part_id: 2, warehouse_id: 1, quantity_delta: -1, balance_before: 4, balance_after: 3, reference_id: 'FAC-2026-4498', reason: 'Venta especial cliente flotilla', performed_by: 5, created_at: '2026-12-29T12:18:00.000Z' },
    { id: 7, movement_type: 'ajuste_positivo', part_id: 5, warehouse_id: 1, quantity_delta: 2, balance_before: 38, balance_after: 40, reference_id: 'CC-2026-0088', reason: 'Conteo cíclico conciliado', performed_by: 3, created_at: '2026-12-30T10:05:00.000Z' },
    { id: 8, movement_type: 'ajuste_negativo', part_id: 7, warehouse_id: 1, quantity_delta: -1, balance_before: 17, balance_after: 16, reference_id: 'MER-2026-0014', reason: 'Empaque dañado en anaquel', performed_by: 3, created_at: '2026-12-30T18:20:00.000Z' },
  ],
};

export interface SeederTableSummary {
  table: keyof TorqueErpSeedDataset;
  domain: string;
  count: number;
  notes: string;
}

export function getSeederSummary(): SeederTableSummary[] {
  return [
    { table: 'roles', domain: 'RBAC', count: SEED_DATA.roles.length, notes: 'Perfiles operativos base con SoD y MFA' },
    { table: 'role_permissions', domain: 'RBAC', count: SEED_DATA.role_permissions.length, notes: 'Matriz completa 6 roles × 8 módulos' },
    { table: 'warehouses', domain: 'Organización', count: SEED_DATA.warehouses.length, notes: 'CDMX, Guadalajara y Monterrey' },
    { table: 'users', domain: 'RBAC', count: SEED_DATA.users.length, notes: 'Incluye 2 encargados de almacén para TRF' },
    { table: 'rbac_audit_log', domain: 'Auditoría', count: SEED_DATA.rbac_audit_log.length, notes: 'Eventos inmutables de cambios RBAC' },
    { table: 'categories', domain: 'Catálogo', count: SEED_DATA.categories.length, notes: 'Jerarquía con parent_id y margen mínimo' },
    { table: 'brands', domain: 'Catálogo', count: SEED_DATA.brands.length, notes: 'Brembo, BorgWarner, Bilstein, Bosch, Denso, NGK' },
    { table: 'parts', domain: 'Catálogo', count: SEED_DATA.parts.length, notes: '9 SKUs activos + 1 inactivo (borrado lógico)' },
    { table: 'vehicle_applications', domain: 'Catálogo', count: SEED_DATA.vehicle_applications.length, notes: 'Compatibilidad VW, Audi, SEAT, Toyota' },
    { table: 'inventory_levels', domain: 'Inventario', count: SEED_DATA.inventory_levels.length, notes: 'Incluye alertas de reorden y stock agotado' },
    { table: 'suppliers', domain: 'Proveedores', count: SEED_DATA.suppliers.length, notes: '3 activos + 1 suspendido para probar RN-08' },
    { table: 'supplier_catalog', domain: 'Proveedores', count: SEED_DATA.supplier_catalog.length, notes: 'Relación N:M con MOQ, costo y preferido' },
    { table: 'purchase_orders', domain: 'Compras', count: SEED_DATA.purchase_orders.length, notes: 'Cubre los 3 umbrales RN-03 y 5 estados' },
    { table: 'purchase_order_items', domain: 'Compras', count: SEED_DATA.purchase_order_items.length, notes: 'Partidas con line_total y parcialidades' },
    { table: 'inventory_movements', domain: 'Kárdex', count: SEED_DATA.inventory_movements.length, notes: 'Entradas, salidas, TRF y ajustes conciliados' },
  ];
}
