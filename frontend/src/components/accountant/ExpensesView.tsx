'use client';

import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Printer, Plus, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';
import {
  AccountOfficerProfile,
  getDhakaCurrentDateParts,
  MONTHS_OF_YEAR,
  parseDateYearMonth,
} from './accountantUtils';

interface ExpensesViewProps {
  expenses: any[];
  setExpenses: React.Dispatch<React.SetStateAction<any[]>>;
  officer: AccountOfficerProfile;
  onToast: (msg: string) => void;
}

const EXPENSE_NOTE_PRESETS = ['Teacher', 'Staff Salaries', 'Utilities', 'Events'] as const;

export default function ExpensesView({
  expenses,
  setExpenses,
  officer,
  onToast,
}: ExpensesViewProps) {
  const { year: currentYear, monthIndex: runningMonthIdx, isoDate } = useMemo(
    () => getDhakaCurrentDateParts(),
    []
  );

  const [noteInput, setNoteInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [expenseDate, setExpenseDate] = useState(isoDate);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Print Filter Controls
  const [printMode, setPrintMode] = useState<'ytd' | 'custom'>('ytd');
  const [fromMonth, setFromMonth] = useState<number>(0);
  const [toMonth, setToMonth] = useState<number>(runningMonthIdx);

  const nextSerialNo = useMemo(() => {
    const maxSerial = expenses.reduce(
      (max, ex) => Math.max(max, Number(ex.serialNo) || 0),
      0
    );
    return Math.max(maxSerial + 1, expenses.length + 1);
  }, [expenses]);

  const mapNoteToCategory = (note: string): string => {
    const lower = note.toLowerCase();
    if (lower.includes('teacher')) return 'Teacher Salaries';
    if (lower.includes('staff')) return 'Staff Salaries';
    if (lower.includes('utilit')) return 'Utilities';
    if (lower.includes('event')) return 'Events & Exam';
    return 'Supplies & Other';
  };

  const handleApproveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const note = noteInput.trim();
    const amt = Number(amountInput);

    if (!note) {
      setErrorMsg('Please select or write an expense note.');
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setErrorMsg('Please enter a valid positive amount.');
      return;
    }

    setIsSubmitting(true);
    const category = mapNoteToCategory(note);
    const res = await api.createExpenseSecure({
      title: note,
      notes: note,
      category,
      amount: amt,
      paymentMethod: 'Cash',
      expenseDate,
    });
    setIsSubmitting(false);

    if (!res.ok && !res.networkError) {
      setErrorMsg(res.message || 'Failed to save expense.');
      return;
    }

    const created =
      res.ok && res.data
        ? res.data
        : {
            serialNo: nextSerialNo,
            voucherNo: `EXP-${currentYear}-${Date.now().toString().slice(-6)}`,
            title: note,
            notes: note,
            category,
            amount: amt,
            paymentMethod: 'Cash',
            expenseDate,
            recordedBy: officer.name,
            recordedByRole: officer.roleLabel,
            status: 'Verified',
          };

    const updated = [created, ...expenses];
    setExpenses(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_expenses', JSON.stringify(updated));
    }

    setNoteInput('');
    setAmountInput('');
    onToast(`Expense #${created.serialNo || nextSerialNo} approved & recorded!`);
  };

  const filteredPrintRange = useMemo(() => {
    const startM = printMode === 'ytd' ? 0 : Math.min(fromMonth, toMonth);
    const endM = printMode === 'ytd' ? runningMonthIdx : Math.max(fromMonth, toMonth);
    return { startM, endM };
  }, [printMode, fromMonth, toMonth, runningMonthIdx]);

  const handlePrintExpenses = () => {
    const { startM, endM } = filteredPrintRange;
    const rowsInRange = expenses.filter(ex => {
      const ym = parseDateYearMonth(ex.expenseDate, ex.createdAt);
      if (!ym) return true;
      return ym.year === currentYear && ym.monthIndex >= startM && ym.monthIndex <= endM;
    });

    const totalAmt = rowsInRange.reduce((sum, ex) => sum + (Number(ex.amount) || 0), 0);
    const rangeLabel = `${MONTHS_OF_YEAR[startM]} to ${MONTHS_OF_YEAR[endM]} ${currentYear}`;

    const printWin = window.open('', '_blank', 'width=920,height=720');
    if (!printWin) {
      window.print();
      return;
    }

    const bodyRows = rowsInRange
      .map(
        (ex, i) => `
        <tr>
          <td class="mono">#${ex.serialNo || rowsInRange.length - i}</td>
          <td class="mono">${ex.expenseDate || ''}</td>
          <td><strong>${ex.notes || ex.title}</strong></td>
          <td>${ex.category || 'Expense'}</td>
          <td>${ex.recordedBy || officer.name}</td>
          <td class="num">৳ ${Number(ex.amount || 0).toLocaleString()}</td>
        </tr>
      `
      )
      .join('');

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Expense Report (${rangeLabel})</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 32px; color: #0f172a; max-width: 900px; margin: 0 auto; }
          .header { text-align: center; border-bottom: 3px solid #be123c; padding-bottom: 14px; margin-bottom: 18px; }
          .header h1 { margin: 0; font-size: 22px; color: #881337; }
          .header p { margin: 4px 0 0; font-size: 12px; color: #475569; }
          .meta { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; background: #fff1f2; border: 1px solid #fecdd3; border-radius: 10px; padding: 10px 14px; font-size: 12px; margin-bottom: 16px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
          th { background: #f1f5f9; font-weight: 700; }
          .mono { font-family: monospace; }
          .num { text-align: right; font-family: monospace; font-weight: 700; }
          .total td { background: #fff1f2; font-weight: 800; color: #be123c; font-size: 13px; }
          .sigs { margin-top: 44px; display: flex; justify-content: space-between; font-size: 12px; }
          .sig { border-top: 1px dashed #64748b; width: 200px; text-align: center; padding-top: 6px; }
          @media print { body { padding: 12px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Bornomala Ideal School (বর্ণমালা আইডিয়াল স্কুল)</h1>
          <p>Official Expense Ledger Statement &bull; ${rangeLabel}</p>
        </div>
        <div class="meta">
          <div><strong>Period:</strong> ${rangeLabel}</div>
          <div><strong>Total Vouchers:</strong> ${rowsInRange.length}</div>
          <div><strong>Prepared By:</strong> ${officer.name}</div>
          <div><strong>Total Expense:</strong> ৳ ${totalAmt.toLocaleString()}</div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Serial</th>
              <th>Date</th>
              <th>Note / Particular</th>
              <th>Category</th>
              <th>Approved By</th>
              <th class="num">Amount (৳)</th>
            </tr>
          </thead>
          <tbody>
            ${bodyRows || '<tr><td colspan="6" style="text-align:center">No expenses recorded in this month range.</td></tr>'}
            <tr class="total">
              <td colspan="5">Grand Total (${rangeLabel})</td>
              <td class="num">৳ ${totalAmt.toLocaleString()}</td>
            </tr>
          </tbody>
        </table>
        <div class="sigs">
          <div class="sig">Account Officer (${officer.name})</div>
          <div class="sig">Principal / Administrator</div>
        </div>
        <script>window.onload = function() { window.focus(); window.print(); };</script>
      </body>
      </html>
    `);
    printWin.document.close();
  };

  return (
    <div className="space-y-6">
      {/* ─── SECTION 1: RECORD EXPENSE ─── */}
      <section
        aria-labelledby="expense-create-heading"
        className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h2 id="expense-create-heading" className="font-bold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Plus className="w-4 h-4 text-rose-600" aria-hidden="true" />
              <span>1. Add New Expense</span>
            </h2>
            <p className="text-xs text-slate-400">
              Auto serial number, select or write a note, enter amount, and approve
            </p>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            Officer: {officer.name}
          </span>
        </div>

        {errorMsg && (
          <div role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleApproveExpense} className="space-y-4">
          {/* Preset Note Selector Chips */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Quick Select Note Category:
            </span>
            <div className="flex flex-wrap gap-2">
              {EXPENSE_NOTE_PRESETS.map(preset => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setNoteInput(preset)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    noteInput === preset
                      ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-rose-400'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            {/* Auto Serial Number */}
            <div className="md:col-span-2">
              <label htmlFor="exp-serial" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Serial # (Auto)
              </label>
              <input
                id="exp-serial"
                type="text"
                readOnly
                value={`#${String(nextSerialNo).padStart(2, '0')}`}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 font-mono font-extrabold text-indigo-600 dark:text-indigo-400 outline-none"
              />
            </div>

            {/* Note Box (write or select) */}
            <div className="md:col-span-4">
              <label htmlFor="exp-note" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Note (Write or Select) *
              </label>
              <input
                id="exp-note"
                type="text"
                list="expense-note-presets"
                required
                value={noteInput}
                onChange={e => setNoteInput(e.target.value)}
                placeholder="Select or write expense note..."
                className="w-full px-3 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:ring-2 focus:ring-rose-500"
              />
              <datalist id="expense-note-presets">
                {EXPENSE_NOTE_PRESETS.map(p => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>

            {/* Amount Box */}
            <div className="md:col-span-2">
              <label htmlFor="exp-amount" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Amount (৳) *
              </label>
              <input
                id="exp-amount"
                type="number"
                min="1"
                required
                value={amountInput}
                onChange={e => setAmountInput(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold text-sm outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            {/* Date */}
            <div className="md:col-span-2">
              <label htmlFor="exp-date" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Date
              </label>
              <input
                id="exp-date"
                type="date"
                value={expenseDate}
                onChange={e => setExpenseDate(e.target.value)}
                className="w-full px-2.5 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none"
              />
            </div>

            {/* Approve Button */}
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-extrabold shadow flex items-center justify-center gap-1.5 transition"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>{isSubmitting ? 'Saving...' : 'Approve'}</span>
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* ─── SECTION 2: EXPENSE HISTORY & MONTH-RANGE PRINT ─── */}
      <section
        aria-labelledby="expense-history-heading"
        className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 id="expense-history-heading" className="font-bold text-base text-slate-900 dark:text-slate-100">
              2. Expense History ({expenses.length})
            </h2>
            <p className="text-xs text-slate-400">
              Total Recorded: <strong className="text-rose-600">৳ {expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0).toLocaleString()}</strong>
            </p>
          </div>

          {/* Print Range Controls: Jan to Running Month OR Custom Month to Month */}
          <div className="flex flex-wrap items-center gap-2 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center bg-white dark:bg-slate-900 rounded-xl p-1 border border-slate-200 dark:border-slate-700 text-xs font-bold">
              <button
                type="button"
                onClick={() => setPrintMode('ytd')}
                className={`px-2.5 py-1 rounded-lg transition ${
                  printMode === 'ytd'
                    ? 'bg-slate-900 text-white dark:bg-indigo-600'
                    : 'text-slate-500'
                }`}
              >
                Jan – {MONTHS_OF_YEAR[runningMonthIdx]}
              </button>
              <button
                type="button"
                onClick={() => setPrintMode('custom')}
                className={`px-2.5 py-1 rounded-lg transition ${
                  printMode === 'custom'
                    ? 'bg-slate-900 text-white dark:bg-indigo-600'
                    : 'text-slate-500'
                }`}
              >
                Custom Months
              </button>
            </div>

            {printMode === 'custom' && (
              <div className="flex items-center gap-1.5 text-xs">
                <select
                  aria-label="From month"
                  value={fromMonth}
                  onChange={e => setFromMonth(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold outline-none"
                >
                  {MONTHS_OF_YEAR.map((m, idx) => (
                    <option key={m} value={idx}>
                      {m}
                    </option>
                  ))}
                </select>
                <span className="text-slate-400 font-bold">to</span>
                <select
                  aria-label="To month"
                  value={toMonth}
                  onChange={e => setToMonth(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold outline-none"
                >
                  {MONTHS_OF_YEAR.map((m, idx) => (
                    <option key={m} value={idx}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={handlePrintExpenses}
              className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print Expense Report</span>
            </button>
          </div>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label="Expense history ledger"
          className="responsive-table-wrap rounded-2xl border border-slate-200 dark:border-slate-800"
        >
          <table className="responsive-stack-table w-full text-left text-xs min-w-[600px]">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th scope="col" className="px-4 py-3 w-20">Serial #</th>
                <th scope="col" className="px-4 py-3">Date</th>
                <th scope="col" className="px-4 py-3">Note / Particular</th>
                <th scope="col" className="px-4 py-3">Approved By</th>
                <th scope="col" className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    No expenses recorded yet.
                  </td>
                </tr>
              ) : (
                expenses.map((ex, idx) => (
                  <tr key={ex.voucherNo || idx} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                    <td data-label="Serial #" className="px-4 py-3 font-mono font-bold text-indigo-600">
                      #{String(ex.serialNo || expenses.length - idx).padStart(2, '0')}
                    </td>
                    <td data-label="Date" className="px-4 py-3 font-mono text-slate-500">
                      {ex.expenseDate}
                    </td>
                    <td data-label="Note" className="px-4 py-3">
                      <div className="font-bold text-slate-800 dark:text-slate-100">
                        {ex.notes || ex.title}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {ex.category} &bull; {ex.voucherNo}
                      </div>
                    </td>
                    <td data-label="Approved By" className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {ex.recordedBy || officer.name}
                    </td>
                    <td data-label="Amount" className="px-4 py-3 text-right font-mono font-black text-rose-600">
                      ৳ {Number(ex.amount || 0).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
