export type PermissionLevel = 'total' | 'aprobar' | 'editar' | 'lectura' | 'ninguno';

export type RoleCategory =
  | 'Gobierno'
  | 'Abastecimiento'
  | 'Logística'
  | 'Comercial'
  | 'Datos maestros'
  | 'Control';

export interface ErpModuleDef {
  id: string;
  name: string;
  shortName: string;
  description: string;
  sensitiveFields: string[];
}

export interface RoleDefinition {
  id: string;
  code: string;
  name: string;
  category: RoleCategory;
  summary: string;
  warehouseScope: 'Todas las sucursales' | 'Sucursal asignada' | 'Solo lectura global';
  costVisibility: 'Costo y margen' | 'Solo precio de lista' | 'Solo valuación agregada';
  sessionPolicy: string;
  mfaRequired: boolean;
  allowedActions: string[];
  restrictedActions: string[];
  isCustom?: boolean;
}

export type RequirementKind = 'funcional' | 'no_funcional' | 'seguridad' | 'infraestructura';
export type RequirementPriority = 'Alta' | 'Media' | 'Baja';
export type RequirementStatus = 'Aprobado' | 'En revisión' | 'Pendiente';

export interface RequirementItem {
  id: string;
  kind: RequirementKind;
  priority: RequirementPriority;
  status: RequirementStatus;
  module: string;
  title: string;
  description: string;
  acceptanceCriteria: string;
}

export interface BusinessRule {
  id: string;
  code: string;
  category: 'Inventario' | 'Compras' | 'Precios' | 'Seguridad (SoD)' | 'Auditoría';
  enforcement: 'Motor MySQL' | 'Backend API' | 'Flujo operativo';
  severity: 'Crítica' | 'Obligatoria';
  title: string;
  rule: string;
  exceptionPolicy: string;
}

export const PERMISSION_ORDER: PermissionLevel[] = [
  'ninguno',
  'lectura',
  'editar',
  'aprobar',
  'total',
];

export const PERMISSION_LABELS: Record<PermissionLevel, string> = {
  total: 'Total',
  aprobar: 'Aprobar',
  editar: 'Editar',
  lectura: 'Lectura',
  ninguno: 'Sin acceso',
};

export const ERP_MODULES: ErpModuleDef[] = [
  {
    id: 'roles',
    name: 'Usuarios y roles (RBAC)',
    shortName: 'Roles',
    description: 'Gestión de cuentas, asignación de sucursal, revocación y políticas MFA.',
    sensitiveFields: ['Permisos efectivos', 'Bitácora de accesos', 'Estado MFA'],
  },
  {
    id: 'catalog',
    name: 'Catálogo maestro de autopartes',
    shortName: 'Catálogo',
    description: 'SKU interno, número OEM, marca, categoría y compatibilidad vehicular.',
    sensitiveFields: ['Costo de reposición', 'Margen objetivo', 'Estado activo/baja'],
  },
  {
    id: 'inventory',
    name: 'Inventario físico en tiempo real',
    shortName: 'Inventario',
    description: 'Existencia por almacén, ubicación bin, apartado y punto de reorden.',
    sensitiveFields: ['Stock físico', 'Reservado', 'Conteo cíclico'],
  },
  {
    id: 'transfers',
    name: 'Transferencias entre almacenes',
    shortName: 'Traslados',
    description: 'Envío y recepción con doble confirmación entre sucursales.',
    sensitiveFields: ['Folio de tránsito', 'Diferencias en recepción'],
  },
  {
    id: 'suppliers',
    name: 'Proveedores y convenios',
    shortName: 'Proveedores',
    description: 'Directorio fiscal, condiciones de crédito, MOQ, lead time y listas de costo.',
    sensitiveFields: ['RFC / Tax ID', 'Días de crédito', 'Costos pactados'],
  },
  {
    id: 'purchases',
    name: 'Órdenes de compra',
    shortName: 'Compras',
    description: 'Emisión, aprobación por monto, seguimiento y recepción de mercancía.',
    sensitiveFields: ['Monto total OC', 'Autorizador', 'Variación de costo'],
  },
  {
    id: 'sales',
    name: 'Mostrador, cotización y reservas',
    shortName: 'Ventas',
    description: 'Consulta de disponibilidad vendible, apartado de piezas y salida por factura.',
    sensitiveFields: ['Precio lista', 'Descuento aplicado', 'Reserva activa'],
  },
  {
    id: 'audit',
    name: 'Kárdex y auditoría',
    shortName: 'Kárdex',
    description: 'Libro mayor inmutable de entradas, salidas, ajustes y trazabilidad.',
    sensitiveFields: ['Saldo previo / nuevo', 'Usuario ejecutor', 'Motivo y soporte'],
  },
];

export const INITIAL_ROLES: RoleDefinition[] = [
  {
    id: 'admin',
    code: 'ROL-ADM',
    name: 'Administrador general',
    category: 'Gobierno',
    summary: 'Responsable de la configuración global, alta de sucursales, asignación de roles y gobierno de excepciones.',
    warehouseScope: 'Todas las sucursales',
    costVisibility: 'Costo y margen',
    sessionPolicy: 'Sesión máxima 4 h · Bloqueo por inactividad 15 min',
    mfaRequired: true,
    allowedActions: [
      'Crear, modificar y suspender cuentas y roles de usuario',
      'Configurar sucursales, almacenes y límites de aprobación de compra',
      'Autorizar excepciones extraordinarias con motivo auditado',
      'Consultar todos los reportes financieros, operativos y de auditoría',
    ],
    restrictedActions: [
      'No puede eliminar físicamente registros del kárdex ni facturas emitidas',
      'No puede desactivar el registro obligatorio de auditoría en transacciones',
    ],
  },
  {
    id: 'compras',
    code: 'ROL-COM',
    name: 'Jefe de compras y proveedores',
    category: 'Abastecimiento',
    summary: 'Administra el catálogo de proveedores, negocia costos pactados, MOQ y gestiona órdenes de compra.',
    warehouseScope: 'Todas las sucursales',
    costVisibility: 'Costo y margen',
    sessionPolicy: 'Sesión máxima 8 h · Bloqueo por inactividad 20 min',
    mfaRequired: true,
    allowedActions: [
      'Dar de alta y evaluar proveedores activos o en revisión',
      'Mantener costos pactados, MOQ y lead time por SKU',
      'Generar órdenes de compra y enviarlas a autorización o al proveedor',
      'Aprobar órdenes dentro de su límite autorizado ($50,000 MXN)',
    ],
    restrictedActions: [
      'No puede registrar la recepción física en almacén (segregación SoD)',
      'No puede modificar existencias físicas ni realizar ajustes manuales',
      'No puede alterar precios de venta al público sin validación de Catálogo',
    ],
  },
  {
    id: 'almacen',
    code: 'ROL-ALM',
    name: 'Responsable de almacén',
    category: 'Logística',
    summary: 'Ejecuta la operación física diaria: recepción de compras, surtido de pedidos, transferencias y conteos cíclicos.',
    warehouseScope: 'Sucursal asignada',
    costVisibility: 'Solo precio de lista',
    sessionPolicy: 'Sesión máxima 8 h · Acceso por terminal autorizada',
    mfaRequired: false,
    allowedActions: [
      'Recibir mercancía contra una orden de compra enviada y registrar lotes',
      'Ejecutar transferencias de salida y confirmar recepciones en destino',
      'Registrar conteos cíclicos y proponer ajustes por merma o daño',
      'Actualizar ubicaciones físicas (pasillo, rack, bin)',
    ],
    restrictedActions: [
      'No puede crear ni aprobar órdenes de compra',
      'No puede ver costos pactados de proveedores ni márgenes de ganancia',
      'No puede aprobar sus propios ajustes cuando exceden $5,000 MXN',
    ],
  },
  {
    id: 'ventas',
    code: 'ROL-VTA',
    name: 'Ejecutivo de ventas y mostrador',
    category: 'Comercial',
    summary: 'Atiende clientes y talleres consultando disponibilidad en tiempo real, compatibilidad vehicular y reservas.',
    warehouseScope: 'Sucursal asignada',
    costVisibility: 'Solo precio de lista',
    sessionPolicy: 'Sesión máxima 8 h · Bloqueo por inactividad 20 min',
    mfaRequired: false,
    allowedActions: [
      'Consultar stock disponible (físico menos reservado) en todas las sucursales',
      'Buscar autopartes por SKU, número OEM, marca o vehículo compatible',
      'Crear reservas temporales de piezas vinculadas a cotización o pedido',
      'Solicitar transferencia de sucursal cuando su almacén no tenga stock',
    ],
    restrictedActions: [
      'No puede visualizar costos de compra, márgenes ni lista de proveedores',
      'No puede aplicar descuentos por debajo del precio piso sin aprobación',
      'No puede modificar inventario físico ni cancelar movimientos de kárdex',
    ],
  },
  {
    id: 'catalogo',
    code: 'ROL-CAT',
    name: 'Analista de catálogo y precios',
    category: 'Datos maestros',
    summary: 'Gobierna la calidad de datos maestros: altas de SKU, equivalencias OEM, aplicaciones vehiculares y listas de precio.',
    warehouseScope: 'Todas las sucursales',
    costVisibility: 'Costo y margen',
    sessionPolicy: 'Sesión máxima 8 h · Bloqueo por inactividad 20 min',
    mfaRequired: true,
    allowedActions: [
      'Registrar nuevos SKUs, números OEM, marcas y jerarquías de categoría',
      'Mantener la matriz de compatibilidad vehicular (marca, modelo, año, motor)',
      'Definir precios de lista, márgenes mínimos y umbrales de reorden',
      'Inactivar referencias obsoletas preservando su historial',
    ],
    restrictedActions: [
      'No puede emitir órdenes de compra ni confirmar recepciones',
      'No puede alterar cantidades de inventario físico',
      'No puede eliminar SKUs con movimientos registrados en kárdex',
    ],
  },
  {
    id: 'auditor',
    code: 'ROL-AUD',
    name: 'Auditor y dirección financiera',
    category: 'Control',
    summary: 'Supervisa la integridad del inventario, valuación agregada, cumplimiento de SoD y trazabilidad completa sin permisos de edición.',
    warehouseScope: 'Solo lectura global',
    costVisibility: 'Solo valuación agregada',
    sessionPolicy: 'Sesión máxima 4 h · Bloqueo por inactividad 15 min',
    mfaRequired: true,
    allowedActions: [
      'Inspeccionar el kárdex histórico completo con filtros por usuario y folio',
      'Exportar reportes de valuación, diferencias de conteo y compras',
      'Revisar autorizaciones fuera de rango y cambios en permisos de rol',
    ],
    restrictedActions: [
      'Sin permisos de creación, edición, aprobación o eliminación en ningún módulo',
    ],
  },
];

export const INITIAL_MATRIX: Record<string, Record<string, PermissionLevel>> = {
  admin: {
    roles: 'total',
    catalog: 'total',
    inventory: 'total',
    transfers: 'aprobar',
    suppliers: 'total',
    purchases: 'aprobar',
    sales: 'aprobar',
    audit: 'lectura',
  },
  compras: {
    roles: 'ninguno',
    catalog: 'lectura',
    inventory: 'lectura',
    transfers: 'ninguno',
    suppliers: 'total',
    purchases: 'aprobar',
    sales: 'ninguno',
    audit: 'lectura',
  },
  almacen: {
    roles: 'ninguno',
    catalog: 'lectura',
    inventory: 'editar',
    transfers: 'editar',
    suppliers: 'ninguno',
    purchases: 'lectura',
    sales: 'ninguno',
    audit: 'lectura',
  },
  ventas: {
    roles: 'ninguno',
    catalog: 'lectura',
    inventory: 'lectura',
    transfers: 'ninguno',
    suppliers: 'ninguno',
    purchases: 'ninguno',
    sales: 'editar',
    audit: 'ninguno',
  },
  catalogo: {
    roles: 'ninguno',
    catalog: 'total',
    inventory: 'lectura',
    transfers: 'ninguno',
    suppliers: 'lectura',
    purchases: 'ninguno',
    sales: 'lectura',
    audit: 'lectura',
  },
  auditor: {
    roles: 'lectura',
    catalog: 'lectura',
    inventory: 'lectura',
    transfers: 'lectura',
    suppliers: 'lectura',
    purchases: 'lectura',
    sales: 'lectura',
    audit: 'lectura',
  },
};

export const INITIAL_REQUIREMENTS: RequirementItem[] = [
  {
    id: 'RF-01',
    kind: 'funcional',
    priority: 'Alta',
    status: 'Aprobado',
    module: 'Roles',
    title: 'Control de acceso basado en roles (RBAC) y sucursal',
    description: 'Todo usuario debe iniciar sesión con un rol asignado y un alcance de sucursales explícito antes de acceder a cualquier vista del ERP.',
    acceptanceCriteria: 'El backend valida rol, permiso de módulo y sucursal en cada petición; sin permiso responde HTTP 403.',
  },
  {
    id: 'RF-02',
    kind: 'funcional',
    priority: 'Alta',
    status: 'Aprobado',
    module: 'Catálogo',
    title: 'Maestro unificado con equivalencias OEM y aplicación vehicular',
    description: 'Cada autoparte registra SKU único, referencia OEM, marca, categoría, unidad de medida y compatibilidad por vehículo.',
    acceptanceCriteria: 'Búsqueda combinada por SKU, OEM o modelo/año devuelve resultados en menos de 300 ms.',
  },
  {
    id: 'RF-03',
    kind: 'funcional',
    priority: 'Alta',
    status: 'Aprobado',
    module: 'Inventario',
    title: 'Disponibilidad real multi-almacén (físico vs. reservado)',
    description: 'Separar existencia física, reservada y disponible vendible por almacén y ubicación bin.',
    acceptanceCriteria: 'available_qty se calcula de forma consistente sin permitir sobreventa concurrente.',
  },
  {
    id: 'RF-04',
    kind: 'funcional',
    priority: 'Alta',
    status: 'Aprobado',
    module: 'Proveedores',
    title: 'Catálogo N:M de proveedores con histórico de costos',
    description: 'Permitir múltiples proveedores por SKU con SKU externo, costo pactado, moneda, MOQ, tiempo de entrega y marca de preferido.',
    acceptanceCriteria: 'Comparativa automática destaca el menor costo vigente y los días de entrega por autoparte.',
  },
  {
    id: 'RF-05',
    kind: 'funcional',
    priority: 'Alta',
    status: 'Aprobado',
    module: 'Compras',
    title: 'Flujo de órdenes de compra con aprobación escalonada',
    description: 'Soportar estados borrador, pendiente de aprobación, enviada, recibida parcial, recibida y cancelada.',
    acceptanceCriteria: 'Órdenes mayores al umbral configurado bloquean el envío hasta contar con firma de rol aprobador.',
  },
  {
    id: 'RF-06',
    kind: 'funcional',
    priority: 'Alta',
    status: 'En revisión',
    module: 'Traslados',
    title: 'Transferencias entre sucursales en dos tiempos',
    description: 'El origen descuenta a mercancía en tránsito y el destino suma al confirmar recepción física.',
    acceptanceCriteria: 'Si hay faltante al recibir, se genera incidencia auditable antes de cerrar el folio.',
  },
  {
    id: 'RF-07',
    kind: 'funcional',
    priority: 'Alta',
    status: 'Aprobado',
    module: 'Kárdex',
    title: 'Kárdex auditable e inmutable por movimiento',
    description: 'Registrar saldo previo, variación, saldo nuevo, costo, referencia, motivo, fecha y usuario ejecutor.',
    acceptanceCriteria: 'No existen endpoints UPDATE ni DELETE sobre la tabla de movimientos.',
  },
  {
    id: 'RF-08',
    kind: 'funcional',
    priority: 'Media',
    status: 'En revisión',
    module: 'Inventario',
    title: 'Alertas automáticas de punto de reorden',
    description: 'Detectar SKUs cuyo disponible iguale o sea inferior al punto de reorden y sugerir cantidad según máximo y proveedor preferido.',
    acceptanceCriteria: 'Generación de borrador de orden de compra en un clic desde la lista de alertas.',
  },
  {
    id: 'RF-09',
    kind: 'funcional',
    priority: 'Media',
    status: 'Pendiente',
    module: 'Ventas',
    title: 'Reservas con vencimiento automático',
    description: 'Las reservas de mostrador o cotización liberan el inventario automáticamente si expira el plazo sin facturar.',
    acceptanceCriteria: 'Expiración parametrizable por canal (24 h mostrador, 48 h taller convenio).',
  },
  {
    id: 'RNF-01',
    kind: 'seguridad',
    priority: 'Alta',
    status: 'Aprobado',
    module: 'Roles',
    title: 'Enmascaramiento de datos sensibles por rol en API',
    description: 'Los campos de costo unitario, margen y condiciones de proveedor no deben viajar en el JSON hacia roles sin permiso.',
    acceptanceCriteria: 'Pruebas automatizadas confirman ausencia de cost_price y tax_id en respuestas para rol ventas.',
  },
  {
    id: 'RNF-02',
    kind: 'seguridad',
    priority: 'Alta',
    status: 'Aprobado',
    module: 'Roles',
    title: 'Autenticación fuerte y revocación inmediata de sesión',
    description: 'MFA obligatorio para roles administrativos, compras, catálogo y auditoría; baja de usuario invalida tokens al instante.',
    acceptanceCriteria: 'El usuario revocado pierde acceso en la siguiente petición sin esperar expiración de token.',
  },
  {
    id: 'RNF-03',
    kind: 'no_funcional',
    priority: 'Alta',
    status: 'Aprobado',
    module: 'Inventario',
    title: 'Consistencia transaccional bajo alta concurrencia',
    description: 'Evitar condiciones de carrera cuando varios mostradores intentan vender las últimas piezas del mismo SKU.',
    acceptanceCriteria: 'Bloqueo pesimista (SELECT ... FOR UPDATE) en transacciones de descuento y recepción.',
  },
  {
    id: 'RNF-04',
    kind: 'infraestructura',
    priority: 'Alta',
    status: 'En revisión',
    module: 'Kárdex',
    title: 'Preparación sin estado (stateless) para Google Cloud Run',
    description: 'La aplicación Node.js debe leer configuración por variables de entorno, exponer /api/health y escuchar en PORT.',
    acceptanceCriteria: 'Contenedor ejecutable en Cloud Run con escalado horizontal a cero o múltiples instancias.',
  },
  {
    id: 'RNF-05',
    kind: 'infraestructura',
    priority: 'Alta',
    status: 'En revisión',
    module: 'Inventario',
    title: 'Esquema relacional MySQL 8.0 con pool y migraciones versionadas',
    description: 'Mantener integridad referencial InnoDB, codificación utf8mb4_unicode_ci, índices compuestos y scripts idempotentes.',
    acceptanceCriteria: 'Despliegue limpio mediante migraciones reproducibles en local (Docker) y Cloud SQL.',
  },
];

export const BUSINESS_RULES: BusinessRule[] = [
  {
    id: 'rn-01',
    code: 'RN-01',
    category: 'Inventario',
    enforcement: 'Motor MySQL',
    severity: 'Crítica',
    title: 'Stock físico nunca negativo ni inferior al reservado',
    rule: 'Ninguna venta, merma o transferencia puede dejar quantity_on_hand < 0 ni permitir que quantity_reserved supere la existencia física del almacén.',
    exceptionPolicy: 'Sin excepciones. El sistema rechaza la transacción automáticamente.',
  },
  {
    id: 'rn-02',
    code: 'RN-02',
    category: 'Seguridad (SoD)',
    enforcement: 'Backend API',
    severity: 'Crítica',
    title: 'Segregación entre quien compra y quien recibe',
    rule: 'El mismo usuario que emitió o aprobó una orden de compra no puede registrar la recepción física en almacén para ese mismo folio.',
    exceptionPolicy: 'Solo operable en sucursales unipersonales bajo autorización previa de Administración y marca de auditoría.',
  },
  {
    id: 'rn-03',
    code: 'RN-03',
    category: 'Compras',
    enforcement: 'Flujo operativo',
    severity: 'Obligatoria',
    title: 'Aprobación escalonada por monto de orden de compra',
    rule: 'Compras menores o iguales a $50,000.00 MXN: autoriza Jefe de compras. De $50,000.01 a $250,000.00 MXN: requiere doble revisión con Dirección. Mayores a $250,000.00 MXN: autorización exclusiva de Administración general.',
    exceptionPolicy: 'Dividir una compra intencionalmente en múltiples folios menores se considera incumplimiento auditable.',
  },
  {
    id: 'rn-04',
    code: 'RN-04',
    category: 'Auditoría',
    enforcement: 'Motor MySQL',
    severity: 'Crítica',
    title: 'Inmutabilidad del kárdex de inventario',
    rule: 'Ningún movimiento registrado en kárdex puede editarse ni borrarse. Todo error de captura se corrige mediante un contra-movimiento explícito con folio de referencia.',
    exceptionPolicy: 'Sin excepciones. Restringido a nivel de permisos de base de datos.',
  },
  {
    id: 'rn-05',
    code: 'RN-05',
    category: 'Inventario',
    enforcement: 'Backend API',
    severity: 'Obligatoria',
    title: 'Motivo, referencia y operador obligatorios en cada ajuste',
    rule: 'Todo ajuste positivo o negativo exige seleccionar categoría de motivo, documento soporte y usuario autenticado antes de persistir.',
    exceptionPolicy: 'Ajustes superiores a $5,000 MXN a costo requieren aprobación de Administración.',
  },
  {
    id: 'rn-06',
    code: 'RN-06',
    category: 'Precios',
    enforcement: 'Backend API',
    severity: 'Obligatoria',
    title: 'Protección de margen mínimo de venta',
    rule: 'El sistema impide cotizar o vender por debajo del costo promedio más el margen mínimo definido por categoría (default 18%).',
    exceptionPolicy: 'Liquidación de inventario obsoleto solo con aprobación del Analista de catálogo o Administrador.',
  },
  {
    id: 'rn-07',
    code: 'RN-07',
    category: 'Seguridad (SoD)',
    enforcement: 'Backend API',
    severity: 'Crítica',
    title: 'Ocultamiento de costos y proveedores para mostrador',
    rule: 'El rol Ventas y mostrador no debe recibir en pantalla ni en respuestas API el costo pactado, el margen real ni los datos fiscales de proveedores.',
    exceptionPolicy: 'Sin excepciones.',
  },
  {
    id: 'rn-08',
    code: 'RN-08',
    category: 'Compras',
    enforcement: 'Backend API',
    severity: 'Obligatoria',
    title: 'Validación de proveedor activo y MOQ vigente',
    rule: 'Solo se permite emitir órdenes a proveedores con estatus activo y respetando la cantidad mínima de orden (MOQ) definida en su catálogo.',
    exceptionPolicy: 'Excepción de MOQ permitida si el proveedor confirma por correo adjuntando nota en la OC.',
  },
  {
    id: 'rn-09',
    code: 'RN-09',
    category: 'Inventario',
    enforcement: 'Backend API',
    severity: 'Obligatoria',
    title: 'Doble confirmación en transferencias entre sucursales',
    rule: 'Al despachar una transferencia, la existencia pasa a estado en tránsito y solo se acredita en el almacén destino tras confirmación física del receptor.',
    exceptionPolicy: 'Diferencias de cantidad abren una incidencia pendiente sin ajustar el saldo automáticamente.',
  },
  {
    id: 'rn-10',
    code: 'RN-10',
    category: 'Precios',
    enforcement: 'Motor MySQL',
    severity: 'Obligatoria',
    title: 'Unicidad de SKU interno y borrado lógico exclusivo',
    rule: 'El código SKU no puede duplicarse ni reutilizarse. Autopartes y proveedores con historial solo se marcan como inactivos (borrado lógico).',
    exceptionPolicy: 'Sin excepciones para preservar integridad histórica.',
  },
  {
    id: 'rn-11',
    code: 'RN-11',
    category: 'Inventario',
    enforcement: 'Flujo operativo',
    severity: 'Obligatoria',
    title: 'Bloqueo temporal durante conteos cíclicos',
    rule: 'Cuando un almacén abre sesión de conteo físico sobre una ubicación bin o SKU, se congelan ajustes manuales hasta cerrar y conciliar diferencias.',
    exceptionPolicy: 'Las ventas urgentes se liberan únicamente tras conteo rápido verificado.',
  },
  {
    id: 'rn-12',
    code: 'RN-12',
    category: 'Auditoría',
    enforcement: 'Backend API',
    severity: 'Crítica',
    title: 'Trazabilidad de cambios en roles y permisos',
    rule: 'Toda modificación a la matriz RBAC, alta de usuario o cambio de sucursal asignada registra valor anterior, valor nuevo, autor y marca temporal UTC.',
    exceptionPolicy: 'Retención mínima de 5 años para auditorías fiscales e internas.',
  },
];

export function buildSpecificationMarkdown(
  roles: RoleDefinition[],
  matrix: Record<string, Record<string, PermissionLevel>>,
  requirements: RequirementItem[],
  rules: BusinessRule[],
): string {
  const lines: string[] = [];
  lines.push('# TorqueERP — Especificación de Roles, Requisitos y Reglas de Negocio');
  lines.push('');
  lines.push('## 1. Roles de Acceso (RBAC)');
  lines.push('');
  for (const r of roles) {
    lines.push(`### ${r.code} — ${r.name} (${r.category})`);
    lines.push(`- Alcance: ${r.warehouseScope}`);
    lines.push(`- Visibilidad de costos: ${r.costVisibility}`);
    lines.push(`- MFA obligatorio: ${r.mfaRequired ? 'Sí' : 'No'}`);
    lines.push(`- Resumen: ${r.summary}`);
    lines.push(`- Permitido: ${r.allowedActions.join('; ')}`);
    lines.push(`- Restringido: ${r.restrictedActions.join('; ')}`);
    lines.push('');
  }

  lines.push('## 2. Matriz de Permisos (Módulo × Rol)');
  lines.push('');
  lines.push(`| Módulo | ${roles.map((r) => r.code).join(' | ')} |`);
  lines.push(`| --- | ${roles.map(() => '---').join(' | ')} |`);
  for (const mod of ERP_MODULES) {
    const cells = roles.map((r) => PERMISSION_LABELS[matrix[r.id]?.[mod.id] || 'ninguno']);
    lines.push(`| ${mod.name} | ${cells.join(' | ')} |`);
  }
  lines.push('');

  lines.push('## 3. Requisitos del Sistema');
  lines.push('');
  for (const req of requirements) {
    lines.push(`- **${req.id}** [${req.priority} · ${req.status}] (${req.module}): ${req.title} — ${req.description} *Aceptación:* ${req.acceptanceCriteria}`);
  }
  lines.push('');

  lines.push('## 4. Reglas de Negocio');
  lines.push('');
  for (const rule of rules) {
    lines.push(`- **${rule.code}** [${rule.category} · ${rule.severity} · ${rule.enforcement}]: **${rule.title}**. ${rule.rule} *(Excepción: ${rule.exceptionPolicy})*`);
  }
  return lines.join('\n');
}
