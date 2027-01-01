import { RotateCcw } from 'lucide-react';
import {
  ERP_MODULES,
  PERMISSION_LABELS,
  type PermissionLevel,
  type RoleDefinition,
} from '../data/erpBlueprint.ts';

interface PermissionsMatrixProps {
  roles: RoleDefinition[];
  matrix: Record<string, Record<string, PermissionLevel>>;
  onCyclePermission: (roleId: string, moduleId: string) => void;
  onResetMatrix: () => void;
}

const PERMISSION_STYLES: Record<PermissionLevel, string> = {
  total: 'bg-slate-900 text-white hover:bg-slate-800',
  aprobar: 'bg-blue-700 text-white hover:bg-blue-800',
  editar: 'bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100',
  lectura: 'bg-slate-100 text-slate-700 hover:bg-slate-200',
  ninguno: 'bg-white text-slate-400 border border-slate-200 hover:bg-slate-50',
};

export function PermissionsMatrix({
  roles,
  matrix,
  onCyclePermission,
  onResetMatrix,
}: PermissionsMatrixProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-blue-700">02. Matriz de permisos</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Accesos por módulo y nivel de autorización
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Haz clic en cualquier celda para ajustar el nivel de permiso y validar la segregación de funciones antes de implementar el backend.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetMatrix}
          className="inline-flex items-center gap-1.5 self-start rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 sm:self-auto"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Restaurar base recomendada
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="min-w-[240px] px-5 py-3.5 font-semibold text-slate-900">
                  Módulo del ERP
                </th>
                {roles.map((role) => (
                  <th key={role.id} className="min-w-[120px] px-3 py-3.5 text-center font-medium">
                    <div className="font-mono text-[11px] text-slate-500">{role.code}</div>
                    <div className="mt-0.5 truncate text-xs font-semibold text-slate-900" title={role.name}>
                      {role.category}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ERP_MODULES.map((mod) => (
                <tr key={mod.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{mod.name}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{mod.description}</div>
                  </td>
                  {roles.map((role) => {
                    const level = matrix[role.id]?.[mod.id] || 'ninguno';
                    return (
                      <td key={role.id} className="px-2 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => onCyclePermission(role.id, mod.id)}
                          title={`Cambiar permiso de ${role.name} en ${mod.name}`}
                          className={`min-w-[88px] rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${PERMISSION_STYLES[level]}`}
                        >
                          {PERMISSION_LABELS[level]}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-600">
          <span>
            Secuencia al hacer clic: Sin acceso · Lectura · Editar · Aprobar · Total
          </span>
          <span className="font-mono text-[11px] text-slate-500">
            Cambios guardados en localStorage
          </span>
        </div>
      </div>
    </div>
  );
}
