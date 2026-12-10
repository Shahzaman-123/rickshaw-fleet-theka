// Verification script for Rickshaw Fleet Theka Ledger data layer.
// Run: node scripts/verify.mjs
// Every target below must reconcile — the script exits non-zero on any failure.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildSeed, vehicleDue, vehicleCollected, vehicleOutstanding,
  vehicleMaintenance, vehicleFuel, vehicleProfit, fleetTotals,
  driverTotals, driverAdvanceOutstanding, ageingBuckets,
  checkWorkshopConflict, answerOffline,
} from '../src/lib/data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const s = buildSeed();
let fail = 0;
const check = (name, got, want) => {
  const ok = got === want;
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: got ${got}, want ${want}`);
};

// ---- Seed shape ----
check('vehicles', s.vehicles.length, 11);
check('drivers', s.drivers.length, 11);
check('collection rows with due>0 (11x30 - 6 workshop days)', s.collections.filter((r) => r.due > 0).length, 324);
check('maintenance rows', s.maintenance.length, 5);
check('fuel rows', s.fuel.length, 3);
check('expense rows', s.expenses.length, 2);
check('challan rows', s.challans.length, 2);
check('advance rows', s.advances.length, 2);

// ---- Per-vehicle theka (due / collected / outstanding) ----
const wantV = {
  'R-01': [30000, 30000, 0], 'R-02': [30000, 27000, 3000],
  'R-03': [30000, 30000, 0], 'R-04': [30000, 25000, 5000],
  'R-05': [30000, 30000, 0], 'R-06': [30000, 22000, 8000],
  'R-07': [24000, 20000, 4000], 'R-08': [30000, 30000, 0],
  'R-09': [30000, 28000, 2000], 'M-01': [75000, 57000, 18000],
  'M-02': [75000, 53000, 22000],
};
for (const [id, [d, c, o]] of Object.entries(wantV)) {
  check(`${id} due`, vehicleDue(s, id), d);
  check(`${id} collected`, vehicleCollected(s, id), c);
  check(`${id} outstanding`, vehicleOutstanding(s, id), o);
}

// ---- Fleet totals reconcile ----
const t = fleetTotals(s);
check('fleet due', t.due, 414000);
check('fleet collected', t.collected, 352000);
check('fleet outstanding', t.outstanding, 62000);
check('due = collected + outstanding', t.collected + t.outstanding, t.due);
check('fleet maintenance', t.maintenance, 48500);
check('fleet fuel', t.fuel, 60000);
check('fleet expenses', t.expenses, 35000);
check('fleet profit', t.profit, 208500);
check('advances given', t.advancesGiven, 32000);
check('advances recovered', t.advancesRecovered, 9000);
check('advances outstanding', t.advancesOutstanding, 23000);
check('challans pending', t.challansPending, 2500);
check('downtime loss (R-07 6 days x 1000)', t.downtimeLoss, 6000);

// ---- Per-vehicle profit ----
const wantP = {
  'R-01': 30000, 'R-02': 27000, 'R-03': 30000, 'R-04': 17000,
  'R-05': 30000, 'R-06': 17000, 'R-07': -5000, 'R-08': 30000,
  'R-09': 28000, 'M-01': 18500, 'M-02': 21000,
};
let profitSum = 0;
for (const [id, p] of Object.entries(wantP)) {
  check(`${id} profit`, vehicleProfit(s, id), p);
  profitSum += vehicleProfit(s, id);
}
check('vehicle profits sum', profitSum, 243500);
check('profits - expenses = fleet profit', profitSum - t.expenses, t.profit);
check('R-07 maintenance', vehicleMaintenance(s, 'R-07'), 25000);
check('M-01 fuel', vehicleFuel(s, 'M-01'), 32000);
check('M-02 fuel', vehicleFuel(s, 'M-02'), 28000);

// ---- Drivers ----
const drv = (name) => s.drivers.find((d) => d.name.includes(name));
const m02 = driverTotals(s, drv('Muhammad Hussain').id);
check('M-02 driver outstanding', m02.outstanding, 22000);
check('M-02 driver missed days', m02.missedDays, 8);
const m01 = driverTotals(s, drv('Allah Ditta').id);
check('M-01 driver outstanding', m01.outstanding, 18000);
check('M-01 driver missed days', m01.missedDays, 7);
const r06 = driverTotals(s, drv('Ghulam Abbas').id);
check('R-06 driver missed days', r06.missedDays, 8);
check('Ashraf advance outstanding', driverAdvanceOutstanding(s, drv('Ashraf').id), 15000);
check('Bilal advance outstanding', driverAdvanceOutstanding(s, drv('Bilal').id), 8000);

// ---- Ageing buckets (to 2026-12-10, inclusive bounds) ----
const age = ageingBuckets(s);
check('ageing 0-7 days', age.d0_7, 0);
check('ageing 8-15 days', age.d8_15, 11000);
check('ageing 16+ days', age.d16plus, 51000);
check('ageing sums to outstanding', age.d0_7 + age.d8_15 + age.d16plus, 62000);

// ---- Workshop conflict check ----
const conflict = checkWorkshopConflict(s, 'R-07', '2026-11-12');
check('R-07 conflict on 2026-11-12 exists', !!conflict, true);
check('R-01 no conflict on 2026-11-12', checkWorkshopConflict(s, 'R-01', '2026-11-12'), null);

// ---- Offline chat answers from live data ----
const a1 = answerOffline(s, 'which drivers still owe theka?');
check('chat owe: mentions top defaulter figure', a1.includes('22,000'), true);
check('chat owe: no undefined/NaN', !/undefined|NaN/.test(a1), true);
const a2 = answerOffline(s, 'which vehicle earned the most this month?');
check('chat profit: mentions 30,000 top profit', a2.includes('30,000'), true);
const a3 = answerOffline(s, 'how much advance does Bilal still owe?');
check('chat advance: mentions Bilal 8,000', a3.includes('8,000'), true);
const a4 = answerOffline(s, 'which vehicles are in the workshop?');
check('chat workshop: mentions R-07', a4.includes('R-07'), true);

// ---- Source hygiene: no secrets, no dangerous HTML, English UI ----
const srcFiles = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(jsx?|css|html)$/.test(e.name)) srcFiles.push(p);
  }
})(path.join(ROOT, 'src'));
let srcText = '';
for (const f of srcFiles) srcText += fs.readFileSync(f, 'utf-8') + '\n';
check('no real Groq/OpenAI keys in src (gsk_ placeholder "gsk_..." is not a key)', !/(gsk_[A-Za-z0-9]{20,}|sk-[a-zA-Z0-9]{10,})/.test(srcText), true);
check('no dangerouslySetInnerHTML', !srcText.includes('dangerouslySetInnerHTML'), true);
check('no Arabic-script Urdu in UI (footer is Roman Urdu)', !/[\u0600-\u06FF]/.test(srcText), true);
check('footer line present', srcText.includes('Roz ka theka, roz ka hisaab.'), true);
check('no raw JSON export helper', !/downloadJSON|Blob.*application\/json/.test(srcText), true);

console.log(fail === 0 ? `\nALL CHECKS PASSED` : `\n${fail} CHECK(S) FAILED`);
process.exit(fail === 0 ? 0 : 1);
