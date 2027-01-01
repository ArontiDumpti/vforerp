import { useEffect, useState } from 'react';
import { FileText, Download, Maximize2, X, Play, CheckCircle2, AlertCircle } from 'lucide-react';
import type { PermissionLevel, RequirementItem, RoleDefinition } from '../data/erpBlueprint.ts';
import {
  ARCHITECTURE_DECISION,
  DATABASE_DECISION,
  PATTERN_COMPARISON,
  QA_BUG_LOG,
  TECH_STACK,
  UML_DIAGRAMS,
  USE_CASES,
  type UmlDiagramMeta,
} from '../data/documentationData.ts';
import { getSeederSummary } from '../data/seedData.ts';
import { runQaVerificationSuite, type QaSuiteReport } from '../lib/qaTestRunner.ts';
import { renderUmlDiagram, type RenderedUmlImage } from '../lib/umlCanvasRenderer.ts';
import { generateTorqueErpWordDoc } from '../lib/generateWordDoc.ts';

interface DocumentationSectionProps {
  roles: RoleDefinition[];
  matrix: Record<string, Record<string, PermissionLevel>>;
  requirements: RequirementItem[];
  onNotice: (msg: string) => void;
}

export function DocumentationSection({
  roles,
  matrix,
  requirements,
  onNotice,
}: DocumentationSectionProps) {
  const [subTab, setSubTab] = useState<'uml' | 'architecture' | 'usecases' | 'stack' | 'qa'>('uml');
  const [selectedUmlId, setSelectedUmlId] = useState<UmlDiagramMeta['id']>('use_cases');
  const [renderedMap, setRenderedMap] = useState<Partial<Record<UmlDiagramMeta['id'], RenderedUmlImage>>>({});
  const [zoomed, setZoomed] = useState<RenderedUmlImage | null>(null);
  const [exporting, setExporting] = useState(false);

  const [selectedUcId, setSelectedUcId] = useState<string>(USE_CASES[0].id);
  const [qaReport, setQaReport] = useState<QaSuiteReport>(() => runQaVerificationSuite());
  const seederSummary = getSeederSummary();
  const totalSeedRows = seederSummary.reduce((acc, s) => acc + s.count, 0);

  const handleRunTests = () => {
    const next = runQaVerificationSuite();
    setQaReport(next);
    onNotice(`Pruebas ejecutadas con seeders: ${next.passed}/${next.total} aprobadas (${next.durationMs} ms).`);
  };

  // Lazily render the currently selected UML diagram for crisp instant web preview
  useEffect(() => {
    if (subTab !== 'uml' || renderedMap[selectedUmlId]) return;
    const timer = window.setTimeout(() => {
      try {
        const img = renderUmlDiagram(selectedUmlId);
        setRenderedMap((prev) => ({ ...prev, [selectedUmlId]: img }));
      } catch {
        // ignore rendering errors in non-canvas environments
      }
    }, 10);
    return () => window.clearTimeout(timer);
  }, [subTab, selectedUmlId, renderedMap]);

  const activeDiagram = renderedMap[selectedUmlId];
  const activeMeta = UML_DIAGRAMS.find((d) => d.id === selectedUmlId) || UML_DIAGRAMS[0];
  const activeUc = USE_CASES.find((u) => u.id === selectedUcId) || USE_CASES[0];

  const handleDownloadWord = async () => {
    setExporting(true);
    try {
      const blob = await generateTorqueErpWordDoc({ roles, matrix, requirements });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'TorqueERP_Documentacion_Tecnica_UML.docx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onNotice(`Documento Word (.docx) descargado con ${UML_DIAGRAMS.length} diagramas (UML + ERD).`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Error generando el archivo Word.');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadSingleDiagram = () => {
    if (!activeDiagram) return;
    const a = document.createElement('a');
    a.href = activeDiagram.dataUrl;
    a.download = `${activeDiagram.meta.code}_${activeDiagram.meta.id}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    onNotice(`Diagrama ${activeDiagram.meta.code} descargado en PNG.`);
  };

  return (
    <section id="documentacion" className="scroll-mt-20 border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium text-blue-700">05. Documentación técnica en Word y UML</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Arquitectura, casos de uso, ERD y diagramas UML
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Genera un documento <strong className="font-semibold text-slate-900">Microsoft Word (.docx)</strong> completo con portada, justificación del patrón arquitectural (MVC vs. MVVM vs. Capas), por qué la base de datos es relacional (MySQL vs. NoSQL), roles, permisos, 10 casos de uso, reglas de negocio y {UML_DIAGRAMS.length} diagramas (UML + ERD) en alta resolución.
            </p>
          </div>

          <button
            type="button"
            disabled={exporting}
            onClick={handleDownloadWord}
            className="inline-flex items-center gap-2 self-start rounded-md bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0 lg:self-auto"
          >
            <FileText className="h-4 w-4" />
            {exporting ? 'Generando Word (.docx)...' : 'Descargar Word (.docx)'}
          </button>
        </div>

        {/* Sub-navigation */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center rounded-md bg-slate-200/70 p-0.5">
            <button
              type="button"
              onClick={() => setSubTab('uml')}
              className={`rounded px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'uml' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Diagramas UML y ERD ({UML_DIAGRAMS.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('architecture')}
              className={`rounded px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'architecture' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Arquitectura y BD
            </button>
            <button
              type="button"
              onClick={() => setSubTab('usecases')}
              className={`rounded px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'usecases' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Casos de uso ({USE_CASES.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('stack')}
              className={`rounded px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'stack' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tecnologías ({TECH_STACK.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('qa')}
              className={`rounded px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'qa' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pruebas y Bugs ({qaReport.passed}/{qaReport.total})
            </button>
          </div>
          <span className="text-xs text-slate-500">
            Incluye roles personalizados, pruebas con seeders y bugs corregidos
          </span>
        </div>

        {/* UML Preview Gallery */}
        {subTab === 'uml' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-4">
              {UML_DIAGRAMS.map((d) => {
                const active = d.id === selectedUmlId;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedUmlId(d.id)}
                    className={`w-full px-4 py-3 text-left transition-colors ${
                      active ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="font-mono font-semibold text-blue-700">{d.code}</span>
                      <span>{d.umlType}</span>
                    </div>
                    <p className={`mt-0.5 text-xs font-semibold ${active ? 'text-slate-900' : 'text-slate-800'}`}>
                      {d.title}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-medium text-blue-700">
                    {activeMeta.code} · {activeMeta.umlType}
                  </p>
                  <h3 className="truncate text-sm font-semibold text-slate-900">{activeMeta.title}</h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={!activeDiagram}
                    onClick={handleDownloadSingleDiagram}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PNG
                  </button>
                  <button
                    type="button"
                    disabled={!activeDiagram}
                    onClick={() => activeDiagram && setZoomed(activeDiagram)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Ampliar
                  </button>
                </div>
              </div>

              <div className="flex flex-1 items-center justify-center bg-slate-100/70 p-4">
                {activeDiagram ? (
                  <img
                    src={activeDiagram.dataUrl}
                    alt={activeMeta.title}
                    className="h-auto w-full rounded border border-slate-200 bg-white shadow-sm"
                  />
                ) : (
                  <div className="py-24 text-xs text-slate-500">Renderizando diagrama UML...</div>
                )}
              </div>
              <p className="border-t border-slate-200 px-5 py-3 text-xs text-slate-600">
                {activeMeta.summary}
              </p>
            </div>
          </div>
        )}

        {/* Architecture & Relational DB Justification Tab */}
        {subTab === 'architecture' && (
          <div className="mt-6 space-y-6">
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <p className="font-mono text-xs font-semibold text-blue-700">Patrón arquitectural</p>
              <h3 className="mt-1 text-lg font-semibold text-slate-900">
                ¿MVC, MVVM o Arquitectura en Capas con Componentes?
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-4 text-xs leading-relaxed text-slate-700 md:grid-cols-2">
                <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                  <p className="font-semibold text-slate-900">Frontend actual</p>
                  <p className="mt-1 font-medium text-blue-800">{ARCHITECTURE_DECISION.frontendPattern}</p>
                  <p className="mt-2 text-slate-600">{ARCHITECTURE_DECISION.whyMvvmHybrid}</p>
                </div>
                <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                  <p className="font-semibold text-slate-900">Backend objetivo (Cloud Run)</p>
                  <p className="mt-1 font-medium text-blue-800">{ARCHITECTURE_DECISION.backendPattern}</p>
                  <p className="mt-2 text-slate-600">{ARCHITECTURE_DECISION.whyLayeredBackend}</p>
                </div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-slate-600">
                <strong className="text-slate-900">Por qué no MVC clásico de servidor:</strong> {ARCHITECTURE_DECISION.whyNotClassicMvc}
              </p>

              <div className="mt-5 overflow-x-auto rounded-md border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Criterio</th>
                      <th className="px-4 py-2.5 font-medium">MVC clásico</th>
                      <th className="px-4 py-2.5 font-medium">MVVM puro</th>
                      <th className="px-4 py-2.5 font-semibold text-blue-800">Arquitectura elegida</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {PATTERN_COMPARISON.map((row) => (
                      <tr key={row.criterion}>
                        <td className="px-4 py-2.5 font-medium text-slate-900">{row.criterion}</td>
                        <td className="px-4 py-2.5 text-slate-600">{row.mvc}</td>
                        <td className="px-4 py-2.5 text-slate-600">{row.mvvm}</td>
                        <td className="bg-blue-50/50 px-4 py-2.5 text-slate-800">{row.chosen}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-semibold text-emerald-700">Modelo de persistencia</p>
                  <h3 className="mt-1 text-lg font-semibold text-slate-900">{DATABASE_DECISION.type}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedUmlId('erd_database');
                    setSubTab('uml');
                  }}
                  className="rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  Ver diagrama ERD (15 tablas)
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{DATABASE_DECISION.summary}</p>

              <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {DATABASE_DECISION.reasons.map((r) => (
                  <div key={r.title} className="rounded-md border border-slate-200 bg-slate-50 p-4 text-xs">
                    <p className="font-semibold text-slate-900">{r.title}</p>
                    <p className="mt-1.5 leading-relaxed text-slate-600">{r.detail}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 overflow-x-auto rounded-md border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Aspecto</th>
                      <th className="px-4 py-2.5 font-semibold text-emerald-800">Relacional SQL (MySQL 8.0)</th>
                      <th className="px-4 py-2.5 font-medium">NoSQL documental</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {DATABASE_DECISION.comparison.map((row) => (
                      <tr key={row.aspect}>
                        <td className="px-4 py-2.5 font-medium text-slate-900">{row.aspect}</td>
                        <td className="bg-emerald-50/40 px-4 py-2.5 text-slate-800">{row.sql}</td>
                        <td className="px-4 py-2.5 text-slate-600">{row.nosql}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Use Cases Browser */}
        {subTab === 'usecases' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-5">
              {USE_CASES.map((uc) => {
                const active = uc.id === selectedUcId;
                return (
                  <button
                    key={uc.id}
                    type="button"
                    onClick={() => setSelectedUcId(uc.id)}
                    className={`w-full px-4 py-3 text-left transition-colors ${
                      active ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-mono font-semibold text-blue-700">{uc.id}</span>
                      <span>{uc.module}</span>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-slate-900">{uc.name}</p>
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-7">
              <p className="font-mono text-xs font-semibold text-blue-700">
                {activeUc.id} · {activeUc.module}
              </p>
              <h3 className="mt-1 text-lg font-semibold text-slate-900">{activeUc.name}</h3>
              <p className="mt-2 text-xs text-slate-600">
                <strong className="text-slate-900">Disparador:</strong> {activeUc.trigger}
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3 border-y border-slate-200 py-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-slate-900">Actores principales</p>
                  <p className="mt-1 text-slate-600">{activeUc.primaryActors.join(' · ')}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">Actores secundarios</p>
                  <p className="mt-1 text-slate-600">{activeUc.secondaryActors.join(' · ')}</p>
                </div>
              </div>

              <div className="mt-4 space-y-4 text-xs">
                <div>
                  <h4 className="font-semibold text-slate-900">Precondiciones</h4>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600">
                    {activeUc.preconditions.map((pre) => <li key={pre}>{pre}</li>)}
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Flujo principal</h4>
                  <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-slate-700">
                    {activeUc.mainFlow.map((step) => <li key={step}>{step}</li>)}
                  </ol>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Flujos alternativos y excepciones</h4>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600">
                    {activeUc.alternateFlows.map((alt) => <li key={alt}>{alt}</li>)}
                  </ul>
                </div>
                <div className="border-t border-slate-100 pt-3 text-slate-600">
                  <span className="font-semibold text-slate-900">Reglas:</span> {activeUc.relatedRules.join(', ')}
                  {' · '}
                  <span className="font-semibold text-slate-900">Requisitos:</span> {activeUc.relatedRequirements.join(', ')}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Technology Stack Table */}
        {subTab === 'stack' && (
          <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-5 py-3 font-medium">Capa</th>
                    <th className="px-4 py-3 font-medium">Tecnología</th>
                    <th className="px-4 py-3 font-medium">Versión</th>
                    <th className="px-4 py-3 font-medium">Estado</th>
                    <th className="px-5 py-3 font-medium">Propósito</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {TECH_STACK.map((t) => (
                    <tr key={`${t.layer}-${t.technology}`} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap">{t.layer}</td>
                      <td className="px-4 py-3 font-mono font-semibold text-blue-700 whitespace-nowrap">{t.technology}</td>
                      <td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">{t.version}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={t.status === 'Implementado' ? 'font-medium text-emerald-700' : 'font-medium text-amber-700'}>
                          {t.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{t.purpose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* QA Verification, Seeders & Bug Log Tab */}
        {subTab === 'qa' && (
          <div className="mt-6 space-y-6">
            {/* Summary strip */}
            <div className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="font-mono text-xs font-semibold text-emerald-700">
                  Verificación automatizada con datos creados (seeders)
                </p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">
                  {qaReport.passed}/{qaReport.total} pruebas aprobadas · {QA_BUG_LOG.length} errores corregidos
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Suite ejecutada sobre {seederSummary.length} tablas relacionales ({totalSeedRows} registros seed en local), validando llaves foráneas, índices UNIQUE, RN-01..RN-08, máscara RN-07 y consistencia documental.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunTests}
                className="inline-flex items-center gap-2 self-start rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 lg:self-auto"
              >
                <Play className="h-3.5 w-3.5" />
                Re-ejecutar pruebas ({qaReport.durationMs} ms)
              </button>
            </div>

            {/* Test Results Table */}
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-5 py-3.5">
                <h4 className="text-sm font-semibold text-slate-900">Resultados de la suite de pruebas</h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-5 py-2.5 font-medium whitespace-nowrap">ID</th>
                      <th className="px-4 py-2.5 font-medium whitespace-nowrap">Suite</th>
                      <th className="px-4 py-2.5 font-medium">Prueba verificada</th>
                      <th className="px-4 py-2.5 font-medium">Evidencia</th>
                      <th className="px-5 py-2.5 font-medium text-right whitespace-nowrap">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {qaReport.results.map((tc) => (
                      <tr key={tc.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-2.5 font-mono font-semibold text-blue-700 whitespace-nowrap">{tc.id}</td>
                        <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{tc.suite}</td>
                        <td className="px-4 py-2.5 font-medium text-slate-900">{tc.name}</td>
                        <td className="px-4 py-2.5 text-slate-600">{tc.detail}</td>
                        <td className="px-5 py-2.5 text-right whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 font-mono text-[11px] font-semibold ${tc.passed ? 'text-emerald-700' : 'text-red-700'}`}>
                            {tc.passed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
                            {tc.passed ? 'PASS' : 'FAIL'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bug Registry Table */}
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-5 py-3.5">
                <h4 className="text-sm font-semibold text-slate-900">Registro de errores detectados y corregidos (Bug Log)</h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-5 py-2.5 font-medium whitespace-nowrap">Bug</th>
                      <th className="px-4 py-2.5 font-medium whitespace-nowrap">Severidad</th>
                      <th className="px-4 py-2.5 font-medium">Ubicación y hallazgo</th>
                      <th className="px-4 py-2.5 font-medium">Solución aplicada</th>
                      <th className="px-5 py-2.5 font-medium text-right whitespace-nowrap">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {QA_BUG_LOG.map((b) => (
                      <tr key={b.id} className="align-top hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono font-semibold text-slate-900 whitespace-nowrap">{b.id}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={`font-semibold ${b.severity === 'Alta' ? 'text-red-700' : b.severity === 'Media' ? 'text-amber-700' : 'text-slate-600'}`}>
                            {b.severity}
                          </span>
                        </td>
                        <td className="min-w-[240px] px-4 py-3">
                          <p className="font-semibold text-slate-900">{b.title}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-slate-500">{b.location}</p>
                          <p className="mt-1 text-slate-600">{b.cause}</p>
                        </td>
                        <td className="min-w-[220px] px-4 py-3 text-slate-700">{b.fix}</td>
                        <td className="px-5 py-3 text-right font-medium text-emerald-700 whitespace-nowrap">{b.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Seeders Summary Table */}
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-5 py-3.5">
                <h4 className="text-sm font-semibold text-slate-900">
                  Inventario de datos de prueba (seeders) — {seederSummary.length} tablas · {totalSeedRows} registros
                </h4>
              </div>
              <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x lg:grid-cols-3">
                {seederSummary.map((s) => (
                  <div key={s.table} className="p-4 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-blue-700">{s.table}</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">{s.count} filas</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">{s.domain} · {s.notes}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Fullscreen Diagram Zoom Modal */}
      {zoomed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setZoomed(null);
          }}
        >
          <div className="max-h-[92vh] w-full max-w-6xl overflow-auto rounded-lg bg-white p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-4">
              <p className="text-sm font-semibold text-slate-900">
                {zoomed.meta.code} — {zoomed.meta.title}
              </p>
              <button
                type="button"
                onClick={() => setZoomed(null)}
                aria-label="Cerrar vista ampliada"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img src={zoomed.dataUrl} alt={zoomed.meta.title} className="h-auto w-full rounded border border-slate-200" />
          </div>
        </div>
      )}
    </section>
  );
}
