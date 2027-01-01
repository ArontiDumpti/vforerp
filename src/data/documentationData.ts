export interface UseCaseSpec {
  id: string;
  name: string;
  module: string;
  primaryActors: string[];
  secondaryActors: string[];
  trigger: string;
  preconditions: string[];
  mainFlow: string[];
  alternateFlows: string[];
  postconditions: string[];
  relatedRules: string[];
  relatedRequirements: string[];
}

export interface TechStackEntry {
  layer: string;
  technology: string;
  version: string;
  status: 'Implementado' | 'Arquitectura objetivo';
  purpose: string;
}

export interface DictionaryTableSummary {
  table: string;
  domain: string;
  pk: string;
  keyColumns: string;
  constraints: string;
}

export interface UmlDiagramMeta {
  id:
    | 'use_cases'
    | 'class_diagram'
    | 'seq_purchase_order'
    | 'seq_rbac_masking'
    | 'state_purchase_order'
    | 'activity_transfer'
    | 'deployment_cloud_run'
    | 'components_frontend'
    | 'erd_database';
  code: string;
  title: string;
  umlType: string;
  summary: string;
  width: number;
  height: number;
}

export const UML_DIAGRAMS: UmlDiagramMeta[] = [
  {
    id: 'use_cases',
    code: 'UML-01',
    title: 'Diagrama de Casos de Uso del Sistema',
    umlType: 'Casos de Uso',
    summary: 'Interacción de los 6 roles RBAC con los 10 casos de uso centrales, incluyendo relaciones <<include>> y <<extend>>.',
    width: 1400,
    height: 820,
  },
  {
    id: 'class_diagram',
    code: 'UML-02',
    title: 'Diagrama de Clases del Dominio (RBAC y ERP)',
    umlType: 'Clases',
    summary: 'Estructura orientada a objetos y cardinalidades entre usuarios, roles, permisos, autopartes, almacenes, inventario, proveedores y compras.',
    width: 1400,
    height: 860,
  },
  {
    id: 'seq_purchase_order',
    code: 'UML-03',
    title: 'Secuencia: Emisión, Aprobación y Recepción de OC',
    umlType: 'Secuencia',
    summary: 'Flujo completo respetando la segregación de funciones (RN-02), umbrales de autorización (RN-03) y transacción atómica SELECT FOR UPDATE.',
    width: 1400,
    height: 820,
  },
  {
    id: 'seq_rbac_masking',
    code: 'UML-04',
    title: 'Secuencia: Autenticación RBAC y Enmascaramiento',
    umlType: 'Secuencia',
    summary: 'Validación de token, permisos por módulo/sucursal y ocultamiento de costos unitarios para el rol Ventas (RN-07).',
    width: 1400,
    height: 760,
  },
  {
    id: 'state_purchase_order',
    code: 'UML-05',
    title: 'Máquina de Estados: Orden de Compra',
    umlType: 'Estados',
    summary: 'Transiciones permitidas desde Borrador hasta Recibida o Cancelada, con guardas explícitas por rol y monto.',
    width: 1400,
    height: 680,
  },
  {
    id: 'activity_transfer',
    code: 'UML-06',
    title: 'Actividad: Transferencia entre Almacenes (2 tiempos)',
    umlType: 'Actividades',
    summary: 'Carriles (swimlanes) de Ventas, Almacén Origen, Backend/MySQL y Almacén Destino con validación de incidencias.',
    width: 1400,
    height: 820,
  },
  {
    id: 'deployment_cloud_run',
    code: 'UML-07',
    title: 'Diagrama de Despliegue: Cloud Run + MySQL 8.0',
    umlType: 'Despliegue',
    summary: 'Arquitectura stateless en Google Cloud Run conectada vía Cloud SQL Auth Proxy (Unix socket) hacia MySQL 8.0 con Secret Manager.',
    width: 1400,
    height: 760,
  },
  {
    id: 'components_frontend',
    code: 'UML-08',
    title: 'Diagrama de Componentes del Frontend Actual',
    umlType: 'Componentes',
    summary: 'Arquitectura modular React 19 + TypeScript de la landing page RBAC, simulador de roles, persistencia local y exportador Word (.docx).',
    width: 1400,
    height: 720,
  },
  {
    id: 'erd_database',
    code: 'UML-09',
    title: 'Diagrama Entidad-Relación de Base de Datos (15 Tablas MySQL)',
    umlType: 'ERD Relacional',
    summary: 'Modelo lógico-físico normalizado (3NF) para MySQL 8.0 InnoDB cubriendo RBAC, organización, catálogo maestro, inventario, proveedores, compras y kárdex.',
    width: 1460,
    height: 920,
  },
];

export const USE_CASES: UseCaseSpec[] = [
  {
    id: 'CU-01',
    name: 'Gestionar usuarios, roles y permisos (RBAC)',
    module: 'Usuarios y roles',
    primaryActors: ['Administrador general (ROL-ADM)'],
    secondaryActors: ['Servicio de identidad / MFA', 'Bitácora de auditoría'],
    trigger: 'El administrador ingresa al panel de roles para dar de alta, editar o suspender una cuenta o cambiar permisos.',
    preconditions: [
      'El usuario posee sesión activa con rol ROL-ADM y MFA verificado.',
      'El módulo Usuarios y roles está habilitado con permiso Total.',
    ],
    mainFlow: [
      'El administrador consulta la lista de roles existentes o solicita crear un nuevo rol.',
      'Define categoría operativa, alcance de sucursales, visibilidad de costos, MFA obligatorio y restricciones SoD.',
      'Configura los permisos por módulo (Sin acceso, Lectura, Editar, Aprobar, Total) en la matriz RBAC.',
      'El sistema valida que no se desactive la auditoría obligatoria ni se creen privilegios huérfanos.',
      'El sistema persiste la configuración y registra el cambio (valor anterior, nuevo, autor y fecha UTC).',
    ],
    alternateFlows: [
      'FA-01 (Código duplicado): Si el código de rol ya existe, el sistema rechaza el guardado con HTTP 409.',
      'FA-02 (Suspensión de usuario): Al suspender una cuenta, el sistema revoca inmediatamente sus sesiones activas.',
    ],
    postconditions: [
      'El rol y su matriz de permisos quedan activos para todas las sesiones nuevas y vigentes.',
      'Existe un registro inmutable en la bitácora de seguridad.',
    ],
    relatedRules: ['RN-12'],
    relatedRequirements: ['RF-01', 'RNF-01', 'RNF-02'],
  },
  {
    id: 'CU-02',
    name: 'Administrar catálogo maestro y compatibilidad vehicular',
    module: 'Catálogo maestro',
    primaryActors: ['Analista de catálogo y precios (ROL-CAT)', 'Administrador general (ROL-ADM)'],
    secondaryActors: ['Motor de base de datos MySQL'],
    trigger: 'Se requiere incorporar una nueva autoparte, actualizar su número OEM, precio de lista o compatibilidad.',
    preconditions: [
      'Usuario autenticado con permiso Editar o Total en Catálogo maestro.',
      'Las categorías y marcas base existen en el sistema.',
    ],
    mainFlow: [
      'El analista captura SKU interno, número OEM, descripción, marca, categoría, unidad y peso.',
      'Define costo de referencia, precio de lista, margen mínimo, stock mínimo, punto de reorden y stock máximo.',
      'Asocia uno o varios registros de compatibilidad vehicular (armadora, modelo, rango de años y motor).',
      'El sistema valida unicidad del SKU, rangos numéricos coherentes (mínimo <= reorden <= máximo) y margen piso.',
      'El sistema almacena el registro y actualiza el índice de búsqueda.',
    ],
    alternateFlows: [
      'FA-01 (SKU duplicado): El motor rechaza la inserción mediante restricción UNIQUE.',
      'FA-02 (Baja de SKU con historial): Se aplica borrado lógico (is_active = 0) sin eliminar movimientos.',
    ],
    postconditions: [
      'La autoparte queda disponible para consulta de ventas, vinculación a proveedores e inventario.',
    ],
    relatedRules: ['RN-06', 'RN-10'],
    relatedRequirements: ['RF-02'],
  },
  {
    id: 'CU-03',
    name: 'Consultar disponibilidad en tiempo real y enmascarar costos',
    module: 'Inventario / Ventas',
    primaryActors: ['Ejecutivo de ventas (ROL-VTA)', 'Responsable de almacén (ROL-ALM)', 'Analista de catálogo (ROL-CAT)'],
    secondaryActors: ['Middleware RBAC', 'API REST / WebSocket'],
    trigger: 'Un usuario busca un SKU, número OEM o modelo de vehículo para verificar existencias.',
    preconditions: [
      'El usuario está autenticado y tiene al menos permiso de Lectura en Inventario o Catálogo.',
    ],
    mainFlow: [
      'El cliente envía el criterio de búsqueda junto con el token de sesión.',
      'El backend verifica el rol, la sucursal asignada y el nivel de visibilidad de costos.',
      'El repositorio consulta stock físico, reservado y disponible calculado (on_hand - reserved) por almacén.',
      'El serializador omite campos sensibles (cost_price, margen, proveedor) si el rol es Ventas o Almacén.',
      'La interfaz muestra resultados con actualización en tiempo real.',
    ],
    alternateFlows: [
      'FA-01 (Sin resultados): Se devuelve lista vacía con sugerencia de limpiar filtros.',
      'FA-02 (Token expirado): Respuesta HTTP 401 solicitando nueva autenticación.',
    ],
    postconditions: [
      'El usuario conoce la disponibilidad real vendible sin exponer información confidencial no autorizada.',
    ],
    relatedRules: ['RN-01', 'RN-07'],
    relatedRequirements: ['RF-02', 'RF-03', 'RNF-01'],
  },
  {
    id: 'CU-04',
    name: 'Administrar proveedores y catálogo de costos pactados',
    module: 'Proveedores y convenios',
    primaryActors: ['Jefe de compras (ROL-COM)', 'Administrador general (ROL-ADM)'],
    secondaryActors: ['Base de datos MySQL'],
    trigger: 'Se da de alta un proveedor o se negocia un nuevo costo, MOQ o lead time para una autoparte.',
    preconditions: [
      'El usuario posee permiso Total o Editar en el módulo Proveedores.',
    ],
    mainFlow: [
      'El comprador registra o edita razón social, RFC/Tax ID, contacto, moneda, días de crédito y estatus.',
      'Vincula un SKU existente con el código externo del proveedor, costo unitario pactado, MOQ y lead time.',
      'Indica si el proveedor es preferido para ese SKU.',
      'Si se marca como preferido, el sistema desmarca automáticamente al anterior preferido del mismo SKU.',
      'El sistema actualiza la comparativa de precios y fecha de vigencia.',
    ],
    alternateFlows: [
      'FA-01 (RFC duplicado): Se bloquea el registro indicando el proveedor existente.',
      'FA-02 (Proveedor suspendido): No podrá seleccionarse al emitir nuevas órdenes de compra.',
    ],
    postconditions: [
      'El catálogo N:M refleja el mejor costo vigente y tiempos de entrega actualizados.',
    ],
    relatedRules: ['RN-08', 'RN-10'],
    relatedRequirements: ['RF-04'],
  },
  {
    id: 'CU-05',
    name: 'Emitir y aprobar orden de compra por umbrales',
    module: 'Órdenes de compra',
    primaryActors: ['Jefe de compras (ROL-COM)'],
    secondaryActors: ['Administrador general (ROL-ADM)', 'Dirección / Auditoría'],
    trigger: 'Se detecta una alerta de punto de reorden o se solicita abastecimiento manual.',
    preconditions: [
      'El proveedor tiene estatus activo.',
      'Cada partida existe en el catálogo y respeta MOQ o incluye justificación documentada.',
    ],
    mainFlow: [
      'El comprador selecciona proveedor, almacén destino, fecha estimada y partidas con costo pactado.',
      'El sistema calcula subtotal, IVA (16%) y monto total.',
      'El sistema evalúa el umbral de autorización según RN-03 (< $50k, $50k-$250k, > $250k MXN).',
      'Si excede el límite del creador, la orden pasa a estado Pendiente de aprobación.',
      'El rol aprobador revisa y firma la orden; esta cambia a estado Enviada.',
    ],
    alternateFlows: [
      'FA-01 (Proveedor suspendido o bajo MOQ): Se rechaza el envío hasta corregir o documentar excepción.',
      'FA-02 (Rechazo del aprobador): La orden regresa a Borrador con observaciones obligatorias.',
    ],
    postconditions: [
      'Existe un folio único OC-AAAA-NNNN en estado Enviada visible en solo lectura para el almacén destino.',
    ],
    relatedRules: ['RN-02', 'RN-03', 'RN-08'],
    relatedRequirements: ['RF-05', 'RF-08'],
  },
  {
    id: 'CU-06',
    name: 'Recibir mercancía contra orden de compra',
    module: 'Inventario / Compras',
    primaryActors: ['Responsable de almacén (ROL-ALM)'],
    secondaryActors: ['Motor MySQL (transacción atómica)', 'Kárdex'],
    trigger: 'Llega un embarque físico del proveedor al almacén destino.',
    preconditions: [
      'La orden de compra está en estado Enviada o Recibida parcial.',
      'El usuario receptor es distinto al usuario que emitió o aprobó la OC (segregación SoD).',
    ],
    mainFlow: [
      'El almacén selecciona el folio OC y captura cantidades físicas recibidas, lote y ubicación bin.',
      'El backend inicia transacción MySQL con SELECT ... FOR UPDATE sobre inventory_levels.',
      'Incrementa quantity_on_hand, actualiza versión y registra movimiento entrada_compra en el kárdex.',
      'Actualiza quantity_received en purchase_order_items.',
      'Cambia estado de la OC a Recibida parcial o Recibida según pendientes.',
    ],
    alternateFlows: [
      'FA-01 (Conflicto SoD): Si receptor == creador/aprobador, el backend bloquea salvo excepción autorizada.',
      'FA-02 (Excedente recibido): No se permite recibir más de lo ordenado sin ampliar la OC.',
    ],
    postconditions: [
      'Las existencias aumentan en tiempo real y queda trazabilidad completa en kárdex.',
    ],
    relatedRules: ['RN-01', 'RN-02', 'RN-04', 'RN-05'],
    relatedRequirements: ['RF-03', 'RF-05', 'RF-07', 'RNF-03'],
  },
  {
    id: 'CU-07',
    name: 'Reservar piezas y registrar salida por venta',
    module: 'Mostrador y reservas',
    primaryActors: ['Ejecutivo de ventas (ROL-VTA)'],
    secondaryActors: ['Responsable de almacén (ROL-ALM)', 'Motor MySQL'],
    trigger: 'Un cliente solicita cotización con apartado o confirma la compra en mostrador.',
    preconditions: [
      'Existe disponibilidad vendible suficiente (available_qty >= cantidad solicitada).',
      'El precio de venta respeta el margen mínimo de la categoría.',
    ],
    mainFlow: [
      'El vendedor crea una reserva vinculada al folio de cotización y el plazo de expiración.',
      'El sistema bloquea la fila en transacción e incrementa quantity_reserved.',
      'Al facturarse, el sistema descuenta simultáneamente quantity_on_hand y quantity_reserved.',
      'Registra el movimiento salida_venta en el kárdex con folio de factura y costo unitario interno.',
    ],
    alternateFlows: [
      'FA-01 (Expiración): Un proceso programado libera quantity_reserved si vence el plazo sin facturar.',
      'FA-02 (Precio bajo piso): Requiere aprobación del Analista de catálogo o Administrador.',
    ],
    postconditions: [
      'El stock disponible se recalcula instantáneamente para evitar sobreventas concurrentes.',
    ],
    relatedRules: ['RN-01', 'RN-04', 'RN-06', 'RN-07'],
    relatedRequirements: ['RF-03', 'RF-09', 'RNF-03'],
  },
  {
    id: 'CU-08',
    name: 'Transferir inventario entre almacenes (2 tiempos)',
    module: 'Transferencias',
    primaryActors: ['Responsable de almacén origen (ROL-ALM)', 'Responsable de almacén destino (ROL-ALM)'],
    secondaryActors: ['Ejecutivo de ventas (solicitante)', 'Kárdex'],
    trigger: 'Se requiere rebalancear existencias o surtir un pedido desde otra sucursal.',
    preconditions: [
      'Almacén origen y destino son distintos.',
      'El almacén origen cuenta con available_qty suficiente.',
    ],
    mainFlow: [
      'El origen genera el folio TRF, descuenta el stock físico y registra transferencia_salida en kárdex.',
      'La mercancía queda marcada en tránsito sin sumarse todavía al disponible de destino.',
      'Al arribar, el destino valida físicamente cantidades y confirma la recepción.',
      'El sistema incrementa el stock en destino y genera transferencia_entrada en kárdex.',
    ],
    alternateFlows: [
      'FA-01 (Diferencia física): Si llegan menos piezas, se abre incidencia auditable sin auto-ajustar.',
    ],
    postconditions: [
      'Ambos almacenes reflejan saldos exactos y existe vínculo de trazabilidad mediante el folio TRF.',
    ],
    relatedRules: ['RN-01', 'RN-04', 'RN-09'],
    relatedRequirements: ['RF-06', 'RF-07'],
  },
  {
    id: 'CU-09',
    name: 'Ejecutar conteo cíclico y ajuste de inventario',
    module: 'Inventario físico',
    primaryActors: ['Responsable de almacén (ROL-ALM)', 'Administrador general (ROL-ADM)'],
    secondaryActors: ['Auditor y dirección financiera (ROL-AUD)'],
    trigger: 'Inicia un programa de auditoría física o se detecta una diferencia/merma en anaquel.',
    preconditions: [
      'La ubicación bin o SKU entra en estado de congelamiento temporal de ajustes.',
    ],
    mainFlow: [
      'El operador captura la cantidad física contada y selecciona categoría de motivo y documento soporte.',
      'El sistema calcula la diferencia contra el saldo teórico del sistema.',
      'Si el valor a costo supera $5,000 MXN, se envía a aprobación de Administración.',
      'Una vez aprobado, se aplica ajuste_positivo o ajuste_negativo en kárdex y se desbloquea el SKU.',
    ],
    alternateFlows: [
      'FA-01 (Auto-aprobación denegada): Almacén no puede aprobar ajustes mayores a su límite.',
    ],
    postconditions: [
      'Saldo físico y teórico quedan conciliados con respaldo documental y firma de autorización.',
    ],
    relatedRules: ['RN-01', 'RN-04', 'RN-05', 'RN-11'],
    relatedRequirements: ['RF-07'],
  },
  {
    id: 'CU-10',
    name: 'Auditar kárdex, cumplimiento SoD y exportar reportes',
    module: 'Kárdex y auditoría',
    primaryActors: ['Auditor y dirección financiera (ROL-AUD)', 'Administrador general (ROL-ADM)'],
    secondaryActors: ['Motor de reportes / Exportación CSV-JSON-MD'],
    trigger: 'Cierre mensual, revisión de diferencias de inventario o auditoría externa.',
    preconditions: [
      'El usuario posee permiso de Lectura en Kárdex y MFA validado.',
    ],
    mainFlow: [
      'El auditor filtra movimientos por rango de fechas, sucursal, tipo de movimiento, usuario o folio.',
      'Verifica alertas de segregación de funciones, excepciones autorizadas y cambios en matriz RBAC.',
      'Exporta el paquete de auditoría en formato CSV, Markdown o JSON.',
    ],
    alternateFlows: [
      'FA-01 (Intento de modificación): Cualquier petición PUT/PATCH/DELETE es rechazada con HTTP 403.',
    ],
    postconditions: [
      'Se obtiene evidencia verificable y trazable sin alterar ningún dato operativo.',
    ],
    relatedRules: ['RN-04', 'RN-12'],
    relatedRequirements: ['RF-07', 'RNF-02'],
  },
];

export const TECH_STACK: TechStackEntry[] = [
  {
    layer: 'Interfaz web (Frontend)',
    technology: 'React',
    version: '19.x',
    status: 'Implementado',
    purpose: 'Construcción de la landing page modular, matriz RBAC interactiva y simulador de accesos por rol.',
  },
  {
    layer: 'Tipado estático',
    technology: 'TypeScript',
    version: '5.x / 7.x',
    status: 'Implementado',
    purpose: 'Contratos estrictos para roles, matriz de permisos, casos de uso, requisitos y reglas de negocio.',
  },
  {
    layer: 'Empaquetado y dev server',
    technology: 'Vite',
    version: '8.x',
    status: 'Implementado',
    purpose: 'Compilación rápida de assets, tree-shaking y copia de recursos gráficos generados.',
  },
  {
    layer: 'Sistema de diseño / CSS',
    technology: 'Tailwind CSS',
    version: '4.x',
    status: 'Implementado',
    purpose: 'Estilos utilitarios consistentes, diseño responsivo, tipografía Plus Jakarta Sans + JetBrains Mono y cifras tabulares.',
  },
  {
    layer: 'Iconografía UI',
    technology: 'Lucide React',
    version: '0.546',
    status: 'Implementado',
    purpose: 'Iconos lineales limpios para navegación, acciones y controles de seguridad.',
  },
  {
    layer: 'Generación Word (.docx)',
    technology: 'docx',
    version: '9.x',
    status: 'Implementado',
    purpose: 'Generación nativa de documentos OOXML (.docx) en el navegador con tablas, encabezados, pies de página e imágenes PNG.',
  },
  {
    layer: 'Renderizado UML',
    technology: 'HTML5 Canvas 2D API',
    version: 'Nativo',
    status: 'Implementado',
    purpose: 'Dibujo programático de los 9 diagramas (8 UML + 1 ERD relacional) en alta resolución (2x) listos para vista web e incrustación en Word.',
  },
  {
    layer: 'Persistencia local actual',
    technology: 'Web localStorage',
    version: 'Nativo',
    status: 'Implementado',
    purpose: 'Conserva roles personalizados, ajustes de matriz y estados de requisitos sin habilitar nube aún.',
  },
  {
    layer: 'Backend API (Siguiente fase)',
    technology: 'Node.js + Express',
    version: '22 LTS / 4.x',
    status: 'Arquitectura objetivo',
    purpose: 'API REST stateless, middleware RBAC, validación con Zod y enmascaramiento de campos sensibles por rol.',
  },
  {
    layer: 'Tiempo real (Siguiente fase)',
    technology: 'WebSockets (ws)',
    version: '8.x',
    status: 'Arquitectura objetivo',
    purpose: 'Difusión en tiempo real de cambios de stock y reservas entre sucursales conectadas.',
  },
  {
    layer: 'Base de datos (Siguiente fase)',
    technology: 'MySQL (InnoDB)',
    version: '8.0',
    status: 'Arquitectura objetivo',
    purpose: 'Almacenamiento relacional con utf8mb4_unicode_ci, claves foráneas, FULLTEXT, triggers y SELECT ... FOR UPDATE.',
  },
  {
    layer: 'Despliegue Cloud',
    technology: 'Google Cloud Run',
    version: 'Gen 2',
    status: 'Arquitectura objetivo',
    purpose: 'Ejecución contenerizada stateless, escalado automático, HTTPS gestionado y conexión por Cloud SQL Auth Proxy.',
  },
  {
    layer: 'Seguridad y secretos',
    technology: 'Secret Manager + IAM',
    version: 'GCP',
    status: 'Arquitectura objetivo',
    purpose: 'Resguardo de credenciales MySQL y claves de firma sin incluir secretos en código fuente o imágenes Docker.',
  },
];

export const DATA_DICTIONARY_SUMMARY: DictionaryTableSummary[] = [
  { table: 'roles', domain: 'RBAC', pk: 'id', keyColumns: 'code (UQ), name, category, warehouse_scope, cost_visibility, mfa_required', constraints: 'CHECK valid scope/visibility' },
  { table: 'role_permissions', domain: 'RBAC', pk: 'id', keyColumns: 'role_id (FK), module_code, access_level', constraints: 'UNIQUE (role_id, module_code)' },
  { table: 'users', domain: 'RBAC', pk: 'id', keyColumns: 'email (UQ), full_name, role_id (FK), warehouse_id (FK), is_active', constraints: 'FK roles, FK warehouses' },
  { table: 'rbac_audit_log', domain: 'Auditoría', pk: 'id', keyColumns: 'actor_user_id, target_role_id, previous_json, next_json, created_at', constraints: 'Solo INSERT (inmutable)' },
  { table: 'warehouses', domain: 'Organización', pk: 'id', keyColumns: 'code (UQ), name, city, state_region, manager_name, is_active', constraints: 'UNIQUE code' },
  { table: 'categories', domain: 'Catálogo', pk: 'id', keyColumns: 'code (UQ), name, parent_id (FK self)', constraints: 'Auto-referencia opcional' },
  { table: 'brands', domain: 'Catálogo', pk: 'id', keyColumns: 'name (UQ), country_origin, tier', constraints: 'ENUM tier' },
  { table: 'parts', domain: 'Catálogo', pk: 'id', keyColumns: 'sku (UQ), oem_number, category_id, brand_id, cost_price, sale_price, reorder_point', constraints: 'FULLTEXT search, CHECK precios' },
  { table: 'vehicle_applications', domain: 'Catálogo', pk: 'id', keyColumns: 'part_id (FK), make, model, year_from, year_to, engine', constraints: 'CHECK year_from <= year_to' },
  { table: 'inventory_levels', domain: 'Inventario', pk: 'id', keyColumns: 'part_id (FK), warehouse_id (FK), bin_location, on_hand, reserved, available_qty', constraints: 'GENERATED STORED, CHECK >= 0' },
  { table: 'suppliers', domain: 'Proveedores', pk: 'id', keyColumns: 'code (UQ), tax_id (UQ), trade_name, payment_terms_days, status', constraints: 'CHECK rating 1..5' },
  { table: 'supplier_catalog', domain: 'Proveedores', pk: 'id', keyColumns: 'supplier_id (FK), part_id (FK), supplier_sku, unit_cost, moq, is_preferred', constraints: 'UNIQUE (supplier_id, part_id)' },
  { table: 'purchase_orders', domain: 'Compras', pk: 'id', keyColumns: 'po_number (UQ), supplier_id, warehouse_id, status, subtotal, total_amount, created_by', constraints: 'SoD creator != receiver' },
  { table: 'purchase_order_items', domain: 'Compras', pk: 'id', keyColumns: 'purchase_order_id (FK), part_id (FK), qty_ordered, qty_received, unit_cost', constraints: 'CHECK received <= ordered' },
  { table: 'inventory_movements', domain: 'Kárdex', pk: 'id', keyColumns: 'movement_type, part_id, warehouse_id, delta, balance_before, balance_after, performed_by', constraints: 'Solo INSERT (inmutable)' },
];

export interface PatternComparisonRow {
  criterion: string;
  mvc: string;
  mvvm: string;
  chosen: string;
}

export const ARCHITECTURE_DECISION = {
  frontendPattern: 'Arquitectura Orientada a Componentes con Flujo Unidireccional + MVVM ligero (React Hooks)',
  backendPattern: 'Arquitectura en Capas (Layered Architecture: Routes → Services → Repositories) con API REST',
  whyNotClassicMvc:
    'No se utilizó MVC clásico de servidor (ej. plantillas renderizadas como EJS/Blade/JSP) porque en un ERP de autopartes con inventario en tiempo real, filtros instantáneos, matriz RBAC interactiva y simulador de roles, recargar vistas HTML desde el servidor genera latencia innecesaria y acopla la interfaz de usuario a los controladores. React desacopla totalmente la capa de presentación del backend.',
  whyMvvmHybrid:
    'En el frontend sí se adopta una variante ligera de MVVM: los datos puros (src/data/erpBlueprint.ts y documentationData.ts) actúan como Model; los componentes React con hooks (useState, useMemo, useEffect) funcionan como ViewModel transformando estado reactivo en vistas filtradas; y el JSX estilizado con Tailwind representa la View. A diferencia del MVVM bidireccional clásico (Angular/WPF), React mantiene flujo unidireccional de datos, lo que facilita depurar cambios en permisos RBAC y saldos de inventario.',
  whyLayeredBackend:
    'Para la fase productiva con Node.js + Express + Cloud Run se elige Arquitectura en Capas (Controller/Route → Middleware Auth/RBAC → Domain Service → Repository SQL) en lugar de MVC tradicional porque las reglas críticas (SoD RN-02, umbrales de compra RN-03, enmascaramiento de costos RN-07 y transacciones SELECT FOR UPDATE) pertenecen al dominio de negocio y deben poder invocarse tanto desde REST como desde WebSockets o tareas programadas sin depender de la capa HTTP.',
};

export const PATTERN_COMPARISON: PatternComparisonRow[] = [
  {
    criterion: 'Separación de reglas de negocio (SoD / RN)',
    mvc: 'Suele concentrar lógica en controladores ("Fat Controllers"), difícil de reutilizar fuera de HTTP.',
    mvvm: 'Excelente para estado de interfaz, pero no gobierna transacciones ACID ni seguridad del servidor.',
    chosen: 'La capa Domain Service concentra RN-01..RN-12, reutilizable en REST, WebSocket y jobs.',
  },
  {
    criterion: 'Reactividad e inventario en tiempo real',
    mvc: 'Recarga completa o parcial de plantillas HTML; menor fluidez en tablas de alta densidad.',
    mvvm: 'Data-binding reactivo eficiente; el enlace bidireccional puede ocultar efectos colaterales.',
    chosen: 'Flujo unidireccional (React 19) con reconciliación determinista y renderizado veloz.',
  },
  {
    criterion: 'Seguridad RBAC y enmascaramiento (RN-07)',
    mvc: 'Riesgo de filtrar campos sensibles al pasar entidades directas a la vista.',
    mvvm: 'No protege por sí solo; el cliente nunca debe decidir qué campos confidenciales existen.',
    chosen: 'Middleware RBAC + Serializer/DTO dedicado en servidor antes de emitir el JSON.',
  },
  {
    criterion: 'Escalabilidad en Google Cloud Run',
    mvc: 'Puede acoplar sesiones en memoria del servidor web.',
    mvvm: 'Frontend estático/CDN completamente desacoplado.',
    chosen: 'Contenedor API 100% stateless + SPA compilada servida estáticamente o vía CDN.',
  },
  {
    criterion: 'Mantenibilidad y pruebas unitarias',
    mvc: 'Pruebas requieren simular peticiones HTTP completas para probar reglas.',
    mvvm: 'Fácil de probar estado de pantalla y validaciones de formulario.',
    chosen: 'Pruebas aisladas por capa: unitarias en Services, integración en Repositories SQL y UI en componentes.',
  },
];

export const DATABASE_DECISION = {
  type: 'Base de Datos Relacional (RDBMS) — MySQL 8.0 (Motor InnoDB, Tercera Forma Normal 3NF)',
  isRelational: true,
  summary:
    'Sí, la base de datos es estrictamente RELACIONAL (MySQL 8.0 con motor transaccional InnoDB y codificación utf8mb4_unicode_ci). Para un ERP de autopartes que controla existencias concurrentes, costos pactados por proveedor, compatibilidad vehicular y auditoría contable, un modelo relacional normalizado es indispensable; una base NoSQL documental comprometería la integridad de saldos y duplicaría información crítica.',
  reasons: [
    {
      title: 'Consistencia estricta ACID y transacciones concurrentes',
      detail: 'Cuando dos mostradores venden simultáneamente la última unidad de un SKU, MySQL InnoDB garantiza atomicidad y aislamiento mediante transacciones explícitas y bloqueo pesimista (SELECT ... FOR UPDATE), evitando sobreventa (RN-01).',
    },
    {
      title: 'Integridad referencial nativa (FK, UNIQUE, CHECK)',
      detail: 'El motor impide por diseño registrar existencias de un SKU inexistente, emitir órdenes a proveedores inválidos, duplicar códigos SKU/RFC o dejar saldos negativos (chk_inventory_non_negative).',
    },
    {
      title: 'Relaciones complejas muchos-a-muchos (N:M) y consultas cruzadas',
      detail: 'Un repuesto tiene múltiples proveedores (supplier_catalog con costos y MOQ), múltiples aplicaciones vehiculares (vehicle_applications) y stock en múltiples almacenes (inventory_levels). Las uniones (JOIN) y funciones ventana (MIN() OVER) resuelven comparativas de precio sin duplicar datos.',
    },
    {
      title: 'Normalización 3NF contra anomalías de actualización',
      detail: 'Si cambia la razón social de un proveedor o la descripción OEM de una pieza, se actualiza en una sola fila; en una base documental habría que actualizar miles de documentos históricos con riesgo de inconsistencia.',
    },
    {
      title: 'Kárdex inmutable y trazabilidad auditable',
      detail: 'Las relaciones estrictas entre usuarios, roles, órdenes de compra y movimientos permiten auditar de extremo a extremo quién creó, aprobó y recibió cada folio, y restringir UPDATE/DELETE en el motor (RN-04).',
    },
    {
      title: 'Compatibilidad directa con Google Cloud SQL',
      detail: 'MySQL 8.0 se integra nativamente con Cloud SQL for MySQL y Cloud Run mediante Unix Socket (Cloud SQL Auth Proxy), respaldos automáticos, replicación y recuperación punto en el tiempo.',
    },
  ],
  comparison: [
    {
      aspect: 'Transacciones de stock',
      sql: 'ACID nativo multi-fila y multi-tabla con bloqueo SELECT ... FOR UPDATE.',
      nosql: 'Limitado a documentos individuales; las transacciones distribuidas son más complejas y lentas.',
    },
    {
      aspect: 'Integridad referencial (PK/FK)',
      sql: 'Aplicada automáticamente por el motor InnoDB antes de confirmar escritura.',
      nosql: 'No existe nativamente; debe programarse y vigilarse manualmente en el código.',
    },
    {
      aspect: 'Comparativa de costos N:M',
      sql: 'Tabla puente supplier_catalog + JOINs y funciones ventana optimizadas con índices.',
      nosql: 'Requiere desnormalización masiva o múltiples consultas secuenciales desde el backend.',
    },
    {
      aspect: 'Auditoría contable / Kárdex',
      sql: 'Esquema rígido, tipos DECIMAL(12,2) exactos sin errores de punto flotante y solo INSERT.',
      nosql: 'Esquema flexible puede introducir tipos inconsistentes o campos faltantes con el tiempo.',
    },
    {
      aspect: 'Cuándo sí usar NoSQL',
      sql: 'No ideal para logs masivos sin estructura, cachés efímeras o sesiones volátiles.',
      nosql: 'Complemento válido solo para caché (Redis), logs de telemetría o colas temporales.',
    },
  ],
};

export const IMPLEMENTATION_PHASES = [
  {
    phase: 'Fase 1 (Actual)',
    title: 'Landing page, gobierno RBAC, requisitos y reglas',
    deliverables: 'Landing interactiva, catálogo de 6 roles base + roles personalizados, matriz editable de permisos, 14 requisitos, 12 reglas de negocio, argumentación arquitectural, 8 diagramas UML, ERD relacional (15 tablas) y documentación Word (.docx).',
  },
  {
    phase: 'Fase 2',
    title: 'Base de datos MySQL 8.0 local y migraciones',
    deliverables: 'Ejecución local vía Docker Compose, 15 tablas InnoDB con restricciones CHECK/UNIQUE/FK, vistas operativas, triggers de protección y procedimientos almacenados con SELECT FOR UPDATE.',
  },
  {
    phase: 'Fase 3',
    title: 'Backend Node.js, autenticación real y RBAC en API',
    deliverables: 'Middleware JWT + MFA, verificación de permisos por endpoint, enmascaramiento de campos sensibles por rol (RN-07), auditoría automática y WebSockets para inventario en vivo.',
  },
  {
    phase: 'Fase 4',
    title: 'Módulos operativos completos y despliegue en Cloud Run',
    deliverables: 'Pantallas conectadas de Catálogo, Inventario, Proveedores, Compras y Kárdex, pruebas automatizadas de SoD, Dockerfile productivo y despliegue en Google Cloud Run + Cloud SQL.',
  },
];

export interface QaBugEntry {
  id: string;
  severity: 'Alta' | 'Media' | 'Baja';
  location: string;
  title: string;
  cause: string;
  fix: string;
  status: 'Corregido y verificado';
}

export const QA_BUG_LOG: QaBugEntry[] = [
  {
    id: 'BUG-01',
    severity: 'Alta',
    location: 'src/data/erpBlueprint.ts',
    title: 'Inconsistencia RBAC en permiso de compras para ROL-COM',
    cause: 'La ficha de ROL-COM indicaba capacidad de aprobar órdenes <= $50,000 MXN, pero INITIAL_MATRIX.compras.purchases tenía valor "editar" en lugar de "aprobar".',
    fix: 'Se actualizó INITIAL_MATRIX.compras.purchases a "aprobar" y se agregó la aserción TST-17 para blindar la coherencia matriz vs. regla RN-03.',
    status: 'Corregido y verificado',
  },
  {
    id: 'BUG-02',
    severity: 'Alta',
    location: 'src/data/erpBlueprint.ts · domainRulesEngine.ts',
    title: 'Brecha de frontera en umbrales de autorización RN-03 ($50,000.00 a $50,000.99)',
    cause: 'La regla decía "< $50,000" y luego "$50,001 a $250,000", dejando montos exactos ($50,000.00 o $50,000.50) sin aprobador definido.',
    fix: 'Se ajustaron los límites continuos: <= $50,000.00 MXN, $50,000.01–$250,000.00 MXN y > $250,000.00 MXN; verificado con TST-10.',
    status: 'Corregido y verificado',
  },
  {
    id: 'BUG-03',
    severity: 'Alta',
    location: 'src/App.tsx · domainRulesEngine.ts',
    title: 'Riesgo de crash al leer localStorage con roles vacíos o matrix inválida',
    cause: 'loadStored() solo validaba Array.isArray(roles) y truthiness de matrix, permitiendo roles: [] o matrix: [] que rompían selectedRole.id.',
    fix: 'Se creó el validador estricto isValidStoredBlueprint() exigiendo roles.length > 0, objetos válidos y matrix no-arreglo (TST-18).',
    status: 'Corregido y verificado',
  },
  {
    id: 'BUG-04',
    severity: 'Media',
    location: 'src/components/RoleModal.tsx',
    title: 'Ausencia de validación de código de rol duplicado (CU-01 FA-01)',
    cause: 'El formulario permitía guardar códigos repetidos como ROL-ADM sin advertencia ni rechazo, violando unicidad lógica del modelo.',
    fix: 'Se pasó existingCodes a RoleModal y se agregó validación inline case-insensitive con alerta accesible (role="alert").',
    status: 'Corregido y verificado',
  },
  {
    id: 'BUG-05',
    severity: 'Media',
    location: 'src/components/RoleModal.tsx',
    title: 'Cast inseguro de categoría inválida "Operación" en estado inicial',
    cause: 'El estado inicial usaba "Operación" as RoleCategory, valor inexistente en el tipo RoleCategory, recurriendo a un fallback silencioso.',
    fix: 'Se inicializó directamente con "Logística" eliminando el type assertion inseguro.',
    status: 'Corregido y verificado',
  },
  {
    id: 'BUG-06',
    severity: 'Media',
    location: 'src/App.tsx · domainRulesEngine.ts',
    title: 'Posible colisión de IDs secuenciales al crear requisitos (RF / RNF)',
    cause: 'handleCreateRequirement() calculaba el siguiente ID con filter(...).length + 1, lo que duplicaría IDs si hay saltos numéricos o eliminaciones.',
    fix: 'Se implementó computeNextRequirementId() obteniendo el máximo sufijo numérico existente + 1 (TST-19).',
    status: 'Corregido y verificado',
  },
  {
    id: 'BUG-07',
    severity: 'Baja',
    location: 'src/App.tsx',
    title: 'Copia superficial al restaurar matriz RBAC recomendada',
    cause: 'handleResetMatrix() clonaba INITIAL_MATRIX solo en el primer nivel ({ ...INITIAL_MATRIX }).',
    fix: 'Se reemplazó por clonación explícita por fila para evitar referencias compartidas entre estados.',
    status: 'Corregido y verificado',
  },
  {
    id: 'BUG-08',
    severity: 'Baja',
    location: 'src/App.tsx',
    title: 'Conflicto de clases Tailwind mt-auto y mt-4 en tarjetas de reglas',
    cause: 'El pie "Excepción" en las tarjetas de negocio declaraba mt-auto y mt-4 simultáneamente, impidiendo alineación uniforme en alturas dispares.',
    fix: 'Se eliminó mt-4 redundante dejando únicamente mt-auto para alinear el borde inferior de todas las tarjetas.',
    status: 'Corregido y verificado',
  },
  {
    id: 'BUG-09',
    severity: 'Baja',
    location: 'src/lib/umlCanvasRenderer.ts · documentationData.ts',
    title: 'Etiquetas desactualizadas (8 diagramas / encabezado UML en ERD / cardinalidad puente)',
    cause: 'El encabezado de UML-09 imprimía "DIAGRAMA UML", la tabla de tecnologías/UML-08 mencionaban "8 diagramas" y la tabla puente supplier_catalog mostraba N:M directo en cada FK.',
    fix: 'Se corrigió el encabezado a "DIAGRAMA ENTIDAD-RELACIÓN (MYSQL 8.0 INNODB)", se actualizó el conteo a 9 diagramas y se etiquetaron las FKs de supplier_catalog como 1:N.',
    status: 'Corregido y verificado',
  },
];

