import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import {
  BUSINESS_RULES,
  ERP_MODULES,
  PERMISSION_LABELS,
  type PermissionLevel,
  type RequirementItem,
  type RoleDefinition,
} from '../data/erpBlueprint.ts';
import {
  ARCHITECTURE_DECISION,
  DATABASE_DECISION,
  DATA_DICTIONARY_SUMMARY,
  IMPLEMENTATION_PHASES,
  PATTERN_COMPARISON,
  QA_BUG_LOG,
  TECH_STACK,
  USE_CASES,
} from '../data/documentationData.ts';
import { getSeederSummary } from '../data/seedData.ts';
import { runQaVerificationSuite } from './qaTestRunner.ts';
import { renderAllUmlDiagrams } from './umlCanvasRenderer.ts';

const NAVY = '0F172A';
const BLUE = '1D4ED8';
const SLATE = '475569';
const MUTED = '64748B';
const BORDER_HEX = 'CBD5E1';
const HEADER_BG = '0F172A';
const SUB_BG = 'F1F5F9';

const thinBorder = {
  top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
  left: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
  right: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
};

function h1(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 320, after: 140 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 12, color: BLUE, space: 6 },
    },
    children: [
      new TextRun({ text, bold: true, size: 30, color: NAVY, font: 'Calibri' }),
    ],
  });
}

function h2(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 220, after: 90 },
    children: [
      new TextRun({ text, bold: true, size: 24, color: BLUE, font: 'Calibri' }),
    ],
  });
}

function p(text: string, opts?: { boldPrefix?: string; color?: string; size?: number; spaceAfter?: number }): Paragraph {
  const children: TextRun[] = [];
  if (opts?.boldPrefix) {
    children.push(
      new TextRun({ text: opts.boldPrefix, bold: true, size: opts?.size ?? 20, color: NAVY, font: 'Calibri' }),
    );
  }
  children.push(
    new TextRun({ text, size: opts?.size ?? 20, color: opts?.color ?? '1E293B', font: 'Calibri' }),
  );
  return new Paragraph({
    spacing: { after: opts?.spaceAfter ?? 90, line: 276 },
    children,
  });
}

function bullet(text: string, boldPrefix?: string): Paragraph {
  const children: TextRun[] = [];
  if (boldPrefix) {
    children.push(new TextRun({ text: boldPrefix, bold: true, size: 19, color: NAVY, font: 'Calibri' }));
  }
  children.push(new TextRun({ text, size: 19, color: '1E293B', font: 'Calibri' }));
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { after: 50, line: 260 },
    children,
  });
}

function cell(
  text: string,
  opts?: { bold?: boolean; color?: string; fill?: string; size?: number; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; widthPct?: number },
): TableCell {
  return new TableCell({
    width: opts?.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
    borders: thinBorder,
    shading: opts?.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: opts.fill } : undefined,
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    children: [
      new Paragraph({
        alignment: opts?.align ?? AlignmentType.LEFT,
        spacing: { after: 0 },
        children: [
          new TextRun({
            text,
            bold: opts?.bold ?? false,
            size: opts?.size ?? 18,
            color: opts?.color ?? '1E293B',
            font: 'Calibri',
          }),
        ],
      }),
    ],
  });
}

function permFill(level: PermissionLevel): { fill: string; color: string } {
  switch (level) {
    case 'total':
      return { fill: '0F172A', color: 'FFFFFF' };
    case 'aprobar':
      return { fill: '1D4ED8', color: 'FFFFFF' };
    case 'editar':
      return { fill: 'DBEAFE', color: '1E3A8A' };
    case 'lectura':
      return { fill: 'F1F5F9', color: '334155' };
    default:
      return { fill: 'FFFFFF', color: '94A3B8' };
  }
}

export interface WordExportInput {
  roles: RoleDefinition[];
  matrix: Record<string, Record<string, PermissionLevel>>;
  requirements: RequirementItem[];
}

export async function generateTorqueErpWordDoc(input: WordExportInput): Promise<Blob> {
  const { roles, matrix, requirements } = input;
  const todayStr = new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const umlImages = renderAllUmlDiagrams();

  const coverChildren: Array<Paragraph | Table> = [
    new Paragraph({
      spacing: { before: 1200, after: 200 },
      border: { top: { style: BorderStyle.SINGLE, size: 24, color: BLUE, space: 18 } },
      children: [
        new TextRun({
          text: 'ESPECIFICACIÓN TÉCNICA Y ARQUITECTURA DE SOFTWARE',
          bold: true,
          size: 20,
          color: BLUE,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 120, after: 140 },
      children: [
        new TextRun({
          text: 'TorqueERP Autopartes',
          bold: true,
          size: 64,
          color: NAVY,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 500 },
      children: [
        new TextRun({
          text: 'Categorización de Roles (RBAC), Arquitectura (MVC vs. MVVM), Matriz de Permisos, Casos de Uso, Reglas de Negocio, Base de Datos Relacional (ERD) y Diagramas UML',
          size: 24,
          color: SLATE,
          font: 'Calibri',
        }),
      ],
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({ children: [cell('Proyecto', { bold: true, fill: SUB_BG, widthPct: 30 }), cell('TorqueERP — Sistema ERP para Distribución de Autopartes', { widthPct: 70 })] }),
        new TableRow({ children: [cell('Versión del documento', { bold: true, fill: SUB_BG }), cell('1.2 — Especificación RBAC, Arquitectura, ERD y Verificación QA')] }),
        new TableRow({ children: [cell('Fecha de emisión', { bold: true, fill: SUB_BG }), cell(todayStr)] }),
        new TableRow({ children: [cell('Estado actual', { bold: true, fill: SUB_BG }), cell('Fase 1 verificada en local con seeders y pruebas automatizadas')] }),
        new TableRow({ children: [cell('Alcance documentado', { bold: true, fill: SUB_BG }), cell(`${roles.length} roles · ${ERP_MODULES.length} módulos · ${USE_CASES.length} casos de uso · ${requirements.length} requisitos · ${BUSINESS_RULES.length} reglas · ${umlImages.length} diagramas · ${QA_BUG_LOG.length} bugs corregidos`)] }),
        new TableRow({ children: [cell('Arquitectura objetivo', { bold: true, fill: SUB_BG }), cell('React 19 + Node.js/Express + WebSockets + MySQL 8.0 (InnoDB) + Google Cloud Run')] }),
      ],
    }),
    new Paragraph({
      spacing: { before: 1400 },
      children: [
        new TextRun({
          text: 'Documento técnico generado directamente desde la especificación interactiva de TorqueERP.',
          size: 18,
          italics: true,
          color: MUTED,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({ children: [new PageBreak()] }),
  ];

  // Table of Contents summary
  const tocChildren: Array<Paragraph | Table> = [
    h1('Contenido del documento'),
    bullet('Resumen ejecutivo y alcance del sistema', '1. '),
    bullet('Tecnologías utilizadas y justificación del patrón arquitectural (MVC vs. MVVM vs. Capas)', '2. '),
    bullet('Categorización de roles de acceso (RBAC) y políticas de seguridad', '3. '),
    bullet('Matriz completa de permisos (Módulo × Rol)', '4. '),
    bullet('Especificación detallada de casos de uso (CU-01 a CU-10)', '5. '),
    bullet('Requisitos funcionales, de seguridad, no funcionales e infraestructura', '6. '),
    bullet('Reglas de negocio e invariantes operativas (RN-01 a RN-12)', '7. '),
    bullet('Diagramas UML de arquitectura y comportamiento (UML-01 a UML-08)', '8. '),
    bullet('Base de datos relacional (MySQL vs. NoSQL), diagrama ERD (UML-09) y plan de fases', '9. '),
    bullet('Pruebas y verificación con datos de prueba (seeders) y registro de errores corregidos', '10. '),
  ];

  // Section 1: Executive Summary
  const sec1: Array<Paragraph | Table> = [
    h1('1. Resumen ejecutivo y alcance'),
    p('TorqueERP es una plataforma empresarial orientada a empresas dedicadas a la distribución y venta de autopartes, diseñada bajo un enfoque estricto de arquitectura primero: antes de habilitar la base de datos productiva o exponer operaciones comerciales, se formalizan los roles de acceso (RBAC), la segregación de funciones (SoD), los casos de uso y las reglas de negocio críticas.'),
    p('Esta primera entrega incluye una landing page ejecutiva e interactiva donde el equipo puede revisar y ajustar los roles de las personas con acceso, editar la matriz de permisos por módulo, validar el enmascaramiento de información sensible mediante un simulador por rol, gestionar requisitos y exportar toda la especificación técnica.'),
    h2('1.1 Objetivos estratégicos'),
    bullet('Eliminar sobreventas y diferencias de almacén mediante control transaccional de stock físico, reservado y disponible.'),
    bullet('Proteger información comercial confidencial (costos pactados, márgenes y RFC de proveedores) restringiendo su envío en API según rol.'),
    bullet('Establecer trazabilidad completa mediante un kárdex inmutable donde todo ajuste exige motivo, referencia y usuario autenticado.'),
    bullet('Preparar una base stateless lista para contenerización y despliegue horizontal en Google Cloud Run con Cloud SQL for MySQL 8.0.'),
    h2('1.2 Alcance fuera de esta fase'),
    p('De forma intencional, en esta fase no se ha aprovisionado ninguna instancia en Google Cloud ni base de datos remota. Todos los ajustes de roles, permisos y requisitos realizados en la interfaz se conservan localmente en el navegador (localStorage) para su validación antes de pasar a la Fase 2.'),
  ];

  // Section 2: Tech Stack
  const sec2: Array<Paragraph | Table> = [
    h1('2. Tecnologías utilizadas y arquitectura objetivo'),
    p('La siguiente tabla separa claramente las tecnologías ya implementadas en la aplicación actual frente a la infraestructura objetivo definida para la operación productiva en la nube.'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('Capa', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 22 }),
            cell('Tecnología', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 18 }),
            cell('Versión', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 11 }),
            cell('Estado', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 17 }),
            cell('Propósito dentro del ERP', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 32 }),
          ],
        }),
        ...TECH_STACK.map(
          (t) =>
            new TableRow({
              children: [
                cell(t.layer, { bold: true, size: 17 }),
                cell(t.technology, { size: 17, color: BLUE, bold: true }),
                cell(t.version, { size: 17, align: AlignmentType.CENTER }),
                cell(t.status, {
                  size: 16,
                  bold: true,
                  color: t.status === 'Implementado' ? '15803D' : 'B45309',
                  fill: t.status === 'Implementado' ? 'F0FDF4' : 'FFFBEB',
                }),
                cell(t.purpose, { size: 17 }),
              ],
            }),
        ),
      ],
    }),
    h2('2.1 Argumentación del patrón arquitectural: ¿MVC? ¿MVVM?'),
    p(ARCHITECTURE_DECISION.frontendPattern, { boldPrefix: 'Patrón en Frontend (actual): ' }),
    p(ARCHITECTURE_DECISION.backendPattern, { boldPrefix: 'Patrón en Backend (objetivo Cloud Run): ' }),
    p(ARCHITECTURE_DECISION.whyNotClassicMvc, { boldPrefix: '¿Por qué NO MVC clásico de servidor? ' }),
    p(ARCHITECTURE_DECISION.whyMvvmHybrid, { boldPrefix: '¿Cómo se aplica MVVM ligero en React? ' }),
    p(ARCHITECTURE_DECISION.whyLayeredBackend, { boldPrefix: '¿Por qué Arquitectura en Capas en Node.js? ' }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('Criterio de evaluación', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 22 }),
            cell('MVC Clásico', { bold: true, color: 'FFFFFF', fill: '475569', widthPct: 24 }),
            cell('MVVM Tradicional', { bold: true, color: 'FFFFFF', fill: '475569', widthPct: 24 }),
            cell('Arquitectura Elegida', { bold: true, color: 'FFFFFF', fill: BLUE, widthPct: 30 }),
          ],
        }),
        ...PATTERN_COMPARISON.map(
          (row) =>
            new TableRow({
              children: [
                cell(row.criterion, { bold: true, size: 16 }),
                cell(row.mvc, { size: 15 }),
                cell(row.mvvm, { size: 15 }),
                cell(row.chosen, { size: 15, fill: 'EFF6FF', color: '1E3A8A' }),
              ],
            }),
        ),
      ],
    }),
  ];

  // Section 3: Roles (RBAC)
  const sec3: Array<Paragraph | Table> = [
    new Paragraph({ children: [new PageBreak()] }),
    h1('3. Categorización de roles de acceso (RBAC)'),
    p('Se definieron perfiles operativos con responsabilidades delimitadas, alcance de sucursales, política de visibilidad de costos, requisitos MFA y restricciones de segregación de funciones (SoD) para reducir riesgo de fraude o errores operativos.'),
  ];
  for (const role of roles) {
    sec3.push(h2(`${role.code} — ${role.name} (${role.category})`));
    sec3.push(p(role.summary));
    sec3.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              cell('Alcance de almacén', { bold: true, fill: SUB_BG, widthPct: 26 }),
              cell(role.warehouseScope, { widthPct: 24 }),
              cell('Visibilidad de costos', { bold: true, fill: SUB_BG, widthPct: 26 }),
              cell(role.costVisibility, { widthPct: 24 }),
            ],
          }),
          new TableRow({
            children: [
              cell('Autenticación MFA', { bold: true, fill: SUB_BG }),
              cell(role.mfaRequired ? 'Obligatorio' : 'Opcional / según política'),
              cell('Política de sesión', { bold: true, fill: SUB_BG }),
              cell(role.sessionPolicy),
            ],
          }),
          new TableRow({
            children: [
              cell('Acciones permitidas', { bold: true, fill: 'F0FDF4', color: '166534' }),
              new TableCell({
                columnSpan: 3,
                borders: thinBorder,
                margins: { top: 70, bottom: 70, left: 100, right: 100 },
                children: role.allowedActions.map((a) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 30 }, children: [new TextRun({ text: a, size: 18, font: 'Calibri' })] })),
              }),
            ],
          }),
          new TableRow({
            children: [
              cell('Restricciones SoD', { bold: true, fill: 'FEF2F2', color: '991B1B' }),
              new TableCell({
                columnSpan: 3,
                borders: thinBorder,
                margins: { top: 70, bottom: 70, left: 100, right: 100 },
                children: role.restrictedActions.map((r) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 30 }, children: [new TextRun({ text: r, size: 18, font: 'Calibri' })] })),
              }),
            ],
          }),
        ],
      }),
    );
  }

  // Section 4: Permission Matrix
  const sec4: Array<Paragraph | Table> = [
    new Paragraph({ children: [new PageBreak()] }),
    h1('4. Matriz de permisos (Módulo × Rol)'),
    p('La matriz refleja la configuración vigente en la aplicación. Niveles: Sin acceso (bloqueo total HTTP 403), Lectura (consulta según alcance), Editar (creación y actualización operativa), Aprobar (autorización de flujos y excepciones) y Total (control completo sin violar inmutabilidad de auditoría).'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('Módulo del ERP', { bold: true, color: 'FFFFFF', fill: HEADER_BG }),
            ...roles.map((r) => cell(r.code, { bold: true, color: 'FFFFFF', fill: HEADER_BG, align: AlignmentType.CENTER, size: 16 })),
          ],
        }),
        ...ERP_MODULES.map(
          (mod) =>
            new TableRow({
              children: [
                cell(mod.name, { bold: true, size: 16 }),
                ...roles.map((r) => {
                  const lvl = matrix[r.id]?.[mod.id] || 'ninguno';
                  const st = permFill(lvl);
                  return cell(PERMISSION_LABELS[lvl], {
                    size: 15,
                    bold: lvl === 'total' || lvl === 'aprobar',
                    color: st.color,
                    fill: st.fill,
                    align: AlignmentType.CENTER,
                  });
                }),
              ],
            }),
        ),
      ],
    }),
    p('Nota de seguridad: Las columnas sensibles como cost_price, margin y datos fiscales del proveedor se excluyen a nivel de serializador en el backend para todo rol cuya política sea "Solo precio de lista".', { size: 18, color: SLATE, spaceAfter: 120 }),
  ];

  // Section 5: Use Cases
  const sec5: Array<Paragraph | Table> = [
    new Paragraph({ children: [new PageBreak()] }),
    h1('5. Especificación detallada de casos de uso'),
    p('A continuación se documentan los 10 casos de uso centrales del ERP con sus actores, precondiciones, flujo principal, flujos alternativos, postcondiciones y trazabilidad hacia reglas de negocio y requisitos.'),
  ];
  for (const uc of USE_CASES) {
    sec5.push(h2(`${uc.id} — ${uc.name}`));
    sec5.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              cell('Módulo', { bold: true, fill: SUB_BG, widthPct: 24 }),
              cell(uc.module, { widthPct: 26 }),
              cell('Disparador', { bold: true, fill: SUB_BG, widthPct: 20 }),
              cell(uc.trigger, { widthPct: 30, size: 17 }),
            ],
          }),
          new TableRow({
            children: [
              cell('Actores principales', { bold: true, fill: SUB_BG }),
              cell(uc.primaryActors.join(', '), { size: 17 }),
              cell('Actores secundarios', { bold: true, fill: SUB_BG }),
              cell(uc.secondaryActors.join(', '), { size: 17 }),
            ],
          }),
          new TableRow({
            children: [
              cell('Precondiciones', { bold: true, fill: SUB_BG }),
              new TableCell({
                columnSpan: 3,
                borders: thinBorder,
                margins: { top: 60, bottom: 60, left: 100, right: 100 },
                children: uc.preconditions.map((x) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 25 }, children: [new TextRun({ text: x, size: 17, font: 'Calibri' })] })),
              }),
            ],
          }),
          new TableRow({
            children: [
              cell('Flujo principal', { bold: true, fill: SUB_BG }),
              new TableCell({
                columnSpan: 3,
                borders: thinBorder,
                margins: { top: 60, bottom: 60, left: 100, right: 100 },
                children: uc.mainFlow.map((step, i) => new Paragraph({ spacing: { after: 30 }, children: [new TextRun({ text: `${i + 1}. `, bold: true, size: 17, color: BLUE, font: 'Calibri' }), new TextRun({ text: step, size: 17, font: 'Calibri' })] })),
              }),
            ],
          }),
          new TableRow({
            children: [
              cell('Flujos alternativos', { bold: true, fill: SUB_BG }),
              new TableCell({
                columnSpan: 3,
                borders: thinBorder,
                margins: { top: 60, bottom: 60, left: 100, right: 100 },
                children: uc.alternateFlows.map((x) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 25 }, children: [new TextRun({ text: x, size: 17, font: 'Calibri' })] })),
              }),
            ],
          }),
          new TableRow({
            children: [
              cell('Postcondiciones', { bold: true, fill: SUB_BG }),
              new TableCell({
                columnSpan: 3,
                borders: thinBorder,
                margins: { top: 60, bottom: 60, left: 100, right: 100 },
                children: uc.postconditions.map((x) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 25 }, children: [new TextRun({ text: x, size: 17, font: 'Calibri' })] })),
              }),
            ],
          }),
          new TableRow({
            children: [
              cell('Reglas vinculadas', { bold: true, fill: SUB_BG }),
              cell(uc.relatedRules.join(', '), { bold: true, color: 'B91C1C', size: 17 }),
              cell('Requisitos vinculados', { bold: true, fill: SUB_BG }),
              cell(uc.relatedRequirements.join(', '), { bold: true, color: BLUE, size: 17 }),
            ],
          }),
        ],
      }),
    );
  }

  // Section 6: Requirements
  const sec6: Array<Paragraph | Table> = [
    new Paragraph({ children: [new PageBreak()] }),
    h1('6. Requisitos del sistema'),
    p('Especificación verificable de requisitos funcionales (RF), no funcionales (RNF), seguridad RBAC e infraestructura Cloud Run / MySQL 8.0.'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('ID', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 10 }),
            cell('Tipo / Módulo', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 17 }),
            cell('Requisito y descripción', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 33 }),
            cell('Criterio de aceptación', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 26 }),
            cell('Prior. / Estado', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 14 }),
          ],
        }),
        ...requirements.map(
          (r) =>
            new TableRow({
              children: [
                cell(r.id, { bold: true, size: 16, color: BLUE }),
                cell(`${r.kind}\n${r.module}`, { size: 16 }),
                cell(`${r.title}\n${r.description}`, { size: 16 }),
                cell(r.acceptanceCriteria, { size: 16 }),
                cell(`${r.priority}\n${r.status}`, { size: 15, bold: true }),
              ],
            }),
        ),
      ],
    }),
  ];

  // Section 7: Business Rules
  const sec7: Array<Paragraph | Table> = [
    new Paragraph({ children: [new PageBreak()] }),
    h1('7. Reglas de negocio e invariantes operativas'),
    p('Cada regla de negocio indica su capa de aplicación obligatoria (Motor MySQL, Backend API o Flujo operativo), severidad y política formal de excepciones.'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('Código', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 10 }),
            cell('Categoría / Capa', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 18 }),
            cell('Regla de negocio', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 42 }),
            cell('Política de excepción', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 20 }),
            cell('Severidad', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 10 }),
          ],
        }),
        ...BUSINESS_RULES.map(
          (rn) =>
            new TableRow({
              children: [
                cell(rn.code, { bold: true, size: 16, color: NAVY }),
                cell(`${rn.category}\n${rn.enforcement}`, { size: 16 }),
                cell(`${rn.title}: ${rn.rule}`, { size: 16 }),
                cell(rn.exceptionPolicy, { size: 15 }),
                cell(rn.severity, {
                  size: 15,
                  bold: true,
                  align: AlignmentType.CENTER,
                  color: rn.severity === 'Crítica' ? 'B91C1C' : '334155',
                  fill: rn.severity === 'Crítica' ? 'FEF2F2' : 'F8FAFC',
                }),
              ],
            }),
        ),
      ],
    }),
  ];

  // Section 8: Embedded UML Diagrams (UML-01..UML-08)
  const umlOnlyImages = umlImages.filter((i) => i.meta.id !== 'erd_database');
  const erdImage = umlImages.find((i) => i.meta.id === 'erd_database');

  const sec8: Array<Paragraph | Table> = [
    new Paragraph({ children: [new PageBreak()] }),
    h1('8. Diagramas UML de arquitectura y comportamiento'),
    p('Los siguientes 8 diagramas UML fueron generados en alta resolución e integrados directamente al documento para ilustrar estructura, interacciones, estados, flujo de actividades, despliegue en Cloud Run y componentes del frontend.'),
  ];

  for (const img of umlOnlyImages) {
    const targetW = 635; // Fits cleanly within Letter content width (~6.6 in)
    const targetH = Math.round((img.height / img.width) * targetW);
    sec8.push(h2(`${img.meta.code} — ${img.meta.title}`));
    sec8.push(p(img.meta.summary, { color: SLATE, size: 18, spaceAfter: 80 }));
    sec8.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 40, after: 140 },
        children: [
          new ImageRun({
            type: 'png',
            data: img.bytes,
            transformation: {
              width: targetW,
              height: targetH,
            },
          }),
        ],
      }),
    );
  }

  // Section 9: Relational vs NoSQL Justification, ERD Diagram, Data Dictionary & Roadmap
  const sec9: Array<Paragraph | Table> = [
    new Paragraph({ children: [new PageBreak()] }),
    h1('9. Base de datos relacional (MySQL 8.0), diagrama ERD y plan de fases'),
    h2('9.1 Tipo de base de datos: ¿Relacional o NoSQL? y justificación'),
    p(DATABASE_DECISION.type, { boldPrefix: 'Decisión arquitectónica: ' }),
    p(DATABASE_DECISION.summary),
    ...DATABASE_DECISION.reasons.map((r) => bullet(r.detail, `${r.title}: `)),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('Aspecto técnico', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 24 }),
            cell('Relacional — MySQL 8.0 InnoDB (Elegida)', { bold: true, color: 'FFFFFF', fill: '15803D', widthPct: 40 }),
            cell('NoSQL Documental (Descartada para el núcleo)', { bold: true, color: 'FFFFFF', fill: '475569', widthPct: 36 }),
          ],
        }),
        ...DATABASE_DECISION.comparison.map(
          (row) =>
            new TableRow({
              children: [
                cell(row.aspect, { bold: true, size: 16 }),
                cell(row.sql, { size: 15, fill: 'F0FDF4', color: '14532D' }),
                cell(row.nosql, { size: 15 }),
              ],
            }),
        ),
      ],
    }),
    ...(erdImage
      ? [
          h2(`9.2 ${erdImage.meta.code} — ${erdImage.meta.title}`),
          p(erdImage.meta.summary, { color: SLATE, size: 18, spaceAfter: 80 }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 40, after: 140 },
            children: [
              new ImageRun({
                type: 'png',
                data: erdImage.bytes,
                transformation: {
                  width: 645,
                  height: Math.round((erdImage.height / erdImage.width) * 645),
                },
              }),
            ],
          }),
        ]
      : []),
    h2('9.3 Diccionario de datos preliminar (15 tablas en 3NF)'),
    p('Resumen de las 15 tablas relacionales diseñadas en Tercera Forma Normal (3NF) con motor InnoDB y codificación utf8mb4_unicode_ci.'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('Tabla', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 22 }),
            cell('Dominio', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 14 }),
            cell('PK', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 7 }),
            cell('Columnas clave', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 35 }),
            cell('Restricciones', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 22 }),
          ],
        }),
        ...DATA_DICTIONARY_SUMMARY.map(
          (tb) =>
            new TableRow({
              children: [
                cell(tb.table, { bold: true, size: 16, color: BLUE }),
                cell(tb.domain, { size: 16 }),
                cell(tb.pk, { size: 16, align: AlignmentType.CENTER }),
                cell(tb.keyColumns, { size: 15 }),
                cell(tb.constraints, { size: 15 }),
              ],
            }),
        ),
      ],
    }),
    h2('9.4 Plan de implementación por fases'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('Fase', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 18 }),
            cell('Enfoque principal', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 30 }),
            cell('Entregables verificables', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 52 }),
          ],
        }),
        ...IMPLEMENTATION_PHASES.map(
          (ph) =>
            new TableRow({
              children: [
                cell(ph.phase, { bold: true, size: 17, color: NAVY }),
                cell(ph.title, { bold: true, size: 17 }),
                cell(ph.deliverables, { size: 17 }),
              ],
            }),
        ),
      ],
    }),
  ];

  // Section 10: QA Verification, Seeders & Bug Registry
  const qaReport = runQaVerificationSuite();
  const seederSummary = getSeederSummary();
  const totalSeedRows = seederSummary.reduce((acc, s) => acc + s.count, 0);

  const sec10: Array<Paragraph | Table> = [
    new Paragraph({ children: [new PageBreak()] }),
    h1('10. Pruebas, verificación con seeders y registro de errores corregidos'),
    p(
      `Se ejecutó una suite automatizada de ${qaReport.total} pruebas unitarias e integrales sobre datos creados localmente (seeders) que cubren las ${seederSummary.length} tablas del modelo relacional (${totalSeedRows} registros). Resultado actual: ${qaReport.passed}/${qaReport.total} pruebas aprobadas y ${qaReport.failed} fallidas.`,
    ),
    h2('10.1 Inventario de datos de prueba (seeders locales)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('Tabla', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 26 }),
            cell('Dominio', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 16 }),
            cell('Registros', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 12, align: AlignmentType.CENTER }),
            cell('Escenarios de prueba cubiertos', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 46 }),
          ],
        }),
        ...seederSummary.map(
          (s) =>
            new TableRow({
              children: [
                cell(s.table, { bold: true, size: 16, color: BLUE }),
                cell(s.domain, { size: 16 }),
                cell(String(s.count), { size: 16, align: AlignmentType.CENTER, bold: true }),
                cell(s.notes, { size: 15 }),
              ],
            }),
        ),
      ],
    }),
    h2('10.2 Resultados de la suite de pruebas ejecutada'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('ID', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 10 }),
            cell('Suite', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 18 }),
            cell('Prueba verificada', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 30 }),
            cell('Evidencia', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 32 }),
            cell('Estado', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 10, align: AlignmentType.CENTER }),
          ],
        }),
        ...qaReport.results.map(
          (tc) =>
            new TableRow({
              children: [
                cell(tc.id, { bold: true, size: 15, color: BLUE }),
                cell(tc.suite, { size: 15 }),
                cell(tc.name, { size: 15, bold: true }),
                cell(tc.detail, { size: 14 }),
                cell(tc.passed ? 'PASS' : 'FAIL', {
                  size: 14,
                  bold: true,
                  align: AlignmentType.CENTER,
                  color: tc.passed ? '15803D' : 'B91C1C',
                  fill: tc.passed ? 'F0FDF4' : 'FEF2F2',
                }),
              ],
            }),
        ),
      ],
    }),
    h2('10.3 Registro de errores detectados y corregidos (Bug Log)'),
    p('Durante la auditoría técnica y ejecución de pruebas se detectaron y corrigieron los siguientes defectos, todos verificados mediante aserciones automatizadas y verificación de tipos TypeScript.'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('Bug', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 9 }),
            cell('Sev.', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 9, align: AlignmentType.CENTER }),
            cell('Hallazgo y causa raíz', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 37 }),
            cell('Solución aplicada', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 31 }),
            cell('Estado', { bold: true, color: 'FFFFFF', fill: HEADER_BG, widthPct: 14, align: AlignmentType.CENTER }),
          ],
        }),
        ...QA_BUG_LOG.map(
          (b) =>
            new TableRow({
              children: [
                cell(b.id, { bold: true, size: 15, color: NAVY }),
                cell(b.severity, {
                  size: 14,
                  bold: true,
                  align: AlignmentType.CENTER,
                  color: b.severity === 'Alta' ? 'B91C1C' : b.severity === 'Media' ? 'B45309' : '334155',
                }),
                cell(`${b.title} (${b.location}). ${b.cause}`, { size: 14 }),
                cell(b.fix, { size: 14 }),
                cell(b.status, { size: 14, bold: true, color: '15803D', fill: 'F0FDF4', align: AlignmentType.CENTER }),
              ],
            }),
        ),
      ],
    }),
  ];

  const doc = new Document({
    creator: 'TorqueERP',
    title: 'TorqueERP — Documentación Técnica, Arquitectura, ERD, Pruebas y Diagramas UML',
    description: 'Especificación completa RBAC, argumentación arquitectural (MVC vs. MVVM), modelo relacional MySQL (ERD), resultados QA con seeders, bug log y diagramas UML para ERP de autopartes.',
    sections: [
      {
        properties: {
          page: {
            margin: { top: 820, bottom: 820, left: 780, right: 780 },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { after: 80 },
                border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX, space: 4 } },
                children: [
                  new TextRun({ text: 'TorqueERP Autopartes  ·  Arquitectura, ERD, UML y Verificación QA', size: 16, color: MUTED, font: 'Calibri' }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                border: { top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX, space: 4 } },
                children: [
                  new TextRun({ text: 'Página ', size: 16, color: MUTED, font: 'Calibri' }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 16, color: MUTED, font: 'Calibri' }),
                  new TextRun({ text: ' de ', size: 16, color: MUTED, font: 'Calibri' }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: MUTED, font: 'Calibri' }),
                ],
              }),
            ],
          }),
        },
        children: [
          ...coverChildren,
          ...tocChildren,
          ...sec1,
          ...sec2,
          ...sec3,
          ...sec4,
          ...sec5,
          ...sec6,
          ...sec7,
          ...sec8,
          ...sec9,
          ...sec10,
        ],
      },
    ],
  });

  return Packer.toBlob(doc);
}
