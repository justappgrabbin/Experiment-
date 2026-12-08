import { CENTER_IDS, CENTERS, CHANNELS, HEXAGRAMS } from './blackBookData.ts';
import { computeBirthChartConfiguration } from './ephemeris.ts';
import { runVerificationExperiments } from './experiments.ts';

function assert(condition: boolean, label: string): void {
  if (!condition) {
    console.error(`[FAIL] ${label}`);
    process.exitCode = 1;
  } else {
    console.log(`[PASS] ${label}`);
  }
}

console.log('=== Multifield Semantic Tensor & Synthcoin Verification Suite ===\n');

// 1. Structural Black Book Ontology Closure Checks
assert(Object.keys(HEXAGRAMS).length === 64, 'Ontology: Exact 64 I Ching Hexagrams/Gates defined');
assert(CHANNELS.length === 36, 'Ontology: Exact 36 Human Design Channels defined');
assert(CENTER_IDS.length === 9 && Object.keys(CENTERS).length === 9, 'Ontology: Exact 9 Centers defined');

const allCenterGates = new Set(CENTER_IDS.flatMap((id) => CENTERS[id].gates));
assert(allCenterGates.size === 64, 'Ontology: Union of 9 Centers covers all 64 Gates without omission');

// 2. Exact Black Book Astrological Index & Ephemeris Sanity Checks
const johannes = computeBirthChartConfiguration({
  id: 'verify-johannes-1946',
  name: 'Reference Epoch (1946-07-23 12:20Z)',
  birthUtcIso: '1946-07-23T12:20:00.000Z',
  latitude: 48.2082,
  longitude: 16.3738,
});
const johannesEarth = johannes.charts.TROPICAL_FUXI.activations.find(
  (a) => a.aspect === 'PERSONALITY' && a.planet === 'Earth'
);
assert(
  johannes.charts.TROPICAL_FUXI.personalitySunGate === 56 && johannesEarth?.address.gate === 60,
  `Ephemeris: 1946-07-23 12:20Z (~0°17' Leo) Tropical Sun == Gate 56 & Earth == Gate 60 (measured Sun=${johannes.charts.TROPICAL_FUXI.personalitySunGate}, Earth=${johannesEarth?.address.gate})`
);

// 3. Full Reproducible Multi-Suite Experiments
const report = runVerificationExperiments();
console.log('');
for (const item of report.assertions) {
  const tag = item.passed ? 'PASS' : 'FAIL';
  console.log(`[${tag}] ${item.id} (${item.suite}) — ${item.name}`);
  console.log(`       Measured: ${item.measuredValue} | Expected: ${item.expectedCriterion}`);
  if (!item.passed) {
    process.exitCode = 1;
  }
}

console.log('\n--- Cross-Chart Comparison (Identical Prompt) ---');
for (const row of report.crossChartComparison) {
  console.log(
    `  ${row.configName} | ${row.humanDesignType} (${row.profile}) | DoF=${row.degreesOfFreedom.toFixed(2)} | Flux=${row.nuclearFluxOnIdenticalInput.toFixed(3)} | TopGate=${row.topActivatedGate} | DomMot=${row.dominantMotivation}(${row.dominantMotivationValue.toFixed(2)})`
  );
}

console.log(`\nSummary: ${report.passedCount}/${report.totalCount} experiment assertions passed.`);
if (!report.allPassed || process.exitCode === 1) {
  console.error('Verification suite failed.');
  process.exit(1);
} else {
  console.log('All verification assertions passed cleanly.');
}
