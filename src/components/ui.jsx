// Small UI primitives — no external component library.
import React, { useState } from 'react';

export const Card = ({ className = '', children }) => (
  <div className={`rounded-xl border border-[#fde8d8] bg-white shadow-sm ${className}`}>{children}</div>
);

export const CardHead = ({ title, sub, right }) => (
  <div className="flex items-start justify-between gap-3 border-b border-[#fff1e6] px-4 py-3">
    <div>
      <h2 className="text-base font-bold text-[#292524]">{title}</h2>
      {sub && <p className="text-xs text-[#a8a29e]">{sub}</p>}
    </div>
    {right}
  </div>
);

export const Btn = ({ children, onClick, variant = 'primary', type = 'button', disabled, className = '' }) => {
  const styles = {
    primary: 'bg-[#ea580c] text-white hover:bg-[#c2410c] disabled:bg-[#fdba74]',
    outline: 'border border-[#ea580c] text-[#c2410c] hover:bg-[#fff7ed] disabled:opacity-50',
    ghost: 'text-[#c2410c] hover:bg-[#fff7ed] disabled:opacity-50',
    gold: 'bg-[#c9a227] text-white hover:bg-[#a88420] disabled:opacity-50',
    danger: 'border border-[#9b1c1c] text-[#9b1c1c] hover:bg-[#fbe3e3] disabled:opacity-50',
  }[variant];
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition disabled:cursor-not-allowed ${styles} ${className}`}>
      {children}
    </button>
  );
};

export const Badge = ({ children, tone = 'grey' }) => {
  const tones = {
    grey: 'bg-[#f5f5f4] text-[#57534e]',
    green: 'bg-[#dcfce7] text-[#166534]',
    red: 'bg-[#fbe3e3] text-[#9b1c1c]',
    amber: 'bg-[#fef3c7] text-[#92400e]',
    orange: 'bg-[#ffedd5] text-[#9a3412]',
    blue: 'bg-[#e3ecf7] text-[#1d4e89]',
  };
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${tones[tone] || tones.grey}`}>{children}</span>;
};

export const statusTone = (s) =>
  ({ 'On Road': 'green', 'In Workshop': 'amber', Done: 'green', Cancelled: 'red', Pending: 'amber', Paid: 'green', Present: 'green', Absent: 'red', Scheduled: 'blue', 'In Progress': 'amber' }[s] || 'grey');

export const Field = ({ label, children, hint }) => (
  <label className="block">
    <span className="mb-1 block text-xs font-semibold text-[#78716c]">{label}</span>
    {children}
    {hint && <span className="mt-0.5 block text-[11px] text-[#a8a29e]">{hint}</span>}
  </label>
);

export const inputCls = 'w-full rounded-lg border border-[#e7e5e4] bg-white px-3 py-2 text-sm text-[#292524] outline-none focus:border-[#ea580c] focus:ring-1 focus:ring-[#ea580c]';

// In-app confirm modal — never use native confirm().
export function ConfirmModal({ title, body, confirmLabel = 'Yes, confirm', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm text-[#292524]">{body}</p>
      <div className="mt-4 flex justify-end gap-2">
        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn variant="danger" disabled={busy} onClick={() => { setBusy(true); onConfirm(); }}>{busy ? 'Working...' : confirmLabel}</Btn>
      </div>
    </Modal>
  );
}

export function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4" onClick={onClose}>
      <div className={`my-8 w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} rounded-xl bg-white shadow-xl`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[#fff1e6] px-5 py-3">
          <h3 className="text-base font-bold">{title}</h3>
          <button onClick={onClose} className="rounded-md px-2 py-1 text-lg leading-none text-[#a8a29e] hover:bg-[#fff7ed]">×</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

// Print wrapper: only content inside .print-area prints.
export const PrintArea = ({ children }) => <div className="print-area">{children}</div>;

// Shared table helpers (scroll on small screens).
export const TableWrap = ({ children }) => (
  <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm">{children}</table></div>
);
export const Th = ({ children, className = '' }) => (
  <th className={`border-b border-[#fde8d8] bg-[#fff7ed] px-3 py-2 text-left text-xs font-bold uppercase tracking-wide text-[#78716c] ${className}`}>{children}</th>
);
export const Td = ({ children, className = '' }) => (
  <td className={`border-b border-[#fff1e6] px-3 py-2 align-top ${className}`}>{children}</td>
);
