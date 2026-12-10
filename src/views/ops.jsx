// Operations views: Dashboard, Fleet, Drivers, Collections, Advances.
import React, { useMemo, useState } from 'react';
import {
  fmtPKR, fmtDate, todayISO, dayDiff, vehicleById, driverById, driverByVehicle,
  vehicleDue, vehicleCollected, vehicleOutstanding, vehicleMaintenance, vehicleFuel,
  vehicleProfit, fleetTotals, driverTotals, ageingBuckets, expiringDocuments,
  checkWorkshopConflict, uid,
} from '../lib/data.js';
import { Card, CardHead, Btn, Badge, statusTone, Field, inputCls, Modal, ConfirmModal, TableWrap, Th, Td } from '../components/ui.jsx';

// Small helper: a form submit button with double-submit protection.
export function SaveBtn({ saving, label = 'Save' }) {
  return <Btn type="submit" disabled={saving}>{saving ? 'Saving...' : label}</Btn>;
}

const NOV_DAYS = Array.from({ length: 30 }, (_, i) => i + 1);

// ---------------------------------------------------------------- Dashboard
export function Dashboard({ s, go, role, driverId }) {
  const t = fleetTotals(s);
  const ageing = ageingBuckets(s);
  const docs = expiringDocuments(s, 14);
  const inWorkshop = s.vehicles.filter((v) => v.status === 'In Workshop' && !v.archived);
  const today = todayISO();
  const todayDue = s.collections.filter((c) => c.date === '2026-11-30').reduce((a, c) => a + c.due, 0);
  const todayCollected = s.collections.filter((c) => c.date === '2026-11-30').reduce((a, c) => a + c.received, 0);

  // Driver role: only their own card.
  if (role === 'driver' && driverId) {
    const d = driverById(s, driverId);
    const dt = driverTotals(s, driverId);
    return (
      <div className="space-y-4">
        <Card className="p-5">
          <h2 className="text-lg font-bold">Welcome, {d?.name}</h2>
          <p className="text-sm text-[#78716c]">Vehicle {d?.vehicleId} · {vehicleById(s, d?.vehicleId)?.reg} · Daily theka {fmtPKR(vehicleById(s, d?.vehicleId)?.rate || 0)}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="November due" value={fmtPKR(dt.due)} />
            <Stat label="You paid" value={fmtPKR(dt.collected)} tone="green" />
            <Stat label="You still owe" value={fmtPKR(dt.outstanding)} tone="red" />
            <Stat label="Advance outstanding" value={fmtPKR(dt.advanceOutstanding)} tone="amber" />
          </div>
          <p className="mt-3 text-sm text-[#78716c]">Missed days this month: <b>{dt.missedDays}</b>. Pay your theka daily to avoid reminders.</p>
        </Card>
      </div>
    );
  }

  const defaulters = [...s.drivers]
    .filter((d) => !d.archived)
    .map((d) => ({ driver: d, out: vehicleOutstanding(s, d.vehicleId) }))
    .filter((x) => x.out > 0)
    .sort((a, b) => b.out - a.out);
  const perVehicle = [...s.vehicles].filter((v) => !v.archived)
    .map((v) => ({ v, profit: vehicleProfit(s, v.id), collected: vehicleCollected(s, v.id) }))
    .sort((a, b) => a.profit - b.profit);

  const stats = [
    { label: 'November due', value: fmtPKR(t.due), sub: '11 vehicles · 30 days' },
    { label: 'Collected', value: fmtPKR(t.collected), sub: `${((t.collected / t.due) * 100).toFixed(1)}% of due` },
    { label: 'Outstanding', value: fmtPKR(t.outstanding), sub: `${defaulters.length} drivers owe` },
    { label: 'Fleet profit', value: fmtPKR(t.profit), sub: `After maintenance, fuel, expenses` },
    { label: 'Maintenance', value: fmtPKR(t.maintenance), sub: '5 jobs in November' },
    { label: 'Fuel (owner diesel)', value: fmtPKR(t.fuel), sub: 'Mazdas only' },
    { label: 'Advances outstanding', value: fmtPKR(t.advancesOutstanding), sub: `Given ${fmtPKR(t.advancesGiven)} · recovered ${fmtPKR(t.advancesRecovered)}` },
    { label: 'Pending challans', value: fmtPKR(t.challansPending), sub: '2 challans unpaid' },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((st) => (
          <Card key={st.label} className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#a8a29e]">{st.label}</p>
            <p className="mt-1 text-xl font-bold text-[#c2410c]">{st.value}</p>
            <p className="mt-0.5 text-xs text-[#a8a29e]">{st.sub}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHead title="Today — 30 Nov 2026" sub="Last day of the November theka month" right={<Btn variant="ghost" onClick={() => go('collections')}>Collections</Btn>} />
          <div className="p-4 text-sm">
            <p className="flex justify-between border-b border-[#fff1e6] py-2"><span>Due today</span><b>{fmtPKR(todayDue)}</b></p>
            <p className="flex justify-between border-b border-[#fff1e6] py-2"><span>Collected today</span><b className="text-[#166534]">{fmtPKR(todayCollected)}</b></p>
            <p className="flex justify-between py-2"><span>Still due today</span><b className="text-[#9b1c1c]">{fmtPKR(todayDue - todayCollected)}</b></p>
            <p className="pt-1 text-xs text-[#a8a29e]">As of {fmtDate(today)}: R-07 is in the workshop (engine overhaul, 10–15 Nov) and its theka is paused.</p>
          </div>
        </Card>
        <Card>
          <CardHead title="Top defaulters" sub="Outstanding theka, November 2026" right={<Btn variant="ghost" onClick={() => go('reminders')}>Remind them</Btn>} />
          <div className="p-4 text-sm">
            {defaulters.map((x) => (
              <p key={x.driver.id} className="flex flex-wrap justify-between gap-2 border-b border-[#fff1e6] py-2">
                <span><b>{x.driver.vehicleId}</b> {x.driver.name} <span className="text-[#a8a29e]">({x.driver.phone})</span></span>
                <span className="font-bold text-[#9b1c1c]">{fmtPKR(x.out)}</span>
              </p>
            ))}
            {defaulters.length === 0 && <p className="text-[#a8a29e]">No outstanding theka.</p>}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHead title="Workshop now" sub="Vehicles off the road" right={<Btn variant="ghost" onClick={() => go('maintenance')}>Maintenance</Btn>} />
          <div className="p-4 text-sm">
            {inWorkshop.length === 0 && <p className="text-[#a8a29e]">No vehicle is in the workshop right now.</p>}
            {inWorkshop.map((v) => {
              const job = s.maintenance.find((m) => m.vehicleId === v.id && m.status !== 'Cancelled' && m.from && m.to);
              return (
                <p key={v.id} className="border-b border-[#fff1e6] py-2">
                  <b>{v.id}</b> {driverByVehicle(s, v.id)?.name} — {job?.job || 'Workshop'} ({fmtDate(job?.from)} to {fmtDate(job?.to)}) · {fmtPKR(job?.cost || 0)} · downtime loss <b className="text-[#9b1c1c]">{fmtPKR(t.downtimeLoss)}</b>
                </p>
              );
            })}
          </div>
        </Card>
        <Card>
          <CardHead title="Documents expiring" sub="Within 14 days of 10 Dec 2026" right={<Btn variant="ghost" onClick={() => go('docs')}>Documents</Btn>} />
          <div className="p-4 text-sm">
            {docs.length === 0 && <p className="text-[#a8a29e]">No document expires in the next 14 days.</p>}
            {docs.map((d) => (
              <p key={d.vehicleId + d.type} className="flex flex-wrap justify-between gap-2 border-b border-[#fff1e6] py-2">
                <span><b>{d.vehicleId}</b> {d.type} — {d.driver?.name}</span>
                <span>Expires {fmtDate(d.expiry)} · <Badge tone={d.daysLeft <= 5 ? 'red' : 'amber'}>{d.daysLeft} days left</Badge></span>
              </p>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <CardHead title="Per-vehicle profit — November 2026" sub="Collected minus maintenance minus fuel · worst first" right={<Btn variant="ghost" onClick={() => go('pnl')}>Full P&L</Btn>} />
        <TableWrap>
          <thead><tr><Th>Vehicle</Th><Th>Driver</Th><Th>Collected</Th><Th>Maintenance</Th><Th>Fuel</Th><Th>Profit</Th></tr></thead>
          <tbody>
            {perVehicle.map(({ v, profit, collected }) => (
              <tr key={v.id}>
                <Td><b>{v.id}</b> <span className="text-[#a8a29e]">{v.reg}</span></Td>
                <Td>{driverByVehicle(s, v.id)?.name}</Td>
                <Td>{fmtPKR(collected)}</Td>
                <Td>{fmtPKR(vehicleMaintenance(s, v.id))}</Td>
                <Td>{fmtPKR(vehicleFuel(s, v.id))}</Td>
                <Td className={profit < 0 ? 'font-bold text-[#9b1c1c]' : 'font-bold text-[#166534]'}>{fmtPKR(profit)}{profit < 0 && ' (loss)'}</Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
        <p className="px-4 py-3 text-sm text-[#78716c]">Cash in month: collected {fmtPKR(t.collected)} · ageing of outstanding: 0–7 days {fmtPKR(ageing.d0_7)} · 8–15 days {fmtPKR(ageing.d8_15)} · 16+ days {fmtPKR(ageing.d16plus)}.</p>
      </Card>
    </div>
  );
}

function Stat({ label, value, tone }) {
  const color = tone === 'red' ? 'text-[#9b1c1c]' : tone === 'green' ? 'text-[#166534]' : tone === 'amber' ? 'text-[#92400e]' : 'text-[#c2410c]';
  return (
    <div className="rounded-lg border border-[#fde8d8] bg-white p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#a8a29e]">{label}</p>
      <p className={`mt-1 text-lg font-bold ${color}`}>{value}</p>
    </div>
  );
}

// ---------------------------------------------------------------- Fleet
export function Fleet({ s, save }) {
  const [editing, setEditing] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [saving, setSaving] = useState(false);

  const onSave = (form) => {
    if (saving) return;
    setSaving(true);
    const next = { ...s };
    if (form.id) {
      next.vehicles = next.vehicles.map((v) => v.id === form.id ? { ...v, ...form } : v);
    } else {
      next.vehicles = [...next.vehicles, { ...form, id: form.id || uid('V-'), archived: false, documents: form.documents || [] }];
    }
    save(next);
    setSaving(false);
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHead title="Fleet" sub={`${s.vehicles.filter((v) => !v.archived).length} active vehicles · 9 rickshaws + 2 Mazdas`} right={<Btn onClick={() => setEditing({ id: '', type: 'Rickshaw', reg: '', rate: 1000, status: 'On Road', documents: [] })}>+ Add Vehicle</Btn>} />
        <TableWrap>
          <thead><tr><Th>Vehicle</Th><Th>Type</Th><Th>Registration</Th><Th>Daily theka</Th><Th>Driver</Th><Th>Status</Th><Th>Documents</Th><Th></Th></tr></thead>
          <tbody>
            {s.vehicles.filter((v) => !v.archived).map((v) => (
              <tr key={v.id}>
                <Td><b>{v.id}</b></Td>
                <Td>{v.type}</Td>
                <Td>{v.reg}</Td>
                <Td>{fmtPKR(v.rate)}/day</Td>
                <Td>{driverByVehicle(s, v.id)?.name || '—'}</Td>
                <Td><Badge tone={statusTone(v.status)}>{v.status}</Badge></Td>
                <Td>{(v.documents || []).map((d) => {
                  const left = dayDiff(todayISO(), d.expiry);
                  return <span key={d.type} className="mr-1 block text-xs">{d.type} — {fmtDate(d.expiry)} {left >= 0 && left <= 14 && <Badge tone="red">{left}d left</Badge>}</span>;
                })}</Td>
                <Td className="whitespace-nowrap">
                  <Btn variant="ghost" onClick={() => setEditing({ ...v })}>Edit</Btn>
                  <Btn variant="ghost" onClick={() => setConfirmDel(v)}>Remove</Btn>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Card>
      {s.vehicles.some((v) => v.archived) && (
        <Card>
          <CardHead title="Archived vehicles" sub="Their ledger rows are kept as an archived statement" />
          <div className="p-4 text-sm">
            {s.vehicles.filter((v) => v.archived).map((v) => (
              <p key={v.id} className="py-1"><b>{v.id}</b> {v.reg} — due {fmtPKR(vehicleDue(s, v.id))} · collected {fmtPKR(vehicleCollected(s, v.id))} · outstanding {fmtPKR(vehicleOutstanding(s, v.id))}</p>
            ))}
          </div>
        </Card>
      )}
      {editing && <VehicleForm initial={editing} onSave={onSave} onClose={() => setEditing(null)} />}
      {confirmDel && (
        <ConfirmModal title={`Remove vehicle ${confirmDel.id}?`}
          body={`This archives ${confirmDel.id} (${confirmDel.reg}). Its driver, collections, maintenance and fuel rows stay in the ledger as an archived statement — nothing is wiped.`}
          confirmLabel="Yes, archive it"
          onConfirm={() => {
            const next = { ...s, vehicles: s.vehicles.map((v) => v.id === confirmDel.id ? { ...v, archived: true } : v) };
            save(next); setConfirmDel(null);
          }}
          onClose={() => setConfirmDel(null)} />
      )}
    </div>
  );
}

function VehicleForm({ initial, onSave, onClose }) {
  const isNew = !initial.id || !initial.reg;
  const [f, setF] = useState(initial);
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  return (
    <Modal title={isNew ? 'Add Vehicle' : `Edit Vehicle ${initial.id}`} onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (saving) return; setSaving(true); onSave(f); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Vehicle ID"><input className={inputCls} value={f.id} disabled={!isNew} onChange={(e) => set('id', e.target.value.toUpperCase())} placeholder="R-10" required /></Field>
          <Field label="Type">
            <select className={inputCls} value={f.type} onChange={(e) => { set('type', e.target.value); set('rate', e.target.value === 'Mazda' ? 2500 : 1000); }}>
              <option>Rickshaw</option><option>Mazda</option>
            </select>
          </Field>
          <Field label="Registration"><input className={inputCls} value={f.reg} onChange={(e) => set('reg', e.target.value)} placeholder="MUL-24-1234" required /></Field>
          <Field label="Daily theka (Rs)"><input type="number" min="0" className={inputCls} value={f.rate} onChange={(e) => set('rate', Number(e.target.value))} required /></Field>
          <Field label="Status">
            <select className={inputCls} value={f.status} onChange={(e) => set('status', e.target.value)}>
              <option>On Road</option><option>In Workshop</option>
            </select>
          </Field>
        </div>
        <p className="text-xs text-[#a8a29e]">Documents are managed from the Documents &amp; Challans page.</p>
        <div className="flex justify-end gap-2">
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <SaveBtn saving={saving} label={isNew ? 'Add Vehicle' : 'Save Changes'} />
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- Drivers
export function Drivers({ s, save }) {
  const [editing, setEditing] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [saving, setSaving] = useState(false);

  const onSave = (form) => {
    if (saving) return;
    setSaving(true);
    const next = { ...s };
    if (form.id) {
      next.drivers = next.drivers.map((d) => d.id === form.id ? { ...d, ...form } : d);
    } else {
      next.drivers = [...next.drivers, { ...form, id: uid('d'), archived: false }];
    }
    save(next);
    setSaving(false);
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHead title="Drivers" sub={`${s.drivers.filter((d) => !d.archived).length} active drivers`} right={<Btn onClick={() => setEditing({ id: '', vehicleId: 'R-01', name: '', phone: '', cnic: '', licence: '', licenceExpiry: '', joining: todayISO(), guarantor: '' })}>+ Add Driver</Btn>} />
        <TableWrap>
          <thead><tr><Th>Driver</Th><Th>Vehicle</Th><Th>Phone</Th><Th>CNIC</Th><Th>Licence (expiry)</Th><Th>Joining</Th><Th>Guarantor</Th><Th>Nov outstanding</Th><Th></Th></tr></thead>
          <tbody>
            {s.drivers.filter((d) => !d.archived).map((d) => {
              const out = vehicleOutstanding(s, d.vehicleId);
              const licLeft = d.licenceExpiry ? dayDiff(todayISO(), d.licenceExpiry) : null;
              return (
                <tr key={d.id}>
                  <Td><b>{d.name}</b></Td>
                  <Td>{d.vehicleId}</Td>
                  <Td>{d.phone}</Td>
                  <Td>{d.cnic}</Td>
                  <Td>{d.licence}<br /><span className="text-xs text-[#a8a29e]">{fmtDate(d.licenceExpiry)} {licLeft != null && licLeft <= 30 && <Badge tone="red">{licLeft}d left</Badge>}</span></Td>
                  <Td>{fmtDate(d.joining)}</Td>
                  <Td>{d.guarantor}</Td>
                  <Td className={out > 0 ? 'font-bold text-[#9b1c1c]' : ''}>{fmtPKR(out)}</Td>
                  <Td className="whitespace-nowrap">
                    <Btn variant="ghost" onClick={() => setEditing({ ...d })}>Edit</Btn>
                    <Btn variant="ghost" onClick={() => setConfirmDel(d)}>Remove</Btn>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
      </Card>
      {s.drivers.some((d) => d.archived) && (
        <Card>
          <CardHead title="Archived drivers" sub="Their ledger rows are kept as an archived statement" />
          <div className="p-4 text-sm">
            {s.drivers.filter((d) => d.archived).map((d) => (
              <p key={d.id} className="py-1"><b>{d.name}</b> ({d.vehicleId}) — due {fmtPKR(vehicleDue(s, d.vehicleId))} · collected {fmtPKR(vehicleCollected(s, d.vehicleId))} · outstanding {fmtPKR(vehicleOutstanding(s, d.vehicleId))} · advance outstanding {fmtPKR(driverTotals(s, d.id).advanceOutstanding)}</p>
            ))}
          </div>
        </Card>
      )}
      {editing && <DriverForm initial={editing} vehicles={s.vehicles} onSave={onSave} onClose={() => setEditing(null)} />}
      {confirmDel && (
        <ConfirmModal title={`Remove driver ${confirmDel.name}?`}
          body={`This archives ${confirmDel.name} (${confirmDel.vehicleId}). Their theka, advance and collection rows stay in the ledger as an archived statement — nothing is wiped.`}
          confirmLabel="Yes, archive it"
          onConfirm={() => {
            const next = { ...s, drivers: s.drivers.map((d) => d.id === confirmDel.id ? { ...d, archived: true } : d) };
            save(next); setConfirmDel(null);
          }}
          onClose={() => setConfirmDel(null)} />
      )}
    </div>
  );
}

function DriverForm({ initial, vehicles, onSave, onClose }) {
  const isNew = !initial.id;
  const [f, setF] = useState(initial);
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  return (
    <Modal title={isNew ? 'Add Driver' : `Edit Driver — ${initial.name}`} onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (saving) return; setSaving(true); onSave(f); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Full name"><input className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} required /></Field>
          <Field label="Vehicle">
            <select className={inputCls} value={f.vehicleId} onChange={(e) => set('vehicleId', e.target.value)}>
              {vehicles.filter((v) => !v.archived).map((v) => <option key={v.id} value={v.id}>{v.id} — {v.reg}</option>)}
            </select>
          </Field>
          <Field label="Phone"><input className={inputCls} value={f.phone} onChange={(e) => set('phone', e.target.value)} placeholder="0300-1234567" required /></Field>
          <Field label="CNIC"><input className={inputCls} value={f.cnic} onChange={(e) => set('cnic', e.target.value)} placeholder="36302-1234567-1" required /></Field>
          <Field label="Licence number"><input className={inputCls} value={f.licence} onChange={(e) => set('licence', e.target.value)} required /></Field>
          <Field label="Licence expiry"><input type="date" className={inputCls} value={f.licenceExpiry} onChange={(e) => set('licenceExpiry', e.target.value)} required /></Field>
          <Field label="Joining date"><input type="date" className={inputCls} value={f.joining} onChange={(e) => set('joining', e.target.value)} required /></Field>
          <Field label="Guarantor"><input className={inputCls} value={f.guarantor} onChange={(e) => set('guarantor', e.target.value)} required /></Field>
        </div>
        <div className="flex justify-end gap-2">
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <SaveBtn saving={saving} label={isNew ? 'Add Driver' : 'Save Changes'} />
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- Collections
export function Collections({ s, save, role, driverId }) {
  const [showForm, setShowForm] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [saving, setSaving] = useState(false);
  const [monthFilter, setMonthFilter] = useState('2026-11');

  const rows = useMemo(() => {
    let list = s.collections.filter((c) => c.date.startsWith(monthFilter));
    if (role === 'driver' && driverId) list = list.filter((c) => c.driverId === driverId);
    return [...list].sort((a, b) => b.date.localeCompare(a.date) || a.vehicleId.localeCompare(b.vehicleId));
  }, [s.collections, monthFilter, role, driverId]);

  const cellFor = (vehicleId, day) => {
    const row = s.collections.find((c) => c.vehicleId === vehicleId && c.date === `2026-11-${String(day).padStart(2, '0')}`);
    if (!row) return { cls: 'bg-[#f5f5f4] text-[#a8a29e]', label: '—' }; // workshop day, no theka due
    if (row.status === 'Paid') return { cls: 'bg-[#dcfce7] text-[#166534]', label: 'Paid' };
    if (row.status === 'Partial') return { cls: 'bg-[#fef3c7] text-[#92400e]', label: `Part ${fmtPKR(row.received)}` };
    return { cls: 'bg-[#fbe3e3] text-[#9b1c1c]', label: 'Missed' };
  };

  const onSave = (form) => {
    if (saving) return;
    setSaving(true);
    const due = vehicleById(s, form.vehicleId)?.rate || 0;
    const received = Number(form.received);
    const status = received === 0 ? 'Missed' : received < due ? 'Partial' : 'Paid';
    const existing = s.collections.find((c) => c.vehicleId === form.vehicleId && c.date === form.date);
    let next;
    if (existing) {
      next = { ...s, collections: s.collections.map((c) => c.id === existing.id ? { ...c, received, status, note: form.note || '' } : c) };
    } else {
      next = { ...s, collections: [...s.collections, { id: uid('col'), vehicleId: form.vehicleId, driverId: driverByVehicle(s, form.vehicleId)?.id || '', date: form.date, due, received, status, note: form.note || '' }] };
    }
    save(next);
    setSaving(false);
    setShowForm(false);
  };

  const drivers = role === 'driver' && driverId ? s.drivers.filter((d) => d.id === driverId) : s.drivers.filter((d) => !d.archived);

  return (
    <div className="space-y-4">
      <Card>
        <CardHead title="Monthly collection grid — November 2026" sub="Green paid · red missed · amber partial · grey = workshop (no theka due)" right={role !== 'driver' && <Btn onClick={() => setShowForm(true)}>+ Record Collection</Btn>} />
        <div className="overflow-x-auto p-4">
          <table className="w-full min-w-[900px] border-collapse text-center text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 bg-white px-2 py-2 text-left text-sm font-bold">Vehicle / Driver</th>
                {NOV_DAYS.map((d) => <th key={d} className="px-1 py-2 font-semibold text-[#78716c]">{d}</th>)}
                <th className="px-2 py-2 text-right text-sm font-bold">Total</th>
              </tr>
            </thead>
            <tbody>
              {drivers.map((d) => {
                const tot = s.collections.filter((c) => c.driverId === d.id && c.date.startsWith('2026-11')).reduce((a, c) => a + c.received, 0);
                const dueTot = s.collections.filter((c) => c.driverId === d.id && c.date.startsWith('2026-11')).reduce((a, c) => a + c.due, 0);
                return (
                  <tr key={d.id} className="border-t border-[#fff1e6]">
                    <td className="sticky left-0 bg-white px-2 py-1.5 text-left text-sm"><b>{d.vehicleId}</b> {d.name}</td>
                    {NOV_DAYS.map((day) => {
                      const cell = cellFor(d.vehicleId, day);
                      return <td key={day} className={`px-1 py-1.5 ${cell.cls}`}>{cell.label === 'Paid' ? '✓' : cell.label === 'Missed' ? '✕' : cell.label}</td>;
                    })}
                    <td className="px-2 py-1.5 text-right text-sm font-bold">{fmtPKR(tot)} <span className="font-normal text-[#a8a29e]">/ {fmtPKR(dueTot)}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHead title="Collection rows" sub="Edit or delete a single day's record" right={
          <select className="rounded-lg border border-[#e7e5e4] px-2 py-1.5 text-sm font-semibold" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
            <option value="2026-11">November 2026</option>
            <option value="2026-12">December 2026</option>
          </select>
        } />
        <TableWrap>
          <thead><tr><Th>Date</Th><Th>Vehicle</Th><Th>Driver</Th><Th>Due</Th><Th>Received</Th><Th>Status</Th><Th>Note</Th><Th></Th></tr></thead>
          <tbody>
            {rows.slice(0, 60).map((c) => (
              <tr key={c.id}>
                <Td>{fmtDate(c.date)}</Td>
                <Td><b>{c.vehicleId}</b></Td>
                <Td>{driverById(s, c.driverId)?.name}</Td>
                <Td>{fmtPKR(c.due)}</Td>
                <Td>{fmtPKR(c.received)}</Td>
                <Td><Badge tone={c.status === 'Paid' ? 'green' : c.status === 'Partial' ? 'amber' : 'red'}>{c.status}</Badge></Td>
                <Td>{c.note}</Td>
                <Td>{role !== 'driver' && <Btn variant="ghost" onClick={() => setConfirmDel(c)}>Delete</Btn>}</Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
        <p className="px-4 py-3 text-xs text-[#a8a29e]">Showing first 60 of {rows.length} rows for {monthFilter === '2026-11' ? 'November' : 'December'} 2026. Use the grid above for the full month view.</p>
      </Card>

      {showForm && <CollectionForm vehicles={s.vehicles} onSave={onSave} onClose={() => setShowForm(false)} />}
      {confirmDel && (
        <ConfirmModal title="Delete this collection row?"
          body={`Delete the ${fmtDate(confirmDel.date)} record for ${confirmDel.vehicleId} (${fmtPKR(confirmDel.received)} received)? The day becomes unpaid in the grid.`}
          confirmLabel="Yes, delete it"
          onConfirm={() => {
            save({ ...s, collections: s.collections.filter((c) => c.id !== confirmDel.id) });
            setConfirmDel(null);
          }}
          onClose={() => setConfirmDel(null)} />
      )}
    </div>
  );
}

function CollectionForm({ vehicles, onSave, onClose }) {
  const [f, setF] = useState({ vehicleId: 'R-01', date: '2026-11-30', received: 1000, note: '' });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const rate = vehicles.find((v) => v.id === f.vehicleId)?.rate || 0;
  return (
    <Modal title="Record Collection" onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (saving) return; setSaving(true); onSave(f); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Vehicle">
            <select className={inputCls} value={f.vehicleId} onChange={(e) => { set('vehicleId', e.target.value); const r = vehicles.find((v) => v.id === e.target.value)?.rate || 0; set('received', r); }}>
              {vehicles.filter((v) => !v.archived).map((v) => <option key={v.id} value={v.id}>{v.id} — {v.reg} ({fmtPKR(v.rate)}/day)</option>)}
            </select>
          </Field>
          <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => set('date', e.target.value)} required /></Field>
          <Field label="Daily theka due"><input className={inputCls} value={fmtPKR(rate)} disabled /></Field>
          <Field label="Amount received (Rs)"><input type="number" min="0" max={rate} className={inputCls} value={f.received} onChange={(e) => set('received', Number(e.target.value))} required /></Field>
          <Field label="Note"><input className={inputCls} value={f.note} onChange={(e) => set('note', e.target.value)} placeholder="e.g. Part payment" /></Field>
        </div>
        <div className="flex justify-end gap-2">
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <SaveBtn saving={saving} label="Record Collection" />
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- Advances
export function Advances({ s, save, role, driverId }) {
  const [showForm, setShowForm] = useState(false);
  const [recoverForm, setRecoverForm] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [saving, setSaving] = useState(false);

  const list = role === 'driver' && driverId ? s.advances.filter((a) => a.driverId === driverId) : s.advances;
  const t = fleetTotals(s);

  const onSave = (form) => {
    if (saving) return;
    setSaving(true);
    save({ ...s, advances: [...s.advances, { id: uid('adv'), ...form, recovered: 0 }] });
    setSaving(false);
    setShowForm(false);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4"><p className="text-xs font-semibold uppercase tracking-wide text-[#a8a29e]">Given</p><p className="mt-1 text-xl font-bold text-[#c2410c]">{fmtPKR(t.advancesGiven)}</p></Card>
        <Card className="p-4"><p className="text-xs font-semibold uppercase tracking-wide text-[#a8a29e]">Recovered</p><p className="mt-1 text-xl font-bold text-[#166534]">{fmtPKR(t.advancesRecovered)}</p></Card>
        <Card className="p-4"><p className="text-xs font-semibold uppercase tracking-wide text-[#a8a29e]">Outstanding</p><p className="mt-1 text-xl font-bold text-[#9b1c1c]">{fmtPKR(t.advancesOutstanding)}</p></Card>
      </div>
      <Card>
        <CardHead title="Advances" sub="Daily deduction is taken from the driver's theka" right={role !== 'driver' && <Btn onClick={() => setShowForm(true)}>+ Give Advance</Btn>} />
        <TableWrap>
          <thead><tr><Th>Date</Th><Th>Driver</Th><Th>Reason</Th><Th>Given</Th><Th>Deduction / day</Th><Th>Recovered</Th><Th>Balance</Th><Th></Th></tr></thead>
          <tbody>
            {list.map((a) => {
              const d = driverById(s, a.driverId);
              const balance = a.amount - a.recovered;
              return (
                <tr key={a.id}>
                  <Td>{fmtDate(a.date)}</Td>
                  <Td><b>{d?.name}</b> <span className="text-[#a8a29e]">({d?.vehicleId})</span></Td>
                  <Td>{a.reason}</Td>
                  <Td>{fmtPKR(a.amount)}</Td>
                  <Td>{fmtPKR(a.deductionPerDay)}</Td>
                  <Td>{fmtPKR(a.recovered)}</Td>
                  <Td className={balance > 0 ? 'font-bold text-[#9b1c1c]' : 'font-bold text-[#166534]'}>{fmtPKR(balance)}</Td>
                  <Td className="whitespace-nowrap">
                    {role !== 'driver' && balance > 0 && <Btn variant="ghost" onClick={() => setRecoverForm(a)}>Record Recovery</Btn>}
                    {role !== 'driver' && <Btn variant="ghost" onClick={() => setConfirmDel(a)}>Delete</Btn>}
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
      </Card>
      {showForm && <AdvanceForm drivers={s.drivers} onSave={onSave} onClose={() => setShowForm(false)} />}
      {recoverForm && <RecoveryForm advance={recoverForm} onSave={(amount) => {
        save({ ...s, advances: s.advances.map((a) => a.id === recoverForm.id ? { ...a, recovered: Math.min(a.amount, a.recovered + amount) } : a) });
        setRecoverForm(null);
      }} onClose={() => setRecoverForm(null)} />}
      {confirmDel && (
        <ConfirmModal title="Delete this advance?"
          body={`Delete the ${fmtPKR(confirmDel.amount)} advance for ${driverById(s, confirmDel.driverId)?.name} (${fmtDate(confirmDel.date)})? Recovered ${fmtPKR(confirmDel.recovered)} is also removed.`}
          confirmLabel="Yes, delete it"
          onConfirm={() => { save({ ...s, advances: s.advances.filter((a) => a.id !== confirmDel.id) }); setConfirmDel(null); }}
          onClose={() => setConfirmDel(null)} />
      )}
    </div>
  );
}

function AdvanceForm({ drivers, onSave, onClose }) {
  const [f, setF] = useState({ driverId: drivers[0]?.id || '', date: todayISO(), amount: 10000, reason: '', deductionPerDay: 500 });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  return (
    <Modal title="Give Advance" onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (saving) return; setSaving(true); onSave({ ...f, amount: Number(f.amount), deductionPerDay: Number(f.deductionPerDay) }); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Driver">
            <select className={inputCls} value={f.driverId} onChange={(e) => set('driverId', e.target.value)}>
              {drivers.filter((d) => !d.archived).map((d) => <option key={d.id} value={d.id}>{d.name} ({d.vehicleId})</option>)}
            </select>
          </Field>
          <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => set('date', e.target.value)} required /></Field>
          <Field label="Amount (Rs)"><input type="number" min="1" className={inputCls} value={f.amount} onChange={(e) => set('amount', e.target.value)} required /></Field>
          <Field label="Deduction per day (Rs)"><input type="number" min="0" className={inputCls} value={f.deductionPerDay} onChange={(e) => set('deductionPerDay', e.target.value)} required /></Field>
          <Field label="Reason"><input className={inputCls} value={f.reason} onChange={(e) => set('reason', e.target.value)} placeholder="e.g. Family emergency" required /></Field>
        </div>
        <div className="flex justify-end gap-2">
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <SaveBtn saving={saving} label="Give Advance" />
        </div>
      </form>
    </Modal>
  );
}

function RecoveryForm({ advance, onSave, onClose }) {
  const [amount, setAmount] = useState(advance.deductionPerDay);
  const [saving, setSaving] = useState(false);
  const balance = advance.amount - advance.recovered;
  return (
    <Modal title={`Record Recovery — ${fmtPKR(balance)} left`} onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (saving) return; setSaving(true); onSave(Math.min(Number(amount), balance)); }}>
        <Field label="Amount recovered today (Rs)" hint={`Daily deduction is ${fmtPKR(advance.deductionPerDay)}. Balance: ${fmtPKR(balance)}.`}>
          <input type="number" min="1" max={balance} className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </Field>
        <div className="flex justify-end gap-2">
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <SaveBtn saving={saving} label="Record Recovery" />
        </div>
      </form>
    </Modal>
  );
}
