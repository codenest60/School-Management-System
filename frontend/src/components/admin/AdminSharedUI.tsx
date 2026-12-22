'use client';

import React from 'react';

export const feeColor = (s: string) =>
  s === 'paid'
    ? 'bg-[#cce8dc] text-[#0f5132] border border-[#9fd4bd] dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60'
    : s === 'overdue'
    ? 'bg-[#f6d5d9] text-[#842029] border border-[#e5aeb5] dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60'
    : 'bg-[#f7e7c8] text-[#7a4b00] border border-[#e7ca91] dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60';

export const priorityColor = (p: string) =>
  p === 'High'
    ? 'bg-[#f6d5d9] text-[#842029] border border-[#e5aeb5] dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60'
    : p === 'Medium'
    ? 'bg-[#f7e7c8] text-[#7a4b00] border border-[#e7ca91] dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60'
    : 'bg-[#cde6f7] text-[#0c4a6e] border border-[#9cc9e8] dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60';

export function AdminBadge({ text, color }: { text: string; color: string }) {
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap inline-flex items-center ${color}`}>
      {text}
    </span>
  );
}

export function AdminKPI({
  label,
  value,
  icon: Icon,
  sub,
}: {
  label: string;
  value: string | number;
  icon: any;
  color?: string;
  sub?: string;
}) {
  return (
    <div className="bg-[#f2f7fb] dark:bg-slate-900 rounded-2xl p-5 border border-[#bfd6e8] dark:border-slate-800 shadow-[0_2px_6px_rgba(12,74,110,0.06)] flex items-start justify-between gap-3 transition hover:border-[#8bb9db] dark:hover:border-slate-700 hover:bg-[#f6fafd]">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[#3f627e] dark:text-slate-400 truncate">
          {label}
        </p>
        <p className="text-2xl sm:text-[28px] font-bold text-[#0f2942] dark:text-slate-100 mt-2 tracking-tight tabular-nums leading-none truncate">
          {value}
        </p>
        {sub && <p className="text-[11px] text-[#52718c] dark:text-slate-500 mt-2 truncate">{sub}</p>}
      </div>
      <div className="w-10 h-10 rounded-xl bg-[#d4e8f7] dark:bg-sky-950/60 border border-[#b2d2e9] dark:border-sky-900/60 text-[#0369a1] dark:text-sky-400 flex items-center justify-center shrink-0">
        <Icon size={18} strokeWidth={2} />
      </div>
    </div>
  );
}
