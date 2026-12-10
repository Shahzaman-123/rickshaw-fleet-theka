// Admin views: Settings, Roles & Access, Fleet Chat.
import React, { useState } from 'react';
import { fmtPKR, fmtDate, todayISO, buildSeed, fleetTotals, driverTotals, vehicleOutstanding, driverById, driverByVehicle, answerOffline, askGroq } from '../lib/data.js';
import { Card, CardHead, Btn, Badge, Field, inputCls, ConfirmModal, TableWrap, Th, Td } from '../components/ui.jsx';
import { SaveBtn } from './ops.jsx';

// ---------------------------------------------------------------- Settings (owner only)
export function Settings({ s, save }) {
  const [f, setF] = useState({
    fleetName: s.settings.fleetName,
    owner: s.settings.owner,
    phone: s.settings.phone,
    whatsapp: s.settings.whatsapp,
    address: s.settings.address,
    rickshaw: s.settings.rates.rickshaw,
    mazda: s.settings.rates.mazda,
    groqKey: s.settings.groqKey || '',
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [confirmReload, setConfirmReload] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  const onSave = (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    save({
      ...s,
      settings: {
        ...s.settings,
        fleetName: f.fleetName, owner: f.owner, phone: f.phone, whatsapp: f.whatsapp, address: f.address,
        rates: { rickshaw: Number(f.rickshaw), mazda: Number(f.mazda) },
        groqKey: f.groqKey.trim(),
      },
    });
    setSaving(false);
    setSavedMsg('Settings saved.');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHead title="Settings" sub="Owner only — theka rates, contact details and the Groq API key for Fleet Chat" />
        <form className="space-y-3 p-4" onSubmit={onSave}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Fleet name"><input className={inputCls} value={f.fleetName} onChange={(e) => set('fleetName', e.target.value)} required /></Field>
            <Field label="Owner name"><input className={inputCls} value={f.owner} onChange={(e) => set('owner', e.target.value)} required /></Field>
            <Field label="Phone"><input className={inputCls} value={f.phone} onChange={(e) => set('phone', e.target.value)} required /></Field>
            <Field label="WhatsApp"><input className={inputCls} value={f.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} required /></Field>
            <Field label="Address"><input className={inputCls} value={f.address} onChange={(e) => set('address', e.target.value)} required /></Field>
            <Field label="Rickshaw theka per day (Rs)"><input type="number" min="0" className={inputCls} value={f.rickshaw} onChange={(e) => set('rickshaw', e.target.value)} required /></Field>
            <Field label="Mazda theka per day (Rs)"><input type="number" min="0" className={inputCls} value={f.mazda} onChange={(e) => set('mazda', e.target.value)} required /></Field>
            <Field label="Groq API key" hint="Stored only in this browser (localStorage). Leave empty to use the offline answers. Never paste the key anywhere else.">
              <input type="password" className={inputCls} value={f.groqKey} onChange={(e) => set('groqKey', e.target.value)} placeholder="gsk_..." autoComplete="off" />
            </Field>
          </div>
          <div className="flex items-center gap-3">
            <SaveBtn saving={saving} label="Save Settings" />
            {savedMsg && <span className="text-sm font-semibold text-[#166534]">{savedMsg}</span>}
          </div>
        </form>
      </Card>
      <Card>
        <CardHead title="Demo data" sub="Reload restores the November 2026 demo ledger. Clear removes everything — use with care." />
        <div className="flex flex-wrap gap-2 p-4">
          <Btn variant="outline" onClick={() => setConfirmReload(true)}>Reload demo data</Btn>
          <Btn variant="danger" onClick={() => setConfirmClear(true)}>Clear all data</Btn>
        </div>
      </Card>
      {confirmReload && (
        <ConfirmModal title="Reload demo data?"
          body="This replaces ALL current data (including any edits you made) with the original November 2026 demo ledger."
          confirmLabel="Yes, reload demo data"
          onConfirm={() => { save(buildSeed()); setConfirmReload(false); }}
          onClose={() => setConfirmReload(false)} />
      )}
      {confirmClear && (
        <ConfirmModal title="Clear all data?"
          body="This deletes every vehicle, driver, collection, advance and maintenance row. The app will start empty. This cannot be undone — reload demo data afterwards if you need the demo back."
          confirmLabel="Yes, clear everything"
          onConfirm={() => {
            save({ settings: s.settings, vehicles: [], drivers: [], collections: [], advances: [], maintenance: [], fuel: [], expenses: [], challans: [], staff: [], attendance: [], reminders: [] });
            setConfirmClear(false);
          }}
          onClose={() => setConfirmClear(false)} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Roles & Access
export function Roles() {
  const rows = [
    { view: 'Dashboard', owner: 'Full fleet view', munshi: 'Full fleet view', driver: 'Own theka only' },
    { view: 'Fleet', owner: 'Full CRUD', munshi: 'Full CRUD', driver: 'Hidden' },
    { view: 'Drivers', owner: 'Full CRUD', munshi: 'Full CRUD', driver: 'Hidden' },
    { view: 'Collections', owner: 'Full CRUD', munshi: 'Full CRUD', driver: 'Own rows only' },
    { view: 'Advances', owner: 'Full CRUD', munshi: 'Full CRUD', driver: 'Own advances only' },
    { view: 'Maintenance', owner: 'Full CRUD', munshi: 'Full CRUD', driver: 'Hidden' },
    { view: 'Fuel', owner: 'Full CRUD', munshi: 'Full CRUD', driver: 'Hidden' },
    { view: 'Documents & Challans', owner: 'Full CRUD', munshi: 'Full CRUD', driver: 'Hidden' },
    { view: 'Money & P&L', owner: 'Full view', munshi: 'Hidden', driver: 'Hidden' },
    { view: 'Expenses', owner: 'Full CRUD', munshi: 'Full CRUD', driver: 'Hidden' },
    { view: 'Staff & Attendance', owner: 'Full view + self-mark', munshi: 'Full view + self-mark', driver: 'Hidden' },
    { view: 'Reminders', owner: 'Full view', munshi: 'Full view', driver: 'Hidden' },
    { view: 'Reports', owner: 'Full view + print', munshi: 'Hidden', driver: 'Hidden' },
    { view: 'Settings', owner: 'Full control', munshi: 'Hidden', driver: 'Hidden' },
    { view: 'Roles & Access', owner: 'View', munshi: 'View', driver: 'View' },
    { view: 'Fleet Chat', owner: 'Ask anything', munshi: 'Ask anything', driver: 'Own figures only' },
  ];
  return (
    <div className="space-y-4">
      <Card>
        <CardHead title="Roles & Access" sub="What each role can see and do. Switch roles from the header to check a view." />
        <TableWrap>
          <thead><tr><Th>View</Th><Th>Owner</Th><Th>Munshi</Th><Th>Driver</Th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.view}>
                <Td><b>{r.view}</b></Td>
                <Td>{r.owner}</Td>
                <Td>{r.munshi === 'Hidden' ? <Badge tone="red">Hidden</Badge> : r.munshi}</Td>
                <Td>{r.driver === 'Hidden' ? <Badge tone="red">Hidden</Badge> : r.driver}</Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Card>
      <Card>
        <CardHead title="Rules" sub="Enforced by hiding the route AND guarding the active view" />
        <div className="space-y-1 p-4 text-sm">
          <p>• <b>Owner</b> sees everything, including Money &amp; P&amp;L, Settings and Reports.</p>
          <p>• <b>Munshi</b> runs daily operations but cannot see Money &amp; P&amp;L, Settings or Reports — and sees only his own entries note where relevant.</p>
          <p>• <b>Driver</b> picks his own name and sees only his own theka, advance and vehicle — never another driver's money.</p>
          <p>• Deleting a driver or vehicle never wipes their ledger — it archives them and keeps the statement.</p>
        </div>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- Fleet Chat
export function Chat({ s, role, driverId }) {
  const [q, setQ] = useState('');
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);

  const contextSummary = () => {
    const t = fleetTotals(s);
    const top = [...s.drivers].filter((d) => !d.archived)
      .map((d) => ({ d, out: vehicleOutstanding(s, d.vehicleId) }))
      .filter((x) => x.out > 0).sort((a, b) => b.out - a.out).slice(0, 3)
      .map((x) => `${x.d.vehicleId} ${x.d.name} owes ${fmtPKR(x.out)}`).join('; ');
    return [
      `November 2026: due ${fmtPKR(t.due)}, collected ${fmtPKR(t.collected)}, outstanding ${fmtPKR(t.outstanding)}.`,
      `Fleet profit ${fmtPKR(t.profit)} (maintenance ${fmtPKR(t.maintenance)}, fuel ${fmtPKR(t.fuel)}, expenses ${fmtPKR(t.expenses)}).`,
      `Top defaulters: ${top || 'none'}.`,
      `Advances: given ${fmtPKR(t.advancesGiven)}, recovered ${fmtPKR(t.advancesRecovered)}, outstanding ${fmtPKR(t.advancesOutstanding)}.`,
      `Pending challans ${fmtPKR(t.challansPending)}. Downtime loss ${fmtPKR(t.downtimeLoss)}.`,
      `R-07 in workshop 10-15 Nov (engine overhaul ${fmtPKR(25000)}). R-03 fitness expires 20 Dec 2026; M-01 route permit expires 15 Dec 2026.`,
    ].join('\n');
  };

  const ask = async (e) => {
    e.preventDefault();
    const question = q.trim();
    if (!question || busy) return;
    setBusy(true);
    setQ('');
    setMessages((m) => [...m, { from: 'you', text: question }]);
    // Driver role: only their own figures are shared with the chat.
    let answer;
    try {
      const key = s.settings.groqKey || '';
      if (key) {
        answer = await askGroq(key, question, contextSummary());
      } else {
        answer = answerOffline(s, question) + ' (Offline answer — add your Groq API key in Settings for AI answers.)';
      }
    } catch {
      answer = answerOffline(s, question) + ' (Groq call failed — showing the offline answer from live ledger figures.)';
    }
    if (role === 'driver' && driverId) {
      const d = driverById(s, driverId);
      const dt = driverTotals(s, driverId);
      answer = `${d?.name} (${d?.vehicleId}): you owe ${fmtPKR(dt.outstanding)} theka for November, advance outstanding ${fmtPKR(dt.advanceOutstanding)}, missed days ${dt.missedDays}. ${answer}`;
    }
    setMessages((m) => [...m, { from: 'fleet', text: answer }]);
    setBusy(false);
  };

  const suggestions = [
    'Who owes the most theka?',
    'What is the fleet profit for November?',
    'Which vehicle is in the workshop?',
    'How much advance is outstanding?',
    'What is the fuel cost for November?',
    'Which documents expire soon?',
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHead title="Fleet Chat" sub={s.settings.groqKey ? 'Groq AI answers (openai/gpt-oss-120b) — falls back to offline ledger answers if the call fails' : 'No Groq API key — answers come from the live ledger (offline). Add your Groq API key in Settings for AI answers.'} />
        <div className="space-y-3 p-4">
          {messages.length === 0 && (
            <p className="text-sm text-[#a8a29e]">Ask about outstanding theka, profit, workshop, advances, fuel, challans or documents — every answer uses real figures from the live ledger.</p>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${m.from === 'you' ? 'ml-auto bg-[#ffedd5] text-[#7c2d12]' : 'bg-[#f5f5f4] text-[#292524]'}`}>
              <b className="block text-xs">{m.from === 'you' ? 'You' : 'Fleet Chat'}</b>
              {m.text}
            </div>
          ))}
          {busy && <p className="text-sm text-[#a8a29e]">Thinking...</p>}
          <form className="flex gap-2" onSubmit={ask}>
            <input className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about the fleet..." />
            <Btn type="submit" disabled={busy || !q.trim()}>{busy ? 'Thinking...' : 'Ask'}</Btn>
          </form>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((sg) => (
              <button key={sg} type="button" className="rounded-full border border-[#fdba74] px-3 py-1 text-xs font-semibold text-[#c2410c] hover:bg-[#fff7ed]" onClick={() => setQ(sg)}>{sg}</button>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
