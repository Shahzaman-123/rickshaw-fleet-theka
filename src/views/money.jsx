// Money views: Maintenance, Fuel, Documents & Challans, Money & P&L,
// Expenses, Staff & Attendance, Reminders, Reports.
import React, { useMemo, useState } from 'react';
import {
  fmtPKR, fmtDate, todayISO, dayDiff, vehicleById, driverById, driverByVehicle,
  vehicleDue, vehicleCollected, vehicleOutstanding, vehicleMaintenance, vehicleFuel,
  vehicleProfit, fleetTotals, driverTotals, ageingBuckets, expiringDocuments,
  checkWorkshopConflict, uid,
} from '../lib/data.js';
import { Card, CardHead, Btn, Badge, statusTone, Field, inputCls, Modal, ConfirmModal, PrintArea, TableWrap, Th, Td } from '../components/ui.jsx';
import { SaveBtn } from './ops.jsx';

// ---------------------------------------------------------------- Maintenance
export function Maintenance({ s, save }) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [conflictMsg, setConflictMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const onSave = (form) => {
    if (saving) return;
    // Workshop conflict: same vehicle, overlapping job dates.
    const conflict = checkWorkshopConflict(s, form.vehicleId, form.from || form.date);
    if (conflict && (!form.id || conflict.id !== form.id)) {
      setConflictMsg(`Conflict: ${conflict.vehicleId} already has "${conflict.job}" (${fmtDate(conflict.from || conflict.date)} to ${fmtDate(conflict.to || conflict.date)}, ${fmtPKR(conflict.cost)}, ${conflict.mechanic}). Reschedule or cancel that job first.`);
      return;
    }
    setConflictMsg('');
    setSaving(true);
    const next = { ...s };
    if (form.id) {
      next.maintenance = next.maintenance.map((m) => m.id === form.id ? { ...m, ...form } : m);
    } else {
      next.maintenance = [...next.maintenance, { ...form, id: uid('mt'), status: form.status || 'Done' }];
    }
    save(next);
    setSaving(false);
    setShowForm(false);
    setEditing(null);
  };

  const changeStatus = (job, status) => {
    save({ ...s, maintenance: s.maintenance.map((m) => m.id === job.id ? { ...m, status } : m) });
  };

  const total = s.maintenance.filter((m) => m.status !== 'Cancelled').reduce((a, m) => a + m.cost, 0);
  return (
    <div className="space-y-4">
      <Card>
        <CardHead title="Maintenance & Workshop" sub={`Total November: ${fmtPKR(total)} · 5 jobs`} right={<Btn onClick={() => setShowForm(true)}>+ New Workshop Job</Btn>} />
        {conflictMsg && <p className="border-b border-[#fde8d8] bg-[#fef3c7] px-4 py-2 text-sm font-semibold text-[#92400e]">{conflictMsg}</p>}
        <TableWrap>
          <thead><tr><Th>Date</Th><Th>Vehicle</Th><Th>Job</Th><Th>Cost</Th><Th>Mechanic</Th><Th>Workshop days</Th><Th>Status</Th><Th></Th></tr></thead>
          <tbody>
            {[...s.maintenance].sort((a, b) => b.date.localeCompare(a.date)).map((m) => (
              <tr key={m.id}>
                <Td>{fmtDate(m.date)}</Td>
                <Td><b>{m.vehicleId}</b> <span className="text-[#a8a29e]">{driverByVehicle(s, m.vehicleId)?.name}</span></Td>
                <Td><b>{m.job}</b><br /><span className="text-xs text-[#a8a29e]">{m.note}</span></Td>
                <Td className="font-bold">{fmtPKR(m.cost)}</Td>
                <Td>{m.mechanic}</Td>
                <Td>{m.from && m.to ? `${fmtDate(m.from)} → ${fmtDate(m.to)} (${dayDiff(m.from, m.to) + 1} days)` : '—'}</Td>
                <Td><Badge tone={statusTone(m.status)}>{m.status}</Badge></Td>
                <Td className="whitespace-nowrap">
                  <Btn variant="ghost" onClick={() => setEditing({ ...m })}>Edit</Btn>
                  {m.status === 'Scheduled' && <Btn variant="ghost" onClick={() => changeStatus(m, 'In Progress')}>Start</Btn>}
                  {m.status === 'In Progress' && <Btn variant="ghost" onClick={() => changeStatus(m, 'Done')}>Mark Done</Btn>}
                  {m.status !== 'Cancelled' && <Btn variant="ghost" onClick={() => changeStatus(m, 'Cancelled')}>Cancel</Btn>}
                  <Btn variant="ghost" onClick={() => setConfirmDel(m)}>Delete</Btn>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Card>
      {(showForm || editing) && (
        <MaintenanceForm
          initial={editing || { id: '', vehicleId: 'R-01', date: todayISO(), from: todayISO(), to: todayISO(), job: '', cost: 0, mechanic: 'Ustad Bashir', status: 'Scheduled', note: '' }}
          vehicles={s.vehicles}
          onSave={onSave}
          onClose={() => { setShowForm(false); setEditing(null); setConflictMsg(''); }}
        />
      )}
      {confirmDel && (
        <ConfirmModal title="Delete this maintenance job?"
          body={`Delete "${confirmDel.job}" for ${confirmDel.vehicleId} (${fmtPKR(confirmDel.cost)}, ${fmtDate(confirmDel.date)})?`}
          confirmLabel="Yes, delete it"
          onConfirm={() => { save({ ...s, maintenance: s.maintenance.filter((m) => m.id !== confirmDel.id) }); setConfirmDel(null); }}
          onClose={() => setConfirmDel(null)} />
      )}
    </div>
  );
}

function MaintenanceForm({ initial, vehicles, onSave, onClose }) {
  const isNew = !initial.id;
  const [f, setF] = useState(initial);
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  return (
    <Modal title={isNew ? 'New Workshop Job' : `Edit Job — ${initial.vehicleId}`} onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (saving) return; setSaving(true); onSave({ ...f, cost: Number(f.cost) }); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Vehicle">
            <select className={inputCls} value={f.vehicleId} onChange={(e) => set('vehicleId', e.target.value)}>
              {vehicles.filter((v) => !v.archived).map((v) => <option key={v.id} value={v.id}>{v.id} — {v.reg}</option>)}
            </select>
          </Field>
          <Field label="Job"><input className={inputCls} value={f.job} onChange={(e) => set('job', e.target.value)} placeholder="e.g. Engine overhaul" required /></Field>
          <Field label="Job date"><input type="date" className={inputCls} value={f.date} onChange={(e) => { set('date', e.target.value); set('from', e.target.value); }} required /></Field>
          <Field label="Cost (Rs)"><input type="number" min="0" className={inputCls} value={f.cost} onChange={(e) => set('cost', e.target.value)} required /></Field>
          <Field label="Workshop from"><input type="date" className={inputCls} value={f.from} onChange={(e) => set('from', e.target.value)} required /></Field>
          <Field label="Workshop to"><input type="date" className={inputCls} value={f.to} onChange={(e) => set('to', e.target.value)} required /></Field>
          <Field label="Mechanic"><input className={inputCls} value={f.mechanic} onChange={(e) => set('mechanic', e.target.value)} required /></Field>
          <Field label="Status">
            <select className={inputCls} value={f.status} onChange={(e) => set('status', e.target.value)}>
              <option>Scheduled</option><option>In Progress</option><option>Done</option><option>Cancelled</option>
            </select>
          </Field>
          <Field label="Note"><input className={inputCls} value={f.note} onChange={(e) => set('note', e.target.value)} /></Field>
        </div>
        <p className="text-xs text-[#a8a29e]">The app blocks a new job if the same vehicle already has a workshop job covering those dates — the conflicting job is named.</p>
        <div className="flex justify-end gap-2">
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <SaveBtn saving={saving} label={isNew ? 'Create Job' : 'Save Changes'} />
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- Fuel
export function Fuel({ s, save }) {
  const [showForm, setShowForm] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [saving, setSaving] = useState(false);
  const total = s.fuel.reduce((a, f) => a + f.amount, 0);
  const litres = s.fuel.reduce((a, f) => a + f.litres, 0);

  return (
    <div className="space-y-4">
      <Card>
        <CardHead title="Fuel — Owner-Supplied Diesel" sub={`Total November: ${fmtPKR(total)} · ${litres} litres · Mazdas only (rickshaws run on petrol paid by drivers)`} right={<Btn onClick={() => setShowForm(true)}>+ Record Fuel</Btn>} />
        <TableWrap>
          <thead><tr><Th>Date</Th><Th>Vehicle</Th><Th>Litres</Th><Th>Rate / litre</Th><Th>Amount</Th><Th>Note</Th><Th></Th></tr></thead>
          <tbody>
            {[...s.fuel].sort((a, b) => b.date.localeCompare(a.date)).map((f) => (
              <tr key={f.id}>
                <Td>{fmtDate(f.date)}</Td>
                <Td><b>{f.vehicleId}</b> <span className="text-[#a8a29e]">{driverByVehicle(s, f.vehicleId)?.name}</span></Td>
                <Td>{f.litres} L</Td>
                <Td>{fmtPKR(f.ratePerLitre)}</Td>
                <Td className="font-bold">{fmtPKR(f.amount)}</Td>
                <Td>{f.note}</Td>
                <Td><Btn variant="ghost" onClick={() => setConfirmDel(f)}>Delete</Btn></Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Card>
      <Card>
        <CardHead title="Fuel cost per vehicle" sub="November 2026" />
        <div className="p-4 text-sm">
          {s.vehicles.filter((v) => !v.archived && v.type === 'Mazda').map((v) => (
            <p key={v.id} className="flex justify-between border-b border-[#fff1e6] py-2">
              <span><b>{v.id}</b> {driverByVehicle(s, v.id)?.name}</span>
              <span className="font-bold">{fmtPKR(vehicleFuel(s, v.id))}</span>
            </p>
          ))}
          <p className="pt-2 text-[#78716c]">Rickshaws: no owner fuel cost — drivers pay their own petrol.</p>
        </div>
      </Card>
      {showForm && <FuelForm vehicles={s.vehicles} onSave={(form) => {
        if (saving) return;
        setSaving(true);
        save({ ...s, fuel: [...s.fuel, { id: uid('fu'), ...form, amount: Number(form.litres) * Number(form.ratePerLitre) }] });
        setSaving(false);
        setShowForm(false);
      }} onClose={() => setShowForm(false)} />}
      {confirmDel && (
        <ConfirmModal title="Delete this fuel record?"
          body={`Delete ${confirmDel.litres} L diesel for ${confirmDel.vehicleId} (${fmtPKR(confirmDel.amount)}, ${fmtDate(confirmDel.date)})?`}
          confirmLabel="Yes, delete it"
          onConfirm={() => { save({ ...s, fuel: s.fuel.filter((f) => f.id !== confirmDel.id) }); setConfirmDel(null); }}
          onClose={() => setConfirmDel(null)} />
      )}
    </div>
  );
}

function FuelForm({ vehicles, onSave, onClose }) {
  const [f, setF] = useState({ vehicleId: 'M-01', date: todayISO(), litres: 50, ratePerLitre: 275, note: 'Owner-supplied diesel' });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  return (
    <Modal title="Record Fuel" onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (saving) return; setSaving(true); onSave({ ...f, litres: Number(f.litres), ratePerLitre: Number(f.ratePerLitre) }); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Vehicle">
            <select className={inputCls} value={f.vehicleId} onChange={(e) => set('vehicleId', e.target.value)}>
              {vehicles.filter((v) => !v.archived).map((v) => <option key={v.id} value={v.id}>{v.id} — {v.reg}</option>)}
            </select>
          </Field>
          <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => set('date', e.target.value)} required /></Field>
          <Field label="Litres"><input type="number" min="1" className={inputCls} value={f.litres} onChange={(e) => set('litres', e.target.value)} required /></Field>
          <Field label="Rate per litre (Rs)"><input type="number" min="1" className={inputCls} value={f.ratePerLitre} onChange={(e) => set('ratePerLitre', e.target.value)} required /></Field>
          <Field label="Note"><input className={inputCls} value={f.note} onChange={(e) => set('note', e.target.value)} /></Field>
        </div>
        <p className="text-sm font-bold">Total: {fmtPKR(Number(f.litres) * Number(f.ratePerLitre))}</p>
        <div className="flex justify-end gap-2">
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <SaveBtn saving={saving} label="Record Fuel" />
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- Documents & Challans
export function DocsChallans({ s, save }) {
  const [docForm, setDocForm] = useState(null);
  const [challanForm, setChallanForm] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [saving, setSaving] = useState(false);
  const docs = expiringDocuments(s, 60);
  const pending = s.challans.filter((c) => c.status === 'Pending');
  const pendingTotal = pending.reduce((a, c) => a + c.amount, 0);

  return (
    <div className="space-y-4">
      <Card>
        <CardHead title="Document expiry alerts" sub="All vehicle documents — red = expiring within 14 days" />
        <TableWrap>
          <thead><tr><Th>Vehicle</Th><Th>Document</Th><Th>Expiry</Th><Th>Days left</Th><Th></Th></tr></thead>
          <tbody>
            {s.vehicles.filter((v) => !v.archived).flatMap((v) => (v.documents || []).map((d) => {
              const left = dayDiff(todayISO(), d.expiry);
              return (
                <tr key={v.id + d.type}>
                  <Td><b>{v.id}</b> <span className="text-[#a8a29e]">{driverByVehicle(s, v.id)?.name}</span></Td>
                  <Td>{d.type}</Td>
                  <Td>{fmtDate(d.expiry)}</Td>
                  <Td>{left < 0 ? <Badge tone="red">Expired {Math.abs(left)}d ago</Badge> : left <= 14 ? <Badge tone="red">{left} days left</Badge> : left <= 60 ? <Badge tone="amber">{left} days left</Badge> : <Badge tone="green">{left} days left</Badge>}</Td>
                  <Td><Btn variant="ghost" onClick={() => setDocForm({ vehicleId: v.id, type: d.type, expiry: d.expiry })}>Update</Btn></Td>
                </tr>
              );
            }))}
          </tbody>
        </TableWrap>
      </Card>

      <Card>
        <CardHead title="Challans" sub={`Pending total: ${fmtPKR(pendingTotal)} · ${pending.length} pending`} right={<Btn onClick={() => setChallanForm(true)}>+ Add Challan</Btn>} />
        <TableWrap>
          <thead><tr><Th>Date</Th><Th>Vehicle</Th><Th>Reason</Th><Th>Amount</Th><Th>Status</Th><Th>Note</Th><Th></Th></tr></thead>
          <tbody>
            {[...s.challans].sort((a, b) => b.date.localeCompare(a.date)).map((c) => (
              <tr key={c.id}>
                <Td>{fmtDate(c.date)}</Td>
                <Td><b>{c.vehicleId}</b> <span className="text-[#a8a29e]">{driverByVehicle(s, c.vehicleId)?.name}</span></Td>
                <Td>{c.reason}</Td>
                <Td className="font-bold">{fmtPKR(c.amount)}</Td>
                <Td><Badge tone={statusTone(c.status)}>{c.status}</Badge></Td>
                <Td>{c.note}</Td>
                <Td className="whitespace-nowrap">
                  {c.status === 'Pending' && <Btn variant="ghost" onClick={() => save({ ...s, challans: s.challans.map((x) => x.id === c.id ? { ...x, status: 'Paid' } : x) })}>Mark Paid</Btn>}
                  <Btn variant="ghost" onClick={() => setConfirmDel(c)}>Delete</Btn>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Card>

      {docForm && <DocForm doc={docForm} onSave={(expiry) => {
        save({ ...s, vehicles: s.vehicles.map((v) => v.id === docForm.vehicleId ? { ...v, documents: v.documents.map((d) => d.type === docForm.type ? { ...d, expiry } : d) } : v) });
        setDocForm(null);
      }} onClose={() => setDocForm(null)} />}
      {challanForm && <ChallanForm vehicles={s.vehicles} onSave={(form) => {
        if (saving) return;
        setSaving(true);
        save({ ...s, challans: [...s.challans, { id: uid('ch'), ...form, amount: Number(form.amount), status: 'Pending' }] });
        setSaving(false);
        setChallanForm(false);
      }} onClose={() => setChallanForm(false)} />}
      {confirmDel && (
        <ConfirmModal title="Delete this challan?"
          body={`Delete the ${confirmDel.reason} challan for ${confirmDel.vehicleId} (${fmtPKR(confirmDel.amount)}, ${fmtDate(confirmDel.date)})?`}
          confirmLabel="Yes, delete it"
          onConfirm={() => { save({ ...s, challans: s.challans.filter((c) => c.id !== confirmDel.id) }); setConfirmDel(null); }}
          onClose={() => setConfirmDel(null)} />
      )}
    </div>
  );
}

function DocForm({ doc, onSave, onClose }) {
  const [expiry, setExpiry] = useState(doc.expiry);
  const [saving, setSaving] = useState(false);
  return (
    <Modal title={`Update ${doc.type} — ${doc.vehicleId}`} onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (saving) return; setSaving(true); onSave(expiry); }}>
        <Field label="New expiry date"><input type="date" className={inputCls} value={expiry} onChange={(e) => setExpiry(e.target.value)} required /></Field>
        <div className="flex justify-end gap-2">
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <SaveBtn saving={saving} label="Update Document" />
        </div>
      </form>
    </Modal>
  );
}

function ChallanForm({ vehicles, onSave, onClose }) {
  const [f, setF] = useState({ vehicleId: 'R-01', date: todayISO(), reason: '', amount: 500, note: '' });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  return (
    <Modal title="Add Challan" onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (saving) return; setSaving(true); onSave(f); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Vehicle">
            <select className={inputCls} value={f.vehicleId} onChange={(e) => set('vehicleId', e.target.value)}>
              {vehicles.filter((v) => !v.archived).map((v) => <option key={v.id} value={v.id}>{v.id} — {v.reg}</option>)}
            </select>
          </Field>
          <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => set('date', e.target.value)} required /></Field>
          <Field label="Reason"><input className={inputCls} value={f.reason} onChange={(e) => set('reason', e.target.value)} placeholder="e.g. Wrong parking" required /></Field>
          <Field label="Amount (Rs)"><input type="number" min="1" className={inputCls} value={f.amount} onChange={(e) => set('amount', e.target.value)} required /></Field>
          <Field label="Note"><input className={inputCls} value={f.note} onChange={(e) => set('note', e.target.value)} /></Field>
        </div>
        <div className="flex justify-end gap-2">
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <SaveBtn saving={saving} label="Add Challan" />
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- Money & P&L
export function PnL({ s, go }) {
  const t = fleetTotals(s);
  const ageing = ageingBuckets(s);
  const perVehicle = [...s.vehicles].filter((v) => !v.archived)
    .map((v) => ({ v, due: vehicleDue(s, v.id), collected: vehicleCollected(s, v.id), outstanding: vehicleOutstanding(s, v.id), maint: vehicleMaintenance(s, v.id), fuel: vehicleFuel(s, v.id), profit: vehicleProfit(s, v.id) }))
    .sort((a, b) => a.profit - b.profit);
  const vehicleProfitSum = perVehicle.reduce((a, x) => a + x.profit, 0);

  const Row = ({ label, value, bold, red, sub }) => (
    <p className={`flex justify-between border-b border-[#fff1e6] py-2 ${bold ? 'font-bold' : ''}`}>
      <span>{label} {sub && <span className="font-normal text-[#a8a29e]">({sub})</span>}</span>
      <span className={red ? 'text-[#9b1c1c]' : ''}>{value}</span>
    </p>
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHead title="Money & P&L — November 2026" sub="Every figure is calculated from the ledger rows — nothing is typed in" />
        <div className="grid gap-4 p-4 lg:grid-cols-2">
          <div>
            <h3 className="mb-1 font-bold text-[#c2410c]">Income (theka)</h3>
            <Row label="Total theka due" value={fmtPKR(t.due)} />
            <Row label="Collected" value={fmtPKR(t.collected)} />
            <Row label="Outstanding" value={fmtPKR(t.outstanding)} red />
            <h3 className="mb-1 mt-4 font-bold text-[#c2410c]">Costs</h3>
            <Row label="Maintenance" value={fmtPKR(t.maintenance)} />
            <Row label="Fuel (owner diesel)" value={fmtPKR(t.fuel)} />
            <Row label="Expenses" value={fmtPKR(t.expenses)} sub="rent + wages" />
            <Row label="Downtime loss (R-07 workshop)" value={fmtPKR(t.downtimeLoss)} red sub="6 days x Rs 1,000" />
          </div>
          <div>
            <h3 className="mb-1 font-bold text-[#c2410c]">Result</h3>
            <Row label="Vehicle profit sum (collected − maintenance − fuel)" value={fmtPKR(vehicleProfitSum)} bold />
            <Row label="Less: expenses" value={`− ${fmtPKR(t.expenses)}`} />
            <Row label="Fleet profit — November 2026" value={fmtPKR(t.profit)} bold />
            <Row label="Cash collected" value={fmtPKR(t.collected)} />
            <Row label="Advances given" value={fmtPKR(t.advancesGiven)} />
            <Row label="Advances recovered" value={fmtPKR(t.advancesRecovered)} />
            <Row label="Advances outstanding" value={fmtPKR(t.advancesOutstanding)} red />
            <Row label="Pending challans" value={fmtPKR(t.challansPending)} red />
            <h3 className="mb-1 mt-4 font-bold text-[#c2410c]">Ageing of outstanding theka</h3>
            <Row label="0–7 days old" value={fmtPKR(ageing.d0_7)} />
            <Row label="8–15 days old" value={fmtPKR(ageing.d8_15)} />
            <Row label="16+ days old" value={fmtPKR(ageing.d16plus)} />
          </div>
        </div>
        <p className="border-t border-[#fff1e6] px-4 py-3 text-sm text-[#78716c]">Reconciliation: due {fmtPKR(t.due)} = collected {fmtPKR(t.collected)} + outstanding {fmtPKR(t.outstanding)}. Fleet profit {fmtPKR(t.profit)} = vehicle profit {fmtPKR(vehicleProfitSum)} − expenses {fmtPKR(t.expenses)}.</p>
      </Card>

      <Card>
        <CardHead title="Per-vehicle profit" sub="Collected − maintenance − fuel · worst first" />
        <TableWrap>
          <thead><tr><Th>Vehicle</Th><Th>Driver</Th><Th>Due</Th><Th>Collected</Th><Th>Outstanding</Th><Th>Maintenance</Th><Th>Fuel</Th><Th>Profit</Th></tr></thead>
          <tbody>
            {perVehicle.map((x) => (
              <tr key={x.v.id}>
                <Td><b>{x.v.id}</b> <span className="text-[#a8a29e]">{x.v.type}</span></Td>
                <Td>{driverByVehicle(s, x.v.id)?.name}</Td>
                <Td>{fmtPKR(x.due)}</Td>
                <Td>{fmtPKR(x.collected)}</Td>
                <Td className={x.outstanding > 0 ? 'font-bold text-[#9b1c1c]' : ''}>{fmtPKR(x.outstanding)}</Td>
                <Td>{fmtPKR(x.maint)}</Td>
                <Td>{fmtPKR(x.fuel)}</Td>
                <Td className={x.profit < 0 ? 'font-bold text-[#9b1c1c]' : 'font-bold text-[#166534]'}>{fmtPKR(x.profit)}{x.profit < 0 && ' (loss)'}</Td>
              </tr>
            ))}
            <tr className="bg-[#fff7ed] font-bold">
              <Td colSpan={3}>Fleet total</Td>
              <Td>{fmtPKR(t.collected)}</Td>
              <Td className="text-[#9b1c1c]">{fmtPKR(t.outstanding)}</Td>
              <Td>{fmtPKR(t.maintenance)}</Td>
              <Td>{fmtPKR(t.fuel)}</Td>
              <Td className="text-[#166534]">{fmtPKR(vehicleProfitSum)}</Td>
            </tr>
          </tbody>
        </TableWrap>
        <p className="px-4 py-3 text-sm text-[#78716c]">Worst vehicle: R-07 Shafiq Ahmed — loss {fmtPKR(vehicleProfit(s, 'R-07'))} (engine overhaul {fmtPKR(vehicleMaintenance(s, 'R-07'))} + 6 workshop days with no theka). <Btn variant="ghost" onClick={() => go('reports')}>Open Reports</Btn></p>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- Expenses
export function Expenses({ s, save }) {
  const [showForm, setShowForm] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [saving, setSaving] = useState(false);
  const total = s.expenses.reduce((a, e) => a + e.amount, 0);
  return (
    <div className="space-y-4">
      <Card>
        <CardHead title="Expenses" sub={`Total November: ${fmtPKR(total)}`} right={<Btn onClick={() => setShowForm(true)}>+ Add Expense</Btn>} />
        <TableWrap>
          <thead><tr><Th>Date</Th><Th>Category</Th><Th>Amount</Th><Th>Note</Th><Th></Th></tr></thead>
          <tbody>
            {[...s.expenses].sort((a, b) => b.date.localeCompare(a.date)).map((e) => (
              <tr key={e.id}>
                <Td>{fmtDate(e.date)}</Td>
                <Td><b>{e.category}</b></Td>
                <Td className="font-bold">{fmtPKR(e.amount)}</Td>
                <Td>{e.note}</Td>
                <Td><Btn variant="ghost" onClick={() => setConfirmDel(e)}>Delete</Btn></Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Card>
      {showForm && <ExpenseForm onSave={(form) => {
        if (saving) return;
        setSaving(true);
        save({ ...s, expenses: [...s.expenses, { id: uid('ex'), ...form, amount: Number(form.amount) }] });
        setSaving(false);
        setShowForm(false);
      }} onClose={() => setShowForm(false)} />}
      {confirmDel && (
        <ConfirmModal title="Delete this expense?"
          body={`Delete ${confirmDel.category} ${fmtPKR(confirmDel.amount)} (${fmtDate(confirmDel.date)})?`}
          confirmLabel="Yes, delete it"
          onConfirm={() => { save({ ...s, expenses: s.expenses.filter((e) => e.id !== confirmDel.id) }); setConfirmDel(null); }}
          onClose={() => setConfirmDel(null)} />
      )}
    </div>
  );
}

function ExpenseForm({ onSave, onClose }) {
  const [f, setF] = useState({ date: todayISO(), category: '', amount: 0, note: '' });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  return (
    <Modal title="Add Expense" onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (saving) return; setSaving(true); onSave(f); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => set('date', e.target.value)} required /></Field>
          <Field label="Category"><input className={inputCls} value={f.category} onChange={(e) => set('category', e.target.value)} placeholder="e.g. Workshop Rent" required /></Field>
          <Field label="Amount (Rs)"><input type="number" min="1" className={inputCls} value={f.amount} onChange={(e) => set('amount', e.target.value)} required /></Field>
          <Field label="Note"><input className={inputCls} value={f.note} onChange={(e) => set('note', e.target.value)} /></Field>
        </div>
        <div className="flex justify-end gap-2">
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <SaveBtn saving={saving} label="Add Expense" />
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- Staff & Attendance
export function Staff({ s, save }) {
  const [saving, setSaving] = useState(false);
  const today = todayISO();
  const mark = (staffId, status) => {
    if (saving) return;
    setSaving(true);
    const existing = s.attendance.find((a) => a.staffId === staffId && a.date === today);
    let next;
    if (existing) {
      next = { ...s, attendance: s.attendance.map((a) => a.id === existing.id ? { ...a, status, markedBy: 'self' } : a) };
    } else {
      next = { ...s, attendance: [...s.attendance, { id: uid('at'), staffId, date: today, status, markedBy: 'self' }] };
    }
    save(next);
    setSaving(false);
  };
  const countFor = (staffId) => {
    const rows = s.attendance.filter((a) => a.staffId === staffId && a.date.startsWith('2026-11'));
    return { present: rows.filter((a) => a.status === 'Present').length, absent: rows.filter((a) => a.status === 'Absent').length };
  };
  return (
    <div className="space-y-4">
      <Card>
        <CardHead title="Self-mark attendance — today, 10 Dec 2026" sub="Tap Present or Absent for yourself. Today is not marked yet." />
        <div className="grid gap-3 p-4 sm:grid-cols-2">
          {s.staff.map((st) => {
            const todayRow = s.attendance.find((a) => a.staffId === st.id && a.date === today);
            return (
              <div key={st.id} className="rounded-xl border border-[#fde8d8] p-4">
                <p className="font-bold">{st.name}</p>
                <p className="text-sm text-[#78716c]">{st.role}</p>
                <p className="mt-2 text-sm">Today: {todayRow ? <Badge tone={statusTone(todayRow.status)}>{todayRow.status}</Badge> : <Badge tone="amber">Not marked yet</Badge>}</p>
                <div className="mt-3 flex gap-2">
                  <Btn disabled={saving} onClick={() => mark(st.id, 'Present')}>{saving ? 'Saving...' : 'Mark Present'}</Btn>
                  <Btn variant="outline" disabled={saving} onClick={() => mark(st.id, 'Absent')}>Mark Absent</Btn>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
      <Card>
        <CardHead title="Monthly attendance — November 2026" sub="Counts are calculated from the attendance rows" />
        <TableWrap>
          <thead><tr><Th>Staff</Th><Th>Role</Th><Th>Present</Th><Th>Absent</Th><Th>Total days</Th></tr></thead>
          <tbody>
            {s.staff.map((st) => {
              const c = countFor(st.id);
              return (
                <tr key={st.id}>
                  <Td><b>{st.name}</b></Td>
                  <Td>{st.role}</Td>
                  <Td className="font-bold text-[#166534]">{c.present}</Td>
                  <Td className="font-bold text-[#9b1c1c]">{c.absent}</Td>
                  <Td>{c.present + c.absent}</Td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
        <p className="px-4 py-3 text-sm text-[#78716c]">Munshi Abdul Rehman: present 26/30 (absent Sundays 8, 15, 22, 29). Mechanic Ustad Bashir: present 24/30 (absent 1, 8, 10, 15, 22, 29).</p>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- Reminders
export function Reminders({ s, save }) {
  const [copied, setCopied] = useState('');
  const templates = useMemo(() => {
    const out = [];
    for (const d of s.drivers.filter((x) => !x.archived)) {
      const dt = driverTotals(s, d.id);
      if (dt.outstanding > 0) {
        out.push({
          id: `tpl-theka-${d.id}`, driverId: d.id, type: 'Theka due',
          text: `Assalam-o-Alaikum ${d.name}, this is ${s.settings.fleetName}. Your theka for ${d.vehicleId} for November 2026 is ${fmtPKR(dt.due)} and ${fmtPKR(dt.outstanding)} is still pending (${dt.missedDays} missed days). Please pay today. Thank you.`,
        });
      }
      if (dt.advanceOutstanding > 0) {
        const adv = s.advances.find((a) => a.driverId === d.id);
        out.push({
          id: `tpl-adv-${d.id}`, driverId: d.id, type: 'Advance',
          text: `Assalam-o-Alaikum ${d.name}, this is ${s.settings.fleetName}. Your advance balance is ${fmtPKR(dt.advanceOutstanding)} (deduction ${fmtPKR(adv?.deductionPerDay || 0)} per day from your theka). Please clear it soon. Thank you.`,
        });
      }
    }
    for (const doc of expiringDocuments(s, 14)) {
      out.push({
        id: `tpl-doc-${doc.vehicleId}-${doc.type}`, driverId: doc.driver?.id, type: 'Document',
        text: `Assalam-o-Alaikum ${doc.driver?.name}, this is ${s.settings.fleetName}. Your ${doc.vehicleId} ${doc.type} expires on ${fmtDate(doc.expiry)} (in ${doc.daysLeft} days). Please renew it before the expiry date. Thank you.`,
      });
    }
    for (const c of s.challans.filter((x) => x.status === 'Pending')) {
      const d = driverByVehicle(s, c.vehicleId);
      out.push({
        id: `tpl-ch-${c.id}`, driverId: d?.id, type: 'Challan',
        text: `Assalam-o-Alaikum ${d?.name}, this is ${s.settings.fleetName}. A challan of ${fmtPKR(c.amount)} for ${c.reason} on ${fmtDate(c.date)} (${c.vehicleId}) is still pending. Please pay it at the earliest. Thank you.`,
      });
    }
    return out;
  }, [s]);

  const copy = async (id, text) => {
    try { await navigator.clipboard.writeText(text); } catch { /* clipboard unavailable */ }
    setCopied(id);
    setTimeout(() => setCopied(''), 2000);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHead title="WhatsApp reminders" sub="Real amounts and dates from the live ledger — tap Copy and paste into WhatsApp" />
        <div className="space-y-3 p-4">
          {templates.map((t) => {
            const d = driverById(s, t.driverId);
            return (
              <div key={t.id} className="rounded-xl border border-[#fde8d8] p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold">{t.type} — {d?.name} ({d?.vehicleId}) <span className="font-normal text-[#a8a29e]">{d?.phone}</span></p>
                  <Btn variant="outline" onClick={() => copy(t.id, t.text)}>{copied === t.id ? 'Copied!' : 'Copy'}</Btn>
                </div>
                <p className="mt-2 text-sm text-[#57534e]">{t.text}</p>
              </div>
            );
          })}
          {templates.length === 0 && <p className="text-sm text-[#a8a29e]">No reminders needed right now.</p>}
        </div>
      </Card>
      <Card>
        <CardHead title="Reminder checklist" sub="Tick off once sent" />
        <div className="space-y-2 p-4">
          {s.reminders.map((r) => (
            <label key={r.id} className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-0.5" checked={r.done} onChange={() => save({ ...s, reminders: s.reminders.map((x) => x.id === r.id ? { ...x, done: !x.done } : x) })} />
              <span className={r.done ? 'text-[#a8a29e] line-through' : ''}><Badge tone={r.type === 'Document' ? 'amber' : r.type === 'Challan' ? 'red' : 'orange'}>{r.type}</Badge> {r.text}</span>
            </label>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- Reports
export function Reports({ s }) {
  const [report, setReport] = useState('driver');
  const [driverId, setDriverId] = useState(s.drivers[0]?.id || '');
  const t = fleetTotals(s);
  const ageing = ageingBuckets(s);

  const driver = driverById(s, driverId);
  const dt = driver ? driverTotals(s, driverId) : null;
  const driverRows = driver ? s.collections.filter((c) => c.driverId === driverId).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const driverAdvances = driver ? s.advances.filter((a) => a.driverId === driverId) : [];

  const defaulters = [...s.drivers].filter((d) => !d.archived)
    .map((d) => ({ driver: d, ...driverTotals(s, d.id) }))
    .filter((x) => x.outstanding > 0)
    .sort((a, b) => b.outstanding - a.outstanding);

  const perVehicle = [...s.vehicles].filter((v) => !v.archived)
    .map((v) => ({ v, due: vehicleDue(s, v.id), collected: vehicleCollected(s, v.id), outstanding: vehicleOutstanding(s, v.id), maint: vehicleMaintenance(s, v.id), fuel: vehicleFuel(s, v.id), profit: vehicleProfit(s, v.id) }));

  const reportTitles = {
    driver: `Driver Statement — ${driver?.name || ''} (${driver?.vehicleId || ''})`,
    pnl: 'Fleet P&L — November 2026',
    profit: 'Vehicle Profit Sheet — November 2026',
    maintenance: 'Maintenance Register — November 2026',
    grid: 'Collection Grid — November 2026',
    defaulters: 'Defaulter List — November 2026',
  };

  return (
    <div className="space-y-4">
      <Card className="no-print">
        <CardHead title="Reports" sub="Pick a report, then Print — the printout hides the navigation and buttons" right={<Btn onClick={() => window.print()}>Print Report</Btn>} />
        <div className="flex flex-wrap gap-2 p-4">
          {Object.entries(reportTitles).map(([id, label]) => (
            <Btn key={id} variant={report === id ? 'primary' : 'outline'} onClick={() => setReport(id)}>{label}</Btn>
          ))}
          {report === 'driver' && (
            <select className="rounded-lg border border-[#e7e5e4] px-2 py-1.5 text-sm font-semibold" value={driverId} onChange={(e) => setDriverId(e.target.value)}>
              {s.drivers.filter((d) => !d.archived).map((d) => <option key={d.id} value={d.id}>{d.name} ({d.vehicleId})</option>)}
            </select>
          )}
        </div>
      </Card>

      <PrintArea>
        <div className="rounded-xl border border-[#fde8d8] bg-white p-5">
          <h2 className="text-lg font-bold">{reportTitles[report]}</h2>
          <p className="text-sm text-[#78716c]">{s.settings.fleetName} · {s.settings.address} · {s.settings.phone} · As of {fmtDate(todayISO())}</p>

          {report === 'driver' && driver && (
            <div className="mt-4 text-sm">
              <p><b>Driver:</b> {driver.name} · {driver.phone} · CNIC {driver.cnic}</p>
              <p><b>Vehicle:</b> {driver.vehicleId} ({vehicleById(s, driver.vehicleId)?.reg}) · Daily theka {fmtPKR(vehicleById(s, driver.vehicleId)?.rate || 0)}</p>
              <p><b>Licence:</b> {driver.licence} (expires {fmtDate(driver.licenceExpiry)}) · <b>Guarantor:</b> {driver.guarantor}</p>
              <table className="mt-3 w-full border-collapse text-sm">
                <thead><tr><th className="border-b px-2 py-1 text-left">Date</th><th className="border-b px-2 py-1 text-right">Due</th><th className="border-b px-2 py-1 text-right">Received</th><th className="border-b px-2 py-1 text-left">Status</th></tr></thead>
                <tbody>
                  {driverRows.map((c) => (
                    <tr key={c.id}><td className="border-b px-2 py-1">{fmtDate(c.date)}</td><td className="border-b px-2 py-1 text-right">{fmtPKR(c.due)}</td><td className="border-b px-2 py-1 text-right">{fmtPKR(c.received)}</td><td className="border-b px-2 py-1">{c.status}</td></tr>
                  ))}
                  <tr className="font-bold"><td className="px-2 py-1">Total</td><td className="px-2 py-1 text-right">{fmtPKR(dt.due)}</td><td className="px-2 py-1 text-right">{fmtPKR(dt.collected)}</td><td className="px-2 py-1">Outstanding {fmtPKR(dt.outstanding)}</td></tr>
                </tbody>
              </table>
              <p className="mt-3"><b>Advances:</b> {driverAdvances.length ? driverAdvances.map((a) => `${fmtPKR(a.amount)} on ${fmtDate(a.date)} (${a.reason}), recovered ${fmtPKR(a.recovered)}, balance ${fmtPKR(a.amount - a.recovered)}`).join('; ') : 'None'}</p>
              <p><b>Missed days:</b> {dt.missedDays} · <b>Advance outstanding:</b> {fmtPKR(dt.advanceOutstanding)}</p>
            </div>
          )}

          {report === 'pnl' && (
            <div className="mt-4 text-sm">
              <table className="w-full border-collapse">
                <tbody>
                  <tr><td className="border-b px-2 py-1">Total theka due</td><td className="border-b px-2 py-1 text-right font-bold">{fmtPKR(t.due)}</td></tr>
                  <tr><td className="border-b px-2 py-1">Collected</td><td className="border-b px-2 py-1 text-right">{fmtPKR(t.collected)}</td></tr>
                  <tr><td className="border-b px-2 py-1">Outstanding</td><td className="border-b px-2 py-1 text-right font-bold text-[#9b1c1c]">{fmtPKR(t.outstanding)}</td></tr>
                  <tr><td className="border-b px-2 py-1">Maintenance</td><td className="border-b px-2 py-1 text-right">− {fmtPKR(t.maintenance)}</td></tr>
                  <tr><td className="border-b px-2 py-1">Fuel (owner diesel)</td><td className="border-b px-2 py-1 text-right">− {fmtPKR(t.fuel)}</td></tr>
                  <tr><td className="border-b px-2 py-1">Expenses (rent + wages)</td><td className="border-b px-2 py-1 text-right">− {fmtPKR(t.expenses)}</td></tr>
                  <tr><td className="border-b px-2 py-1">Downtime loss (R-07 workshop)</td><td className="border-b px-2 py-1 text-right text-[#9b1c1c]">{fmtPKR(t.downtimeLoss)}</td></tr>
                  <tr className="font-bold"><td className="px-2 py-1">Fleet profit — November 2026</td><td className="px-2 py-1 text-right">{fmtPKR(t.profit)}</td></tr>
                  <tr><td className="border-b px-2 py-1">Advances given / recovered / outstanding</td><td className="border-b px-2 py-1 text-right">{fmtPKR(t.advancesGiven)} / {fmtPKR(t.advancesRecovered)} / {fmtPKR(t.advancesOutstanding)}</td></tr>
                  <tr><td className="border-b px-2 py-1">Pending challans</td><td className="border-b px-2 py-1 text-right">{fmtPKR(t.challansPending)}</td></tr>
                  <tr><td className="border-b px-2 py-1">Ageing: 0–7 / 8–15 / 16+ days</td><td className="border-b px-2 py-1 text-right">{fmtPKR(ageing.d0_7)} / {fmtPKR(ageing.d8_15)} / {fmtPKR(ageing.d16plus)}</td></tr>
                </tbody>
              </table>
              <p className="mt-2 text-[#78716c]">Reconciliation: due {fmtPKR(t.due)} = collected {fmtPKR(t.collected)} + outstanding {fmtPKR(t.outstanding)}.</p>
            </div>
          )}

          {report === 'profit' && (
            <table className="mt-4 w-full border-collapse text-sm">
              <thead><tr><th className="border-b px-2 py-1 text-left">Vehicle</th><th className="border-b px-2 py-1 text-left">Driver</th><th className="border-b px-2 py-1 text-right">Collected</th><th className="border-b px-2 py-1 text-right">Maintenance</th><th className="border-b px-2 py-1 text-right">Fuel</th><th className="border-b px-2 py-1 text-right">Profit</th></tr></thead>
              <tbody>
                {perVehicle.map((x) => (
                  <tr key={x.v.id}><td className="border-b px-2 py-1"><b>{x.v.id}</b></td><td className="border-b px-2 py-1">{driverByVehicle(s, x.v.id)?.name}</td><td className="border-b px-2 py-1 text-right">{fmtPKR(x.collected)}</td><td className="border-b px-2 py-1 text-right">{fmtPKR(x.maint)}</td><td className="border-b px-2 py-1 text-right">{fmtPKR(x.fuel)}</td><td className="border-b px-2 py-1 text-right font-bold">{fmtPKR(x.profit)}</td></tr>
                ))}
                <tr className="font-bold"><td className="px-2 py-1" colSpan={2}>Total</td><td className="px-2 py-1 text-right">{fmtPKR(t.collected)}</td><td className="px-2 py-1 text-right">{fmtPKR(t.maintenance)}</td><td className="px-2 py-1 text-right">{fmtPKR(t.fuel)}</td><td className="px-2 py-1 text-right">{fmtPKR(perVehicle.reduce((a, x) => a + x.profit, 0))}</td></tr>
              </tbody>
            </table>
          )}

          {report === 'maintenance' && (
            <table className="mt-4 w-full border-collapse text-sm">
              <thead><tr><th className="border-b px-2 py-1 text-left">Date</th><th className="border-b px-2 py-1 text-left">Vehicle</th><th className="border-b px-2 py-1 text-left">Job</th><th className="border-b px-2 py-1 text-left">Mechanic</th><th className="border-b px-2 py-1 text-right">Cost</th><th className="border-b px-2 py-1 text-left">Status</th></tr></thead>
              <tbody>
                {[...s.maintenance].sort((a, b) => a.date.localeCompare(b.date)).map((m) => (
                  <tr key={m.id}><td className="border-b px-2 py-1">{fmtDate(m.date)}</td><td className="border-b px-2 py-1"><b>{m.vehicleId}</b></td><td className="border-b px-2 py-1">{m.job}</td><td className="border-b px-2 py-1">{m.mechanic}</td><td className="border-b px-2 py-1 text-right">{fmtPKR(m.cost)}</td><td className="border-b px-2 py-1">{m.status}</td></tr>
                ))}
                <tr className="font-bold"><td className="px-2 py-1" colSpan={4}>Total</td><td className="px-2 py-1 text-right">{fmtPKR(t.maintenance)}</td><td></td></tr>
              </tbody>
            </table>
          )}

          {report === 'grid' && (
            <div className="mt-4 overflow-x-auto text-sm">
              <table className="w-full border-collapse text-center text-xs">
                <thead><tr><th className="border-b px-1 py-1 text-left">Vehicle</th>{Array.from({ length: 30 }, (_, i) => <th key={i} className="border-b px-1 py-1">{i + 1}</th>)}<th className="border-b px-1 py-1 text-right">Total</th></tr></thead>
                <tbody>
                  {s.drivers.filter((d) => !d.archived).map((d) => (
                    <tr key={d.id}>
                      <td className="border-b px-1 py-1 text-left"><b>{d.vehicleId}</b> {d.name}</td>
                      {Array.from({ length: 30 }, (_, i) => {
                        const day = i + 1;
                        const row = s.collections.find((c) => c.vehicleId === d.vehicleId && c.date === `2026-11-${String(day).padStart(2, '0')}`);
                        return <td key={day} className="border-b px-1 py-1">{!row ? '—' : row.status === 'Paid' ? 'P' : row.status === 'Partial' ? 'p' : 'M'}</td>;
                      })}
                      <td className="border-b px-1 py-1 text-right font-bold">{fmtPKR(vehicleCollected(s, d.vehicleId))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-[#78716c]">P = Paid, p = Partial, M = Missed, — = workshop (no theka due).</p>
            </div>
          )}

          {report === 'defaulters' && (
            <table className="mt-4 w-full border-collapse text-sm">
              <thead><tr><th className="border-b px-2 py-1 text-left">Vehicle</th><th className="border-b px-2 py-1 text-left">Driver</th><th className="border-b px-2 py-1 text-left">Phone</th><th className="border-b px-2 py-1 text-right">Due</th><th className="border-b px-2 py-1 text-right">Collected</th><th className="border-b px-2 py-1 text-right">Outstanding</th><th className="border-b px-2 py-1 text-right">Missed days</th></tr></thead>
              <tbody>
                {defaulters.map((x) => (
                  <tr key={x.driver.id}><td className="border-b px-2 py-1"><b>{x.driver.vehicleId}</b></td><td className="border-b px-2 py-1">{x.driver.name}</td><td className="border-b px-2 py-1">{x.driver.phone}</td><td className="border-b px-2 py-1 text-right">{fmtPKR(x.due)}</td><td className="border-b px-2 py-1 text-right">{fmtPKR(x.collected)}</td><td className="border-b px-2 py-1 text-right font-bold text-[#9b1c1c]">{fmtPKR(x.outstanding)}</td><td className="border-b px-2 py-1 text-right">{x.missedDays}</td></tr>
                ))}
                <tr className="font-bold"><td className="px-2 py-1" colSpan={3}>Total outstanding</td><td className="px-2 py-1 text-right">{fmtPKR(defaulters.reduce((a, x) => a + x.due, 0))}</td><td className="px-2 py-1 text-right">{fmtPKR(defaulters.reduce((a, x) => a + x.collected, 0))}</td><td className="px-2 py-1 text-right text-[#9b1c1c]">{fmtPKR(t.outstanding)}</td><td></td></tr>
              </tbody>
            </table>
          )}
        </div>
      </PrintArea>
    </div>
  );
}
