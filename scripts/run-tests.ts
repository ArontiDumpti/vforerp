import { runQaVerificationSuite } from '../src/lib/qaTestRunner.ts';
import { getSeederSummary } from '../src/data/seedData.ts';

const seedSummary = getSeederSummary();
const totalSeedRows = seedSummary.reduce((acc, s) => acc + s.count, 0);

console.log('=== TorqueERP — Suite de Testeo y Verificación con Seeders ===');
console.log(`Seeders cargados: ${seedSummary.length} tablas · ${totalSeedRows} registros totales`);
console.log('');

const report = runQaVerificationSuite();

for (const r of report.results) {
  const icon = r.passed ? '[PASS]' : '[FAIL]';
  console.log(`${icon} ${r.id} (${r.suite}) — ${r.name}`);
  console.log(`       ${r.detail}`);
}

console.log('');
console.log(`Resumen: ${report.passed}/${report.total} pruebas aprobadas · ${report.failed} fallidas · ${report.durationMs} ms`);

if (report.failed > 0) {
  process.exit(1);
}
