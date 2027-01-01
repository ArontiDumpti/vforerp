import { useState } from 'react';
import { X } from 'lucide-react';
import type { RoleCategory, RoleDefinition } from '../data/erpBlueprint.ts';

interface RoleModalProps {
  open: boolean;
  existingCodes: string[];
  onClose: () => void;
  onSave: (role: RoleDefinition) => void;
}

const CATEGORIES: RoleCategory[] = [
  'Gobierno',
  'Abastecimiento',
  'Logística',
  'Comercial',
  'Datos maestros',
  'Control',
];

export function RoleModal({ open, existingCodes, onClose, onSave }: RoleModalProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState<RoleCategory>('Logística');
  const [warehouseScope, setWarehouseScope] = useState<RoleDefinition['warehouseScope']>('Sucursal asignada');
  const [costVisibility, setCostVisibility] = useState<RoleDefinition['costVisibility']>('Solo precio de lista');
  const [mfaRequired, setMfaRequired] = useState(true);
  const [summary, setSummary] = useState('');
  const [allowedText, setAllowedText] = useState('');
  const [restrictedText, setRestrictedText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  if (!open) return null;

  const selectedCategory: RoleCategory = category;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      setFormError('El código del rol es obligatorio (ej. ROL-GAR).');
      return;
    }
    if (existingCodes.some((c) => c.trim().toUpperCase() === cleanCode)) {
      setFormError(`El código ${cleanCode} ya existe. Usa un código único (CU-01 FA-01).`);
      return;
    }
    const id = `custom-${Date.now()}`;
    onSave({
      id,
      code: cleanCode,
      name: name.trim(),
      category: selectedCategory,
      summary: summary.trim(),
      warehouseScope,
      costVisibility,
      sessionPolicy: 'Sesión máxima 8 h · Bloqueo por inactividad 20 min',
      mfaRequired,
      allowedActions: allowedText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      restrictedActions: restrictedText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      isCustom: true,
    });
    setFormError(null);
    setName('');
    setCode('');
    setSummary('');
    setAllowedText('');
    setRestrictedText('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Definir nuevo rol de acceso"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Agregar rol de acceso</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Se incorporará automáticamente a la matriz de permisos y a la vista previa por rol.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Nombre del rol</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Coordinador de garantías"
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Código</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="ROL-GAR"
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm uppercase focus:border-blue-700 focus:outline-none"
              />
            </div>
          </div>
          {formError && (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Categoría</label>
              <select
                value={selectedCategory}
                onChange={(e) => setCategory(e.target.value as RoleCategory)}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Alcance sucursales</label>
              <select
                value={warehouseScope}
                onChange={(e) => setWarehouseScope(e.target.value as RoleDefinition['warehouseScope'])}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
              >
                <option value="Sucursal asignada">Sucursal asignada</option>
                <option value="Todas las sucursales">Todas las sucursales</option>
                <option value="Solo lectura global">Solo lectura global</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Visibilidad costos</label>
              <select
                value={costVisibility}
                onChange={(e) => setCostVisibility(e.target.value as RoleDefinition['costVisibility'])}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
              >
                <option value="Solo precio de lista">Solo precio de lista</option>
                <option value="Costo y margen">Costo y margen</option>
                <option value="Solo valuación agregada">Solo valuación agregada</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Descripción operativa</label>
            <textarea
              required
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Qué responsabilidad principal cubre este rol dentro de la empresa de autopartes."
              className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Acciones permitidas (1 por línea)</label>
              <textarea
                required
                rows={3}
                value={allowedText}
                onChange={(e) => setAllowedText(e.target.value)}
                placeholder={'Registrar solicitudes de garantía\nAdjuntar evidencia fotográfica'}
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Restricciones SoD (1 por línea)</label>
              <textarea
                required
                rows={3}
                value={restrictedText}
                onChange={(e) => setRestrictedText(e.target.value)}
                placeholder={'No puede emitir notas de crédito\nNo puede alterar costos'}
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs focus:border-blue-700 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={mfaRequired}
              onChange={(e) => setMfaRequired(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-700"
            />
            Exigir autenticación multifactor (MFA) para este rol
          </label>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
            >
              Guardar rol
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
