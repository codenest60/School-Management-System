'use client';

import React from 'react';

export const feeColor = (s: string) =>
  s === 'paid'
    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
    : s === 'overdue'
    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
    : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';

export const priorityColor = (p: string) =>
  p === 'High'
    ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
    : p === 'Medium'
    ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
    : 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300';

export function AdminBadge({ text, color }: { text: string; color: string }) {
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${color}`}>
      {text}
    </span>
  );
}

export function AdminKPI({
  label,
  value,
  icon: Icon,
  color,
  sub,
}: {
  label: string;
  value: string | number;
  icon: any;
  color: string;
  sub?: string;
}) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-gray-100 dark:border-slate-800 shadow-sm flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-[11px] sm:text-xs font-medium text-gray-500 dark:text-slate-400 truncate">
          {label}
        </p>
        <p className="text-lg sm:text-2xl font-extrabold text-gray-900 dark:text-slate-100 mt-1 truncate">
          {value}
        </p>
        {sub && <p className="text-[11px] text-gray-400 mt-1 truncate">{sub}</p>}
      </div>
      <div className={`p-2.5 rounded-xl text-white ${color} shadow-sm shrink-0`}>
        <Icon size={20} />
      </div>
    </div>
  );
}
