// Rickshaw Fleet Theka Ledger — app shell: sidebar nav, role switcher, view routing.
// Roles: Owner (everything) / Munshi (no Money & P&L, Settings, Reports) /
// Driver (own theka/advance/vehicle only, via driver picker).
import React, { useState } from 'react';
import { loadStore, saveStore, fmtPKR, todayISO } from './lib/data.js';
import { Dashboard, Fleet, Drivers, Collections, Advances } from './views/ops.jsx';
import { Maintenance, Fuel, DocsChallans, PnL, Expenses, Staff, Reminders, Reports } from './views/money.jsx';
import { Settings, Roles, Chat } from './views/admin.jsx';

const NAV = [
  { section: 'Operations' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'fleet', label: 'Fleet' },
  { id: 'drivers', label: 'Drivers' },
  { id: 'collections', label: 'Collections' },
  { id: 'advances', label: 'Advances' },
  { section: 'Money' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'fuel', label: 'Fuel' },
  { id: 'docs', label: 'Documents & Challans' },
  { id: 'pnl', label: 'Money & P&L' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'staff', label: 'Staff & Attendance' },
  { id: 'reminders', label: 'Reminders' },
  { id: 'reports', label: 'Reports' },
  { section: 'Admin' },
  { id: 'settings', label: 'Settings' },
  { id: 'roles', label: 'Roles & Access' },
  { id: 'chat', label: 'Fleet Chat' },
];

// Munshi: NO Money & P&L, NO Settings, NO Reports.
// Driver: Dashboard, Collections, Advances, Roles & Access, Fleet Chat only.
const MUNSHI_HIDDEN = new Set(['pnl', 'settings', 'reports']);
const DRIVER_ALLOWED = new Set(['dashboard', 'collections', 'advances', 'roles', 'chat']);

export default function App() {
  const [store, setStore] = useState(() => loadStore());
  const [view, setView] = useState('dashboard');
  const [role, setRole] = useState('owner');
  const [driverId, setDriverId] = useState(store.drivers[0]?.id || '');

  const save = (next) => { saveStore(next); setStore({ ...next }); };

  const isHidden = (id) =>
    (role === 'munshi' && MUNSHI_HIDDEN.has(id)) ||
    (role === 'driver' && !DRIVER_ALLOWED.has(id));
  const visibleNav = NAV.filter((n) => !n.id || !isHidden(n.id));
  const activeView = isHidden(view) ? 'dashboard' : view;

  const renderView = () => {
    const props = { s: store, save, role, driverId, go: setView };
    switch (activeView) {
      case 'dashboard': return <Dashboard {...props} />;
      case 'fleet': return <Fleet {...props} />;
      case 'drivers': return <Drivers {...props} />;
      case 'collections': return <Collections {...props} />;
      case 'advances': return <Advances {...props} />;
      case 'maintenance': return <Maintenance {...props} />;
      case 'fuel': return <Fuel {...props} />;
      case 'docs': return <DocsChallans {...props} />;
      case 'pnl': return <PnL {...props} />;
      case 'expenses': return <Expenses {...props} />;
      case 'staff': return <Staff {...props} />;
      case 'reminders': return <Reminders {...props} />;
      case 'reports': return <Reports {...props} />;
      case 'settings': return <Settings {...props} />;
      case 'roles': return <Roles {...props} />;
      case 'chat': return <Chat {...props} />;
      default: return <Dashboard {...props} />;
    }
  };

  const inWorkshop = store.vehicles.filter((v) => v.status === 'In Workshop' && !v.archived);

  return (
    <div className="no-print flex min-h-screen flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full shrink-0 border-b border-[#7c2d12] bg-[#9a3412] text-white lg:min-h-screen lg:w-60 lg:border-b-0">
        <div className="px-4 py-4">
          <h1 className="text-lg font-bold leading-tight">Rickshaw Fleet Theka Ledger</h1>
          <p className="text-xs text-[#fed7aa]">{store.settings.fleetName}</p>
          <p className="mt-1 text-[11px] text-[#fdba74]">Daily theka · advances · workshop · P&amp;L</p>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-3 lg:flex-col lg:overflow-visible">
          {visibleNav.map((n) =>
            n.section ? (
              <p key={n.section} className="hidden px-2 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-[#fdba74] lg:block">{n.section}</p>
            ) : (
              <button key={n.id} onClick={() => setView(n.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-left text-sm font-semibold ${activeView === n.id ? 'bg-[#c2410c] text-white' : 'text-[#ffedd5] hover:bg-[#c2410c]/60'}`}>
                {n.label}
              </button>
            )
          )}
        </nav>
      </aside>

      {/* Main */}
      <main className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#fde8d8] bg-white px-4 py-3">
          <p className="text-sm text-[#78716c]">
            November 2026 · <b className="text-[#292524]">{store.vehicles.filter((v) => !v.archived).length} vehicles</b> · {store.drivers.filter((d) => !d.archived).length} drivers
            {inWorkshop.length > 0 && <span> · <b className="text-[#c2410c]">{inWorkshop.map((v) => v.id).join(', ')} in workshop</b></span>}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold text-[#78716c]">Role:</span>
            <select className="rounded-lg border border-[#e7e5e4] px-2 py-1.5 font-semibold" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="owner">Owner</option>
              <option value="munshi">Munshi</option>
              <option value="driver">Driver</option>
            </select>
            {role === 'driver' && (
              <>
                <span className="font-semibold text-[#78716c]">Driver:</span>
                <select className="rounded-lg border border-[#e7e5e4] px-2 py-1.5 font-semibold" value={driverId} onChange={(e) => setDriverId(e.target.value)}>
                  {store.drivers.filter((d) => !d.archived).map((d) => (
                    <option key={d.id} value={d.id}>{d.name} ({d.vehicleId})</option>
                  ))}
                </select>
              </>
            )}
          </div>
        </header>
        <div className="mx-auto max-w-6xl p-4">{renderView()}</div>
        <footer className="pb-6 pt-2 text-center text-xs text-[#a8a29e]">Roz ka theka, roz ka hisaab.</footer>
      </main>
    </div>
  );
}
