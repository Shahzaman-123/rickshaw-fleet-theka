// Rickshaw Fleet Theka Ledger — data layer
// Demo fleet: Shahzaman Fleet Services, Multan — November 2026 (30 days).
// Verification targets (all derived from the seed rows below, never hard-coded
// in the UI):
//   Due Rs 414,000 = collected Rs 352,000 + outstanding Rs 62,000
//   Top outstanding: M-02 Muhammad Hussain Rs 22,000; M-01 Allah Ditta Rs 18,000
//   Advances given 32,000 / recovered 9,000 / outstanding 23,000
//   Maintenance 48,500 | Fuel 60,000 | Expenses 35,000 | Challans pending 2,500
//   Per-vehicle profit sums to 243,500; fleet profit 243,500 - 35,000 = 208,500
//   R-07 worst vehicle (loss Rs 5,000); downtime loss R-07 6 days x 1,000 = 6,000
//
// GENERATOR RULE: collection rows are GENERATED from the missed/partial spec
// per vehicle (due = daily rate, 0 on workshop days). All totals are DERIVED
// by summing those rows (+ maintenance / fuel / expense rows).

export const STORE_KEY = 'rickshaw-fleet-theka-v1';

export const fmtPKR = (n) =>
  'Rs ' + Math.round(n).toLocaleString('en-US');

export const fmtDate = (iso) => {
  if (!iso) return '-';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

// Demo "today" is fixed to 10 Dec 2026 so the dashboard shows the real
// November close. Change to new Date() in production use.
export const todayISO = () => '2026-12-10';

export const addDaysISO = (iso, n) => {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

export const dayDiff = (fromISO, toISO) =>
  Math.floor((new Date(toISO + 'T00:00:00') - new Date(fromISO + 'T00:00:00')) / 86400000);

export const uid = (prefix) => prefix + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);

const NOV = (day) => `2026-11-${String(day).padStart(2, '0')}`;

// ---------------------------------------------------------------- seed data
// Collection spec per vehicle: missed days (received 0) and partial days
// (received < due). R-07 is in workshop 10–15 Nov: no theka due those 6 days.
const COLLECTION_SPEC = {
  'R-01': { missed: [], partial: {} },
  'R-02': { missed: [8, 15, 22], partial: {} },
  'R-03': { missed: [], partial: {} },
  'R-04': { missed: [5, 12, 19, 26, 29], partial: {} },
  'R-05': { missed: [], partial: {} },
  'R-06': { missed: [3, 7, 11, 14, 18, 21, 25, 28], partial: {} },
  'R-07': { missed: [20, 23, 27, 30], partial: {}, workshop: [10, 11, 12, 13, 14, 15] },
  'R-08': { missed: [], partial: {} },
  'R-09': { missed: [9, 24], partial: {} },
  'M-01': { missed: [4, 6, 10, 13, 17, 20, 24], partial: { 27: 2000 } },
  'M-02': { missed: [2, 5, 8, 12, 16, 19, 23, 26], partial: { 29: 500 } },
};

const DRIVER_DEFS = [
  { vehicleId: 'R-01', name: 'Muhammad Ashraf', phone: '0301-4521890', cnic: '36302-4521890-1', licence: 'LIC-MUL-10021', licenceExpiry: '2027-06-30', joining: '2024-03-01', guarantor: 'Abdul Rehman (brother)' },
  { vehicleId: 'R-02', name: 'Bilal Hussain', phone: '0302-7812345', cnic: '36302-7812345-2', licence: 'LIC-MUL-10022', licenceExpiry: '2027-03-15', joining: '2024-05-12', guarantor: 'Ghulam Hussain (father)' },
  { vehicleId: 'R-03', name: 'Imran Yousuf', phone: '0303-9034567', cnic: '36302-9034567-3', licence: 'LIC-MUL-10023', licenceExpiry: '2026-12-28', joining: '2024-07-20', guarantor: 'Muhammad Yousuf (father)' },
  { vehicleId: 'R-04', name: 'Nadeem Akhtar', phone: '0304-1256789', cnic: '36302-1256789-4', licence: 'LIC-MUL-10024', licenceExpiry: '2027-09-10', joining: '2024-09-05', guarantor: 'Akhtar Ali (father)' },
  { vehicleId: 'R-05', name: 'Saleem Raza', phone: '0305-3478901', cnic: '36302-3478901-5', licence: 'LIC-MUL-10025', licenceExpiry: '2027-01-25', joining: '2025-01-15', guarantor: 'Raza Hussain (brother)' },
  { vehicleId: 'R-06', name: 'Ghulam Abbas', phone: '0306-5690123', cnic: '36302-5690123-6', licence: 'LIC-MUL-10026', licenceExpiry: '2027-11-05', joining: '2025-02-10', guarantor: 'Abbas Ali (uncle)' },
  { vehicleId: 'R-07', name: 'Shafiq Ahmed', phone: '0307-7812345', cnic: '36302-7812345-7', licence: 'LIC-MUL-10027', licenceExpiry: '2027-04-18', joining: '2025-04-22', guarantor: 'Ahmed Raza (brother)' },
  { vehicleId: 'R-08', name: 'Rashid Mehmood', phone: '0308-9034567', cnic: '36302-9034567-8', licence: 'LIC-MUL-10028', licenceExpiry: '2027-08-30', joining: '2025-06-08', guarantor: 'Mehmood Akhtar (father)' },
  { vehicleId: 'R-09', name: 'Tariq Aziz', phone: '0309-1256789', cnic: '36302-1256789-9', licence: 'LIC-MUL-10029', licenceExpiry: '2027-02-14', joining: '2025-08-19', guarantor: 'Aziz Ahmed (father)' },
  { vehicleId: 'M-01', name: 'Allah Ditta', phone: '0310-3478901', cnic: '36302-3478901-0', licence: 'LIC-MUL-20011', licenceExpiry: '2027-05-20', joining: '2024-04-01', guarantor: 'Muhammad Ditta (brother)' },
  { vehicleId: 'M-02', name: 'Muhammad Hussain', phone: '0311-5690123', cnic: '36302-5690123-1', licence: 'LIC-MUL-20012', licenceExpiry: '2027-10-12', joining: '2024-06-15', guarantor: 'Hussain Ahmed (father)' },
];

const VEHICLE_DEFS = [
  { id: 'R-01', type: 'Rickshaw', reg: 'MUL-19-4521', rate: 1000, status: 'On Road' },
  { id: 'R-02', type: 'Rickshaw', reg: 'MUL-19-7812', rate: 1000, status: 'On Road' },
  { id: 'R-03', type: 'Rickshaw', reg: 'MUL-20-9034', rate: 1000, status: 'On Road', documents: [{ type: 'Fitness Certificate', expiry: '2026-12-20' }, { type: 'Registration', expiry: '2027-06-30' }] },
  { id: 'R-04', type: 'Rickshaw', reg: 'MUL-20-1256', rate: 1000, status: 'On Road' },
  { id: 'R-05', type: 'Rickshaw', reg: 'MUL-21-3478', rate: 1000, status: 'On Road' },
  { id: 'R-06', type: 'Rickshaw', reg: 'MUL-21-5690', rate: 1000, status: 'On Road' },
  { id: 'R-07', type: 'Rickshaw', reg: 'MUL-22-7812', rate: 1000, status: 'In Workshop' },
  { id: 'R-08', type: 'Rickshaw', reg: 'MUL-22-9034', rate: 1000, status: 'On Road' },
  { id: 'R-09', type: 'Rickshaw', reg: 'MUL-23-1256', rate: 1000, status: 'On Road' },
  { id: 'M-01', type: 'Mazda', reg: 'MUL-18-3478', rate: 2500, status: 'On Road', documents: [{ type: 'Route Permit', expiry: '2026-12-15' }, { type: 'Registration', expiry: '2027-05-31' }] },
  { id: 'M-02', type: 'Mazda', reg: 'MUL-18-5690', rate: 2500, status: 'On Road', documents: [{ type: 'Insurance', expiry: '2027-01-10' }, { type: 'Fitness Certificate', expiry: '2027-03-20' }] },
];

const DEFAULT_DOCS = [
  { type: 'Fitness Certificate', expiry: '2027-04-30' },
  { type: 'Registration', expiry: '2027-08-31' },
];

export function buildSeed() {
  const settings = {
    fleetName: 'Shahzaman Fleet Services',
    owner: 'Shahzaman Iqbal',
    phone: '0300-1234567',
    whatsapp: '0300-1234567',
    address: 'Hassan Abad Gate No 1, Khanewal Road, Multan',
    rates: { rickshaw: 1000, mazda: 2500 },
    groqKey: '',
  };

  const vehicles = VEHICLE_DEFS.map((v) => ({
    ...v,
    documents: v.documents || DEFAULT_DOCS.map((d) => ({ ...d })),
    archived: false,
  }));

  const drivers = DRIVER_DEFS.map((d, i) => ({
    id: `d${i + 1}`,
    ...d,
    archived: false,
  }));
  const driverIdByVehicle = {};
  drivers.forEach((d) => { driverIdByVehicle[d.vehicleId] = d.id; });

  // Collections: one row per vehicle per due day in November 2026.
  const collections = [];
  for (const v of vehicles) {
    const spec = COLLECTION_SPEC[v.id];
    for (let day = 1; day <= 30; day++) {
      if ((spec.workshop || []).includes(day)) continue; // no theka due in workshop
      const due = v.rate;
      let received = due;
      if (spec.missed.includes(day)) received = 0;
      else if (spec.partial[day] != null) received = spec.partial[day];
      const status = received === 0 ? 'Missed' : received < due ? 'Partial' : 'Paid';
      collections.push({
        id: `col-${v.id}-d${day}`,
        vehicleId: v.id,
        driverId: driverIdByVehicle[v.id],
        date: NOV(day),
        due,
        received,
        status,
        note: status === 'Missed' ? 'Driver did not pay' : status === 'Partial' ? 'Part payment received' : '',
      });
    }
  }

  const advances = [
    { id: 'adv1', driverId: driverIdByVehicle['R-01'], date: '2026-11-02', amount: 20000, reason: 'Family emergency', deductionPerDay: 500, recovered: 5000 },
    { id: 'adv2', driverId: driverIdByVehicle['R-02'], date: '2026-11-04', amount: 12000, reason: 'House rent', deductionPerDay: 400, recovered: 4000 },
  ];

  const maintenance = [
    { id: 'mt1', vehicleId: 'R-07', date: '2026-11-10', from: '2026-11-10', to: '2026-11-15', job: 'Engine overhaul', cost: 25000, mechanic: 'Ustad Bashir', status: 'Done', note: 'Full engine overhaul — vehicle in workshop 6 days' },
    { id: 'mt2', vehicleId: 'R-04', date: '2026-11-06', from: '2026-11-06', to: '2026-11-06', job: 'Tyre replacement', cost: 8000, mechanic: 'Ustad Bashir', status: 'Done', note: 'Rear tyre replaced' },
    { id: 'mt3', vehicleId: 'R-06', date: '2026-11-14', from: '2026-11-14', to: '2026-11-14', job: 'Body work', cost: 5000, mechanic: 'Ustad Bashir', status: 'Done', note: 'Dent + paint on body' },
    { id: 'mt4', vehicleId: 'M-01', date: '2026-11-09', from: '2026-11-09', to: '2026-11-09', job: 'Service', cost: 6500, mechanic: 'Ustad Bashir', status: 'Done', note: 'Oil + filter service' },
    { id: 'mt5', vehicleId: 'M-02', date: '2026-11-18', from: '2026-11-18', to: '2026-11-18', job: 'Tyre replacement', cost: 4000, mechanic: 'Ustad Bashir', status: 'Done', note: 'Front tyre replaced' },
  ];

  const fuel = [
    { id: 'fu1', vehicleId: 'M-01', date: '2026-11-03', litres: 80, ratePerLitre: 275, amount: 22000, note: 'Owner-supplied diesel' },
    { id: 'fu2', vehicleId: 'M-01', date: '2026-11-21', litres: 40, ratePerLitre: 250, amount: 10000, note: 'Owner-supplied diesel' },
    { id: 'fu3', vehicleId: 'M-02', date: '2026-11-05', litres: 100, ratePerLitre: 280, amount: 28000, note: 'Owner-supplied diesel' },
  ];

  const expenses = [
    { id: 'ex1', date: '2026-11-01', category: 'Workshop Rent', amount: 15000, note: 'November workshop rent' },
    { id: 'ex2', date: '2026-11-30', category: 'Staff Wages', amount: 20000, note: 'November staff wages' },
  ];

  const challans = [
    { id: 'ch1', vehicleId: 'R-06', date: '2026-11-12', reason: 'Wrong parking', amount: 500, status: 'Pending', note: 'Traffic police challan' },
    { id: 'ch2', vehicleId: 'M-02', date: '2026-11-16', reason: 'Overloading', amount: 2000, status: 'Pending', note: 'Highway police challan' },
  ];

  const staff = [
    { id: 'st1', name: 'Munshi Abdul Rehman', role: 'Munshi' },
    { id: 'st2', name: 'Mechanic Ustad Bashir', role: 'Mechanic' },
  ];

  // Attendance for November 2026.
  // Munshi present 26/30 (absent 8, 15, 22, 29 — Sundays).
  // Mechanic present 24/30 (absent 1, 8, 15, 22, 29 + 10 Nov).
  const attendance = [];
  const munshiAbsent = new Set([8, 15, 22, 29]);
  const mechanicAbsent = new Set([1, 8, 10, 15, 22, 29]);
  for (let day = 1; day <= 30; day++) {
    attendance.push({ id: `at-mun-${day}`, staffId: 'st1', date: NOV(day), status: munshiAbsent.has(day) ? 'Absent' : 'Present', markedBy: 'owner' });
    attendance.push({ id: `at-mec-${day}`, staffId: 'st2', date: NOV(day), status: mechanicAbsent.has(day) ? 'Absent' : 'Present', markedBy: 'owner' });
  }

  const reminders = [
    { id: 'rm1', driverId: driverIdByVehicle['M-02'], type: 'Theka due', done: false, text: 'M-02 Muhammad Hussain owes Rs 22,000 theka for November — the highest outstanding in the fleet.' },
    { id: 'rm2', driverId: driverIdByVehicle['M-01'], type: 'Theka due', done: false, text: 'M-01 Allah Ditta owes Rs 18,000 theka for November.' },
    { id: 'rm3', driverId: driverIdByVehicle['R-06'], type: 'Theka due', done: false, text: 'R-06 Ghulam Abbas owes Rs 8,000 theka for November (8 missed days).' },
    { id: 'rm4', driverId: driverIdByVehicle['M-01'], type: 'Document', done: false, text: 'M-01 route permit expires 15 Dec 2026 — renew within 5 days.' },
    { id: 'rm5', driverId: driverIdByVehicle['R-03'], type: 'Document', done: false, text: 'R-03 fitness certificate expires 20 Dec 2026 — renew within 10 days.' },
    { id: 'rm6', driverId: driverIdByVehicle['M-02'], type: 'Challan', done: false, text: 'M-02 overloading challan Rs 2,000 (16 Nov) is still pending — pay before it grows.' },
  ];

  return {
    settings,
    vehicles,
    drivers,
    collections,
    advances,
    maintenance,
    fuel,
    expenses,
    challans,
    staff,
    attendance,
    reminders,
  };
}

// ---------------------------------------------------------------- persistence
export function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* corrupted storage -> reseed */ }
  const seed = buildSeed();
  try { localStorage.setItem(STORE_KEY, JSON.stringify(seed)); } catch { /* ignore */ }
  return seed;
}

export function saveStore(store) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* ignore */ }
}

// ---------------------------------------------------------------- lookups
export const vehicleById = (s, id) => s.vehicles.find((v) => v.id === id);
export const driverById = (s, id) => s.drivers.find((d) => d.id === id);
export const driverByVehicle = (s, vehicleId) => s.drivers.find((d) => d.vehicleId === vehicleId);
export const staffById = (s, id) => s.staff.find((x) => x.id === id);

// ---------------------------------------------------------------- per-vehicle math (all derived from seed rows)
export const vehicleDue = (s, vehicleId) =>
  s.collections.filter((c) => c.vehicleId === vehicleId).reduce((a, c) => a + c.due, 0);
export const vehicleCollected = (s, vehicleId) =>
  s.collections.filter((c) => c.vehicleId === vehicleId).reduce((a, c) => a + c.received, 0);
export const vehicleOutstanding = (s, vehicleId) =>
  vehicleDue(s, vehicleId) - vehicleCollected(s, vehicleId);
export const vehicleMaintenance = (s, vehicleId) =>
  s.maintenance.filter((m) => m.vehicleId === vehicleId && m.status !== 'Cancelled').reduce((a, m) => a + m.cost, 0);
export const vehicleFuel = (s, vehicleId) =>
  s.fuel.filter((f) => f.vehicleId === vehicleId).reduce((a, f) => a + f.amount, 0);
export const vehicleProfit = (s, vehicleId) =>
  vehicleCollected(s, vehicleId) - vehicleMaintenance(s, vehicleId) - vehicleFuel(s, vehicleId);

// ---------------------------------------------------------------- driver math
export function driverTotals(s, driverId) {
  const driver = driverById(s, driverId);
  if (!driver) return { due: 0, collected: 0, outstanding: 0, advanceOutstanding: 0, missedDays: 0 };
  const due = vehicleDue(s, driver.vehicleId);
  const collected = vehicleCollected(s, driver.vehicleId);
  const advanceOutstanding = s.advances
    .filter((a) => a.driverId === driverId)
    .reduce((a, x) => a + (x.amount - x.recovered), 0);
  const missedDays = s.collections.filter((c) => c.driverId === driverId && c.status === 'Missed').length;
  return { due, collected, outstanding: due - collected, advanceOutstanding, missedDays };
}

export const driverAdvanceOutstanding = (s, driverId) =>
  s.advances.filter((a) => a.driverId === driverId).reduce((a, x) => a + (x.amount - x.recovered), 0);

// ---------------------------------------------------------------- fleet totals
export function fleetTotals(s) {
  const due = s.collections.reduce((a, c) => a + c.due, 0);
  const collected = s.collections.reduce((a, c) => a + c.received, 0);
  const maintenance = s.maintenance.filter((m) => m.status !== 'Cancelled').reduce((a, m) => a + m.cost, 0);
  const fuel = s.fuel.reduce((a, f) => a + f.amount, 0);
  const expenses = s.expenses.reduce((a, e) => a + e.amount, 0);
  const advancesGiven = s.advances.reduce((a, x) => a + x.amount, 0);
  const advancesRecovered = s.advances.reduce((a, x) => a + x.recovered, 0);
  const challansPending = s.challans.filter((c) => c.status === 'Pending').reduce((a, c) => a + c.amount, 0);
  // Downtime loss: workshop days x daily rate, from maintenance jobs with a date range.
  let downtimeLoss = 0;
  for (const m of s.maintenance) {
    if (m.status === 'Cancelled' || !m.from || !m.to) continue;
    const days = dayDiff(m.from, m.to) + 1;
    const v = vehicleById(s, m.vehicleId);
    if (v && days > 1) downtimeLoss += days * v.rate;
  }
  const profit = (collected - maintenance - fuel) - expenses;
  return {
    due, collected, outstanding: due - collected,
    maintenance, fuel, expenses, profit,
    advancesGiven, advancesRecovered, advancesOutstanding: advancesGiven - advancesRecovered,
    challansPending, downtimeLoss,
  };
}

// ---------------------------------------------------------------- ageing
// Outstanding Rs by shortfall age in days, measured to 2026-12-10.
export function ageingBuckets(s) {
  const out = { d0_7: 0, d8_15: 0, d16plus: 0 };
  const today = todayISO();
  for (const c of s.collections) {
    const shortfall = c.due - c.received;
    if (shortfall <= 0) continue;
    const age = dayDiff(c.date, today);
    if (age <= 7) out.d0_7 += shortfall;
    else if (age <= 15) out.d8_15 += shortfall;
    else out.d16plus += shortfall;
  }
  return out;
}

// ---------------------------------------------------------------- workshop conflict
// Returns the conflicting maintenance/workshop job for the same vehicle on
// the given date (job covers the date via its from/to range, or its date),
// or null when free.
export function checkWorkshopConflict(s, vehicleId, date) {
  for (const m of s.maintenance) {
    if (m.vehicleId !== vehicleId || m.status === 'Cancelled') continue;
    const from = m.from || m.date;
    const to = m.to || m.date;
    if (date >= from && date <= to) return m;
  }
  return null;
}

// ---------------------------------------------------------------- documents
export function expiringDocuments(s, withinDays = 14) {
  const out = [];
  const today = todayISO();
  for (const v of s.vehicles) {
    if (v.archived) continue;
    for (const d of v.documents || []) {
      const daysLeft = dayDiff(today, d.expiry);
      if (daysLeft >= 0 && daysLeft <= withinDays) {
        out.push({ vehicleId: v.id, driver: driverByVehicle(s, v.id), type: d.type, expiry: d.expiry, daysLeft });
      }
    }
  }
  return out.sort((a, b) => a.daysLeft - b.daysLeft);
}

// ---------------------------------------------------------------- offline chat
// Answers from LIVE store data with real figures. Never invents numbers.
export function answerOffline(s, question) {
  const q = (question || '').toLowerCase();
  const t = fleetTotals(s);
  const fmt = fmtPKR;
  const topDefaulters = [...s.drivers]
    .filter((d) => !d.archived)
    .map((d) => ({ driver: d, out: vehicleOutstanding(s, d.vehicleId) }))
    .filter((x) => x.out > 0)
    .sort((a, b) => b.out - a.out);

  const has = (...words) => words.some((w) => q.includes(w));

  if (has('owe', 'outstanding', 'due', 'unpaid', 'defaulter', 'pending theka', 'not paid')) {
    if (topDefaulters.length === 0) return `No theka is outstanding. Total due for November 2026 was ${fmt(t.due)} and all of it has been collected.`;
    const lines = topDefaulters.map((x) => `${x.driver.vehicleId} ${x.driver.name}: ${fmt(x.out)}`).join('; ');
    return `Total outstanding theka is ${fmt(t.outstanding)} out of ${fmt(t.due)} due for November 2026. Collected so far: ${fmt(t.collected)}. Defaulters: ${lines}.`;
  }
  if (has('profit', 'earned', 'earn', 'nafa', 'income', 'made')) {
    const ranked = [...s.vehicles].filter((v) => !v.archived)
      .map((v) => ({ v, p: vehicleProfit(s, v.id) })).sort((a, b) => b.p - a.p);
    const best = ranked.filter((x) => x.p === ranked[0].p);
    const worst = ranked[ranked.length - 1];
    const bestLine = `Top earner${best.length > 1 ? 's' : ''}: ${best.map((x) => `${x.v.id} (${driverByVehicle(s, x.v.id)?.name || ''})`).join(', ')} with ${fmt(ranked[0].p)} each.`;
    return `Fleet profit for November 2026 is ${fmt(t.profit)} (collected ${fmt(t.collected)} minus maintenance ${fmt(t.maintenance)}, fuel ${fmt(t.fuel)} and expenses ${fmt(t.expenses)}). ${bestLine} Worst vehicle: ${worst.v.id} (${driverByVehicle(s, worst.v.id)?.name || ''}) with ${fmt(worst.p)}.`;
  }
  if (has('workshop', 'maintenance', 'repair', 'engine', 'mechanic')) {
    const jobs = s.maintenance.filter((m) => m.status !== 'Cancelled');
    const inWorkshop = s.vehicles.filter((v) => v.status === 'In Workshop');
    const jobLines = jobs.map((m) => `${m.vehicleId} ${m.job} ${fmt(m.cost)} on ${fmtDate(m.date)} (${m.mechanic})`).join('; ');
    return `Maintenance total for November 2026 is ${fmt(t.maintenance)} across ${jobs.length} jobs. ${inWorkshop.length ? `Currently in workshop: ${inWorkshop.map((v) => `${v.id} (${driverByVehicle(s, v.id)?.name || ''})`).join(', ')}.` : 'No vehicle is in the workshop right now.'} Jobs: ${jobLines}. Downtime loss so far: ${fmt(t.downtimeLoss)}.`;
  }
  if (has('advance', 'udhar', 'loan')) {
    const rows = s.advances.map((a) => {
      const d = driverById(s, a.driverId);
      return `${d?.name || ''} (${d?.vehicleId || ''}): given ${fmt(a.amount)} on ${fmtDate(a.date)} for ${a.reason}, recovered ${fmt(a.recovered)}, outstanding ${fmt(a.amount - a.recovered)} (deduction ${fmt(a.deductionPerDay)}/day)`;
    }).join('; ');
    return `Advances given: ${fmt(t.advancesGiven)}, recovered: ${fmt(t.advancesRecovered)}, outstanding: ${fmt(t.advancesOutstanding)}. ${rows}.`;
  }
  if (has('fuel', 'diesel', 'petrol')) {
    const lines = s.fuel.map((f) => `${f.vehicleId}: ${f.litres} L @ ${fmt(f.ratePerLitre)} = ${fmt(f.amount)} on ${fmtDate(f.date)}`).join('; ');
    return `Owner-supplied diesel total for November 2026 is ${fmt(t.fuel)}. ${lines}.`;
  }
  if (has('challan', 'fine', 'traffic')) {
    const pending = s.challans.filter((c) => c.status === 'Pending');
    if (!pending.length) return 'No challans are pending.';
    const lines = pending.map((c) => `${c.vehicleId} ${c.reason} ${fmt(c.amount)} on ${fmtDate(c.date)}`).join('; ');
    return `Pending challans total ${fmt(t.challansPending)}: ${lines}.`;
  }
  if (has('document', 'fitness', 'permit', 'insurance', 'expir')) {
    const docs = expiringDocuments(s, 30);
    if (!docs.length) return 'No vehicle document expires within the next 30 days.';
    const lines = docs.map((d) => `${d.vehicleId} ${d.type} expires ${fmtDate(d.expiry)} (in ${d.daysLeft} days)`).join('; ');
    return `Documents expiring soon: ${lines}.`;
  }
  if (has('collect', 'collected', 'cash')) {
    return `Collected for November 2026: ${fmt(t.collected)} out of ${fmt(t.due)} due. Outstanding: ${fmt(t.outstanding)}.`;
  }
  if (has('top defaulter', 'worst driver', 'biggest')) {
    const top = topDefaulters[0];
    return top
      ? `Top defaulter: ${top.driver.vehicleId} ${top.driver.name} owes ${fmt(top.out)}. Second: ${topDefaulters[1] ? `${topDefaulters[1].driver.vehicleId} ${topDefaulters[1].driver.name} owes ${fmt(topDefaulters[1].out)}` : 'none'}.`
      : 'No driver owes anything.';
  }
  return `November 2026 fleet summary: due ${fmt(t.due)}, collected ${fmt(t.collected)}, outstanding ${fmt(t.outstanding)}, profit ${fmt(t.profit)}, maintenance ${fmt(t.maintenance)}, fuel ${fmt(t.fuel)}, advances outstanding ${fmt(t.advancesOutstanding)}, pending challans ${fmt(t.challansPending)}. Ask me about outstanding theka, profit, workshop, advances, fuel, challans or documents.`;
}

// ---------------------------------------------------------------- Groq chat
// POSTs to Groq (openai/gpt-oss-120b). Throws on non-OK so the UI falls back
// to answerOffline. The API key lives only in Settings (never in code).
export async function askGroq(apiKey, question, contextSummary) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'openai/gpt-oss-120b',
      messages: [
        { role: 'system', content: 'You are the fleet assistant for Shahzaman Fleet Services, a rickshaw and Mazda theka fleet in Multan. Answer in short plain English using ONLY the fleet figures given in the context. Reply with JSON only: {"answer": "..."}.' },
        { role: 'user', content: `Fleet context:\n${contextSummary}\n\nQuestion: ${question}` },
      ],
      temperature: 0,
      max_tokens: 300,
      response_format: { type: 'json_object' },
    }),
  });
  if (!res.ok) throw new Error(`Groq request failed (${res.status})`);
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content || '';
  try {
    const parsed = JSON.parse(content);
    if (parsed && typeof parsed.answer === 'string' && parsed.answer.trim()) return parsed.answer.trim();
  } catch { /* fall through to raw content */ }
  if (content.trim()) return content.trim();
  throw new Error('Groq returned an empty answer');
}
