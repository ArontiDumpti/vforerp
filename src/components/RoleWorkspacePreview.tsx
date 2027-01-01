import { useState } from 'react';
import { ArrowLeft, ShieldCheck, Lock, Eye, EyeOff, Ban } from 'lucide-react';
import {
  ERP_MODULES,
  PERMISSION_LABELS,
  type PermissionLevel,
  type RoleDefinition,
} from '../data/erpBlueprint.ts';
import { SEED_DATA } from '../data/seedData.ts';
import { serializePartForRole } from '../lib/domainRulesEngine.ts';

interface RoleWorkspacePreviewProps {
  roles: RoleDefinition[];
  matrix: Record<string, Record<string, PermissionLevel>>;
  initialRoleId: string;
  onBackToLanding: () => void;
}

export function RoleWorkspacePreview({
  roles,
  matrix,
  initialRoleId,
  onBackToLanding,
}: RoleWorkspacePreviewProps) {
  const [selectedRoleId, setSelectedRoleId] = useState<string>(initialRoleId || roles[0]?.id);
  const role = roles.find((r) => r.id === selectedRoleId) || roles[0];

  const roleMatrix = matrix[role.id] || {};
  const visibleModules = ERP_MODULES.filter((m) => (roleMatrix[m.id] || 'ninguno') !== 'ninguno');
  const blockedModules = ERP_MODULES.filter((m) => (roleMatrix[m.id] || 'ninguno') === 'ninguno');
  const canSeeCost = role.costVisibility === 'Costo y margen';
  const simulatedRows = SEED_DATA.parts
    .filter((p) => p.is_active)
    .slice(0, 5)
    .map((part) => {
      const avail = SEED_DATA.inventory_levels
        .filter((i) => i.part_id === part.id)
        .reduce((acc, i) => acc + i.available_qty, 0);
      const pref = SEED_DATA.supplier_catalog.find((sc) => sc.part_id === part.id && sc.is_preferred);
      const supplier = pref ? SEED_DATA.suppliers.find((s) => s.id === pref.supplier_id)?.trade_name ?? null : null;
      return serializePartForRole(part, avail, supplier, role, roleMatrix);
    });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-6 border-b border-slate-200 bg-white px-6 lg:px-10">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al inicio
          </button>
          <span className="text-slate-300" aria-hidden="true">|</span>
          <span className="truncate text-sm font-semibold text-slate-900">
            Simulador de acceso por rol
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <label htmlFor="role-switcher" className="hidden text-xs text-slate-500 sm:inline">
            Viendo como:
          </label>
          <select
            id="role-switcher"
            value={role.id}
            onChange={(e) => setSelectedRoleId(e.target.value)}
            className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-blue-700 focus:bg-white focus:outline-none"
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.code} — {r.name}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-6 px-6 py-8 lg:grid-cols-12 lg:px-10">
        {/* Simulated sidebar for this role */}
        <aside className="rounded-lg border border-slate-200 bg-white lg:col-span-4 xl:col-span-3">
          <div className="border-b border-slate-200 px-5 py-4">
            <p className="font-mono text-xs text-slate-500">{role.code}</p>
            <h1 className="mt-0.5 text-base font-semibold text-slate-900">{role.name}</h1>
            <p className="mt-1 text-xs text-slate-500">{role.warehouseScope}</p>
          </div>

          <div className="p-4">
            <p className="px-2 text-xs font-semibold text-slate-700">
              Módulos habilitados ({visibleModules.length})
            </p>
            <ul className="mt-2 space-y-1">
              {visibleModules.map((mod) => {
                const level = roleMatrix[mod.id] || 'ninguno';
                return (
                  <li
                    key={mod.id}
                    className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-slate-800">{mod.shortName}</span>
                    <span className="font-mono text-[11px] text-blue-700">
                      {PERMISSION_LABELS[level]}
                    </span>
                  </li>
                );
              })}
            </ul>

            {blockedModules.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="px-2 text-xs font-semibold text-slate-500">
                  Ocultos por RBAC ({blockedModules.length})
                </p>
                <ul className="mt-2 space-y-1">
                  {blockedModules.map((mod) => (
                    <li
                      key={mod.id}
                      className="flex items-center justify-between px-3 py-1.5 text-xs text-slate-400"
                    >
                      <span>{mod.shortName}</span>
                      <Lock className="h-3 w-3" />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>

        {/* Main role view preview */}
        <section className="space-y-6 lg:col-span-8 xl:col-span-9">
          {/* Role profile summary */}
          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:grid-cols-3">
            <div className="bg-white p-5">
              <p className="text-xs text-slate-500">Alcance de datos</p>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">{role.warehouseScope}</p>
            </div>
            <div className="bg-white p-5">
              <p className="text-xs text-slate-500">Política de costos</p>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">{role.costVisibility}</p>
            </div>
            <div className="bg-white p-5">
              <p className="text-xs text-slate-500">Autenticación</p>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">
                {role.mfaRequired ? 'MFA obligatorio' : 'Credencial + sucursal'}
              </p>
            </div>
          </div>

          {/* Field masking demonstration */}
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Ejemplo de enmascaramiento de campos en pantalla (Regla RN-07)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Vista ilustrativa del contrato de datos que el backend devolverá al rol seleccionado.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                {canSeeCost ? (
                  <>
                    <Eye className="h-3.5 w-3.5 text-emerald-700" />
                    Costos y márgenes visibles
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5 text-amber-700" />
                    Campos confidenciales ocultos
                  </>
                )}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">SKU / Autoparte</th>
                    <th className="px-3 py-3 font-medium text-right">Disponible</th>
                    <th className="px-3 py-3 font-medium text-right">Precio lista</th>
                    <th className="px-3 py-3 font-medium text-right">Costo pactado</th>
                    <th className="px-3 py-3 font-medium text-right">Margen</th>
                    <th className="px-5 py-3 font-medium">Proveedor principal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {simulatedRows.map((dto) => (
                    <tr key={dto.sku}>
                      <td className="px-5 py-3.5">
                        <div className="font-mono font-semibold text-slate-900">{dto.sku}</div>
                        <div className="text-[11px] text-slate-500">{dto.name}</div>
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums">{dto.available_qty}</td>
                      <td className="px-3 py-3.5 text-right font-mono font-medium text-slate-900 tabular-nums">
                        ${dto.sale_price.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums">
                        {typeof dto.cost_price === 'number'
                          ? `$${dto.cost_price.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`
                          : <span className="text-slate-400">Restringido</span>}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums">
                        {typeof dto.margin_pct === 'number'
                          ? `${dto.margin_pct.toFixed(1)}%`
                          : <span className="text-slate-400">Restringido</span>}
                      </td>
                      <td className="px-5 py-3.5">
                        {dto.preferred_supplier ? dto.preferred_supplier : <span className="text-slate-400">Restringido</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Allowed vs Restricted actions */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                Acciones permitidas
              </h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-700">
                {role.allowedActions.map((act) => (
                  <li key={act} className="border-b border-slate-100 pb-2 last:border-b-0 last:pb-0">
                    {act}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Ban className="h-4 w-4 text-red-700" />
                Restricciones y segregación (SoD)
              </h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-700">
                {role.restrictedActions.map((res) => (
                  <li key={res} className="border-b border-slate-100 pb-2 last:border-b-0 last:pb-0">
                    {res}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white px-5 py-4 text-xs text-slate-600">
            Política de sesión: <span className="font-medium text-slate-900">{role.sessionPolicy}</span>. Esta simulación verifica tus reglas de acceso antes de implementar autenticación real y base de datos.
          </div>
        </section>
      </div>
    </div>
  );
}
