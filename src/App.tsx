import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Download,
  Plus,
  Shield,
  Warehouse,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  BUSINESS_RULES,
  ERP_MODULES,
  INITIAL_MATRIX,
  INITIAL_REQUIREMENTS,
  INITIAL_ROLES,
  PERMISSION_ORDER,
  buildSpecificationMarkdown,
  type BusinessRule,
  type PermissionLevel,
  type RequirementItem,
  type RequirementKind,
  type RequirementPriority,
  type RequirementStatus,
  type RoleDefinition,
} from './data/erpBlueprint.ts';
import { PermissionsMatrix } from './components/PermissionsMatrix.tsx';
import { RoleModal } from './components/RoleModal.tsx';
import { RoleWorkspacePreview } from './components/RoleWorkspacePreview.tsx';
import { DocumentationSection } from './components/DocumentationSection.tsx';
import { computeNextRequirementId, isValidStoredBlueprint } from './lib/domainRulesEngine.ts';

const HERO_IMAGE = '/src/assets/images/hero_autoparts_warehouse_1798761728019.jpg';
const STORAGE_KEY = 'torqueerp_blueprint_v1';

interface StoredBlueprint {
  roles: RoleDefinition[];
  matrix: Record<string, Record<string, PermissionLevel>>;
  requirements: RequirementItem[];
}

function loadStored(): StoredBlueprint {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidStoredBlueprint(parsed)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  return {
    roles: INITIAL_ROLES,
    matrix: INITIAL_MATRIX,
    requirements: INITIAL_REQUIREMENTS,
  };
}

function downloadFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const KIND_LABELS: Record<RequirementKind, string> = {
  funcional: 'Funcional',
  no_funcional: 'No funcional',
  seguridad: 'Seguridad RBAC',
  infraestructura: 'Cloud / MySQL',
};

const STATUS_ORDER: RequirementStatus[] = ['Aprobado', 'En revisión', 'Pendiente'];

export default function App() {
  const initial = useMemo(() => loadStored(), []);
  const [roles, setRoles] = useState<RoleDefinition[]>(initial.roles);
  const [matrix, setMatrix] = useState<Record<string, Record<string, PermissionLevel>>>(initial.matrix);
  const [requirements, setRequirements] = useState<RequirementItem[]>(initial.requirements);

  const [mode, setMode] = useState<'landing' | 'workspace'>('landing');
  const [selectedRoleId, setSelectedRoleId] = useState<string>(initial.roles[0]?.id || 'admin');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [reqModalOpen, setReqModalOpen] = useState(false);

  const [reqFilter, setReqFilter] = useState<'todos' | RequirementKind>('todos');
  const [ruleFilter, setRuleFilter] = useState<'todas' | BusinessRule['category']>('todas');
  const [notice, setNotice] = useState<string | null>(null);

  // Add requirement form
  const [reqKind, setReqKind] = useState<RequirementKind>('funcional');
  const [reqPriority, setReqPriority] = useState<RequirementPriority>('Alta');
  const [reqModule, setReqModule] = useState<string>(ERP_MODULES[0].shortName);
  const [reqTitle, setReqTitle] = useState('');
  const [reqDesc, setReqDesc] = useState('');
  const [reqCriteria, setReqCriteria] = useState('');

  useEffect(() => {
    try {
      const payload: StoredBlueprint = { roles, matrix, requirements };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [roles, matrix, requirements]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) || roles[0],
    [roles, selectedRoleId],
  );

  const filteredRequirements = useMemo(
    () =>
      requirements.filter((r) => (reqFilter === 'todos' ? true : r.kind === reqFilter)),
    [requirements, reqFilter],
  );

  const filteredRules = useMemo(
    () =>
      BUSINESS_RULES.filter((r) => (ruleFilter === 'todas' ? true : r.category === ruleFilter)),
    [ruleFilter],
  );

  const handleCyclePermission = (roleId: string, moduleId: string) => {
    setMatrix((prev) => {
      const current = prev[roleId]?.[moduleId] || 'ninguno';
      const next = PERMISSION_ORDER[(PERMISSION_ORDER.indexOf(current) + 1) % PERMISSION_ORDER.length];
      return {
        ...prev,
        [roleId]: {
          ...(prev[roleId] || {}),
          [moduleId]: next,
        },
      };
    });
  };

  const handleResetMatrix = () => {
    setMatrix(() => {
      const next: Record<string, Record<string, PermissionLevel>> = {};
      for (const [roleKey, perms] of Object.entries(INITIAL_MATRIX)) {
        next[roleKey] = { ...perms };
      }
      for (const r of roles) {
        if (!next[r.id]) {
          next[r.id] = Object.fromEntries(ERP_MODULES.map((m) => [m.id, 'lectura'])) as Record<string, PermissionLevel>;
        }
      }
      return next;
    });
    showNotice('Matriz de permisos restaurada a la configuración recomendada.');
  };

  const handleAddRole = (newRole: RoleDefinition) => {
    setRoles((prev) => [...prev, newRole]);
    setMatrix((prev) => ({
      ...prev,
      [newRole.id]: Object.fromEntries(
        ERP_MODULES.map((m) => [m.id, m.id === 'catalog' || m.id === 'inventory' ? 'lectura' : 'ninguno']),
      ) as Record<string, PermissionLevel>,
    }));
    setSelectedRoleId(newRole.id);
    showNotice(`Rol ${newRole.code} agregado a la matriz de accesos.`);
  };

  const handleCycleReqStatus = (reqId: string) => {
    setRequirements((prev) =>
      prev.map((r) => {
        if (r.id !== reqId) return r;
        const nextStatus = STATUS_ORDER[(STATUS_ORDER.indexOf(r.status) + 1) % STATUS_ORDER.length];
        return { ...r, status: nextStatus };
      }),
    );
  };

  const handleCreateRequirement = (e: React.FormEvent) => {
    e.preventDefault();
    const prefix = reqKind === 'funcional' ? 'RF' : 'RNF';
    const item: RequirementItem = {
      id: computeNextRequirementId(requirements, prefix),
      kind: reqKind,
      priority: reqPriority,
      status: 'En revisión',
      module: reqModule,
      title: reqTitle.trim(),
      description: reqDesc.trim(),
      acceptanceCriteria: reqCriteria.trim(),
    };
    setRequirements((prev) => [...prev, item]);
    setReqTitle('');
    setReqDesc('');
    setReqCriteria('');
    setReqModalOpen(false);
    showNotice(`Requisito ${item.id} añadido.`);
  };

  const handleExportMarkdown = () => {
    const md = buildSpecificationMarkdown(roles, matrix, requirements, BUSINESS_RULES);
    downloadFile('TorqueERP_Especificacion_RBAC.md', md, 'text/markdown;charset=utf-8');
    showNotice('Especificación descargada en formato Markdown.');
  };

  const handleExportJson = () => {
    const json = JSON.stringify(
      { project: 'TorqueERP', roles, matrix, requirements, businessRules: BUSINESS_RULES },
      null,
      2,
    );
    downloadFile('TorqueERP_Especificacion_RBAC.json', json, 'application/json;charset=utf-8');
    showNotice('Especificación descargada en formato JSON.');
  };

  if (mode === 'workspace') {
    return (
      <RoleWorkspacePreview
        roles={roles}
        matrix={matrix}
        initialRoleId={selectedRole.id}
        onBackToLanding={() => setMode('landing')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-6 lg:px-10">
          <a
            href="#inicio"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            TorqueERP
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex" aria-label="Secciones">
            <a href="#roles" className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0">
              Roles
            </a>
            <a href="#permisos" className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0">
              Permisos
            </a>
            <a href="#requisitos" className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0">
              Requisitos
            </a>
            <a href="#reglas" className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0">
              Reglas
            </a>
            <a href="#documentacion" className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0">
              Documentación
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setMode('workspace')}
            className="rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            Entrar al espacio
          </button>
        </div>
      </header>

      <main id="inicio">
        {/* Hero section */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-[1280px] px-6 py-12 lg:px-10 lg:py-16">
            <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="text-xs font-medium text-slate-500">
                  ERP para distribución de autopartes · Fase de arquitectura
                </p>
                <h1
                  className="mt-4 font-bold tracking-tight text-slate-900"
                  style={{
                    fontSize: 'clamp(2.2rem, 3.8vw, 3.25rem)',
                    lineHeight: 1.08,
                    textWrap: 'balance',
                  }}
                >
                  Control por roles antes de mover la primera autoparte.
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
                  Antes de conectar MySQL o desplegar en Cloud Run, definimos con precisión quién tiene acceso a cada módulo, qué datos son visibles por puesto, los requisitos del sistema y las reglas de negocio que protegen el inventario.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="#roles"
                    className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
                  >
                    Categorizar roles
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setMode('workspace')}
                    className="text-sm font-medium text-slate-700 underline-offset-4 transition-colors hover:text-slate-900 hover:underline whitespace-nowrap shrink-0"
                  >
                    Probar simulador de accesos
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[260px] overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                  {heroImgFailed ? (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 p-8 text-center text-white">
                      <Warehouse className="h-10 w-10 text-slate-300" />
                      <p className="mt-3 text-sm font-medium">Centro de distribución de autopartes</p>
                    </div>
                  ) : (
                    <img
                      src={HERO_IMAGE}
                      alt="Centro de distribución moderno para almacenamiento y control de autopartes"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* 4-column foundation summary strip */}
            <div className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 lg:grid-cols-4">
              <div className="bg-slate-50 px-5 py-4">
                <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">{roles.length}</p>
                <p className="mt-0.5 text-xs text-slate-600">Roles de acceso categorizados</p>
              </div>
              <div className="bg-slate-50 px-5 py-4">
                <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">{ERP_MODULES.length}</p>
                <p className="mt-0.5 text-xs text-slate-600">Módulos gobernados por RBAC</p>
              </div>
              <div className="bg-slate-50 px-5 py-4">
                <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">{requirements.length}</p>
                <p className="mt-0.5 text-xs text-slate-600">Requisitos funcionales y técnicos</p>
              </div>
              <div className="bg-slate-50 px-5 py-4">
                <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">{BUSINESS_RULES.length}</p>
                <p className="mt-0.5 text-xs text-slate-600">Reglas de negocio obligatorias</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 01: Role Categorization */}
        <section id="roles" className="mx-auto max-w-[1280px] scroll-mt-20 px-6 py-16 lg:px-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium text-blue-700">01. Categorización de roles (RBAC)</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                Personas, alcance operativo y límites claros
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">
                Cada puesto tiene una categoría, un alcance de sucursales, una política de visibilidad de costos y restricciones de segregación de funciones (SoD).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRoleModalOpen(true)}
              className="inline-flex items-center gap-1.5 self-start rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 sm:self-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar rol
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Role selector list */}
            <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-5">
              {roles.map((role) => {
                const active = role.id === selectedRole.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setSelectedRoleId(role.id)}
                    className={`flex w-full items-start justify-between gap-3 px-5 py-4 text-left transition-colors ${
                      active ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-medium text-slate-700">{role.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{role.category}</span>
                      </div>
                      <p className={`mt-1 text-sm font-semibold ${active ? 'text-blue-800' : 'text-slate-900'}`}>
                        {role.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {role.warehouseScope} · {role.costVisibility}
                      </p>
                    </div>
                    <ArrowRight className={`mt-2 h-4 w-4 shrink-0 ${active ? 'text-blue-700' : 'text-slate-300'}`} />
                  </button>
                );
              })}
            </div>

            {/* Active role detail */}
            <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                <div>
                  <p className="text-xs text-slate-500">
                    <span className="font-mono font-medium text-slate-700">{selectedRole.code}</span>
                    {' · '}
                    Categoría {selectedRole.category}
                  </p>
                  <h3 className="mt-1 text-xl font-semibold text-slate-900">{selectedRole.name}</h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
                    {selectedRole.summary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMode('workspace')}
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Simular este rol
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 border-b border-slate-200 py-5 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500">Alcance de almacén</p>
                  <p className="mt-1 text-xs font-semibold text-slate-900">{selectedRole.warehouseScope}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Visibilidad de costos</p>
                  <p className="mt-1 text-xs font-semibold text-slate-900">{selectedRole.costVisibility}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Seguridad de sesión</p>
                  <p className="mt-1 text-xs font-semibold text-slate-900">
                    {selectedRole.mfaRequired ? 'MFA obligatorio' : 'Estándar por sucursal'}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <h4 className="text-xs font-semibold text-slate-900">Acciones permitidas</h4>
                  <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-700">
                    {selectedRole.allowedActions.map((act) => (
                      <li key={act} className="border-b border-slate-100 pb-2 last:border-b-0 last:pb-0">
                        {act}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-900">Restricciones (SoD)</h4>
                  <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-700">
                    {selectedRole.restrictedActions.map((res) => (
                      <li key={res} className="border-b border-slate-100 pb-2 last:border-b-0 last:pb-0">
                        {res}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
                Política operativa: {selectedRole.sessionPolicy}
              </p>
            </div>
          </div>
        </section>

        {/* Section 02: Interactive Permissions Matrix */}
        <section id="permisos" className="scroll-mt-20 border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10">
            <PermissionsMatrix
              roles={roles}
              matrix={matrix}
              onCyclePermission={handleCyclePermission}
              onResetMatrix={handleResetMatrix}
            />
          </div>
        </section>

        {/* Section 03: Functional & Non-Functional Requirements */}
        <section id="requisitos" className="mx-auto max-w-[1280px] scroll-mt-20 px-6 py-16 lg:px-10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-medium text-blue-700">03. Requisitos del sistema</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                Alcance funcional, seguridad e infraestructura
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">
                Haz clic en el estado de cada requisito para cambiar su avance de validación (Aprobado, En revisión o Pendiente).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center rounded-md bg-slate-200/70 p-0.5">
                {(['todos', 'funcional', 'seguridad', 'no_funcional', 'infraestructura'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setReqFilter(k)}
                    className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      reqFilter === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {k === 'todos' ? 'Todos' : KIND_LABELS[k]}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setReqModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar requisito
              </button>
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-5 py-3 font-medium whitespace-nowrap">ID</th>
                    <th className="px-4 py-3 font-medium">Requisito y descripción</th>
                    <th className="px-4 py-3 font-medium whitespace-nowrap">Tipo · Módulo</th>
                    <th className="px-4 py-3 font-medium">Criterio de aceptación</th>
                    <th className="px-4 py-3 font-medium whitespace-nowrap">Prioridad</th>
                    <th className="px-5 py-3 font-medium text-right whitespace-nowrap">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRequirements.map((req) => (
                    <tr key={req.id} className="align-top hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {req.id}
                      </td>
                      <td className="min-w-[260px] px-4 py-3.5">
                        <p className="font-semibold text-slate-900">{req.title}</p>
                        <p className="mt-1 leading-relaxed text-slate-600">{req.description}</p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                        {KIND_LABELS[req.kind]} · {req.module}
                      </td>
                      <td className="min-w-[220px] px-4 py-3.5 leading-relaxed text-slate-600">
                        {req.acceptanceCriteria}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-800 whitespace-nowrap">
                        {req.priority}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleCycleReqStatus(req.id)}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            req.status === 'Aprobado'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : req.status === 'En revisión'
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          {req.status}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Section 04: Business Rules */}
        <section id="reglas" className="scroll-mt-20 border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-xs font-medium text-blue-700">04. Reglas de negocio</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                  Invariantes operativas y controles de auditoría
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-slate-600">
                  Políticas que se aplicarán en el motor MySQL, la capa de API en Node.js y el flujo de aprobación antes de habilitar operación real.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  Exportar Markdown
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  Exportar JSON
                </button>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-1 rounded-md bg-slate-100 p-1 w-fit">
              {(['todas', 'Inventario', 'Compras', 'Precios', 'Seguridad (SoD)', 'Auditoría'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setRuleFilter(cat)}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    ruleFilter === cat ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat === 'todas' ? 'Todas' : cat}
                </button>
              ))}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredRules.map((rule) => (
                <article
                  key={rule.id}
                  className="flex flex-col rounded-lg border border-slate-200 bg-slate-50/50 p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900">
                      {rule.code} · {rule.category}
                    </span>
                    <span className={rule.severity === 'Crítica' ? 'font-medium text-red-700' : 'font-medium text-slate-700'}>
                      {rule.severity} · {rule.enforcement}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold text-slate-900">{rule.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{rule.rule}</p>
                  <p className="mt-auto border-t border-slate-200/80 pt-3 text-[11px] leading-relaxed text-slate-500">
                    Excepción: {rule.exceptionPolicy}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Section 05: Technical Documentation, Use Cases, Tech Stack & UML (.docx) */}
        <DocumentationSection
          roles={roles}
          matrix={matrix}
          requirements={requirements}
          onNotice={showNotice}
        />
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-6 py-10 sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <div>
            <p className="text-sm font-bold text-slate-900">TorqueERP</p>
            <p className="mt-1 text-xs text-slate-500">
              Documento vivo de arquitectura RBAC, requisitos y reglas de negocio · Fase local previa a MySQL y Cloud Run.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600">
            <a href="#roles" className="hover:text-slate-900">Roles</a>
            <a href="#permisos" className="hover:text-slate-900">Permisos</a>
            <a href="#requisitos" className="hover:text-slate-900">Requisitos</a>
            <a href="#reglas" className="hover:text-slate-900">Reglas</a>
            <a href="#documentacion" className="hover:text-slate-900">Documentación</a>
            <button
              type="button"
              onClick={() => setMode('workspace')}
              className="text-blue-700 hover:text-blue-800"
            >
              Simular acceso
            </button>
          </div>
        </div>
      </footer>

      {/* Role Modal */}
      <RoleModal
        open={roleModalOpen}
        existingCodes={roles.map((r) => r.code)}
        onClose={() => setRoleModalOpen(false)}
        onSave={handleAddRole}
      />

      {/* Add Requirement Modal */}
      {reqModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setReqModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Agregar requisito"
            className="w-full max-w-lg rounded-lg border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Agregar requisito</h3>
                <p className="mt-0.5 text-xs text-slate-500">Se asignará automáticamente el siguiente ID RF / RNF.</p>
              </div>
              <button
                type="button"
                onClick={() => setReqModalOpen(false)}
                aria-label="Cerrar"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateRequirement} className="space-y-4 p-6">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Tipo</label>
                  <select
                    value={reqKind}
                    onChange={(e) => setReqKind(e.target.value as RequirementKind)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs focus:border-blue-700 focus:outline-none"
                  >
                    <option value="funcional">Funcional</option>
                    <option value="seguridad">Seguridad</option>
                    <option value="no_funcional">No funcional</option>
                    <option value="infraestructura">Cloud / MySQL</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Módulo</label>
                  <select
                    value={reqModule}
                    onChange={(e) => setReqModule(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs focus:border-blue-700 focus:outline-none"
                  >
                    {ERP_MODULES.map((m) => (
                      <option key={m.id} value={m.shortName}>{m.shortName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Prioridad</label>
                  <select
                    value={reqPriority}
                    onChange={(e) => setReqPriority(e.target.value as RequirementPriority)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs focus:border-blue-700 focus:outline-none"
                  >
                    <option value="Alta">Alta</option>
                    <option value="Media">Media</option>
                    <option value="Baja">Baja</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Título del requisito</label>
                <input
                  type="text"
                  required
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Descripción</label>
                <textarea
                  required
                  rows={2}
                  value={reqDesc}
                  onChange={(e) => setReqDesc(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Criterio de aceptación</label>
                <input
                  type="text"
                  required
                  value={reqCriteria}
                  onChange={(e) => setReqCriteria(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReqModalOpen(false)}
                  className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
                >
                  Guardar requisito
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightweight toast notice */}
      {notice && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-800 shadow-md"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {notice}
        </div>
      )}
    </div>
  );
}
