'use client';

import React, { useMemo, useState } from 'react';
import { DollarSign, Printer, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { AdminKPI } from './AdminSharedUI';
import {
  getDhakaCurrentDateParts,
  MONTHS_OF_YEAR,
  parseDateYearMonth,
} from '@/components/accountant/accountantUtils';

interface AdminIncomeTabProps {
  payments: any[];
  expenses: any[];
  onDeleteExpense: (voucherNo: string) => void;
}

export default function AdminIncomeTab({
  payments,
  expenses,
  onDeleteExpense,
}: AdminIncomeTabProps) {
  const { year: currentYear, monthIndex: currentMonthIdx } = useMemo(
    () => getDhakaCurrentDateParts(),
    []
  );
  const [periodMode, setPeriodMode] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(currentMonthIdx);

  const periodLabel =
    periodMode === 'monthly'
      ? `${MONTHS_OF_YEAR[selectedMonthIdx]} ${selectedYear}`
      : `Full Year ${selectedYear}`;

  const { filteredPayments, filteredExpenses, incomeBreakdown, expenseBreakdown, totalInc, totalExp } =
    useMemo(() => {
      const fPay = payments.filter(p => {
        const ym = parseDateYearMonth(p.paymentDateIso, p.date || p.createdAt);
        if (!ym) return periodMode === 'yearly' && selectedYear === currentYear;
        if (ym.year !== selectedYear) return false;
        return periodMode === 'yearly' || ym.monthIndex === selectedMonthIdx;
      });

      const fExp = expenses.filter(ex => {
        const ym = parseDateYearMonth(ex.expenseDate, ex.createdAt);
        if (!ym) return periodMode === 'yearly' && selectedYear === currentYear;
        if (ym.year !== selectedYear) return false;
        return periodMode === 'yearly' || ym.monthIndex === selectedMonthIdx;
      });

      const incMap: Record<string, number> = {};
      fPay.forEach(p => {
        const key = p.method ? `Payments (${p.method})` : 'Fee Collections';
        incMap[key] = (incMap[key] || 0) + (Number(p.amount) || 0);
      });
      const incList = Object.entries(incMap).map(([cat, amt]) => ({ cat, amt }));

      const expMap: Record<string, number> = {};
      fExp.forEach(ex => {
        const key = ex.category || 'Supplies & Other';
        expMap[key] = (expMap[key] || 0) + (Number(ex.amount) || 0);
      });
      const expList = Object.entries(expMap).map(([cat, amt]) => ({ cat, amt }));

      const incTotal = incList.reduce((s, r) => s + r.amt, 0);
      const expTotal = expList.reduce((s, r) => s + r.amt, 0);

      return {
        filteredPayments: fPay,
        filteredExpenses: fExp,
        incomeBreakdown: incList,
        expenseBreakdown: expList,
        totalInc: incTotal,
        totalExp: expTotal,
      };
    }, [payments, expenses, periodMode, selectedYear, selectedMonthIdx, currentYear]);

  const handlePrintPDF = () => {
    const printWin = window.open('', '_blank', 'width=920,height=700');
    if (!printWin) return;
    const netBalance = totalInc - totalExp;
    const todayStr = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const incRows = incomeBreakdown
      .map(r => `<tr><td>${r.cat}</td><td class="num inc">৳ ${r.amt.toLocaleString('en-BD')}</td></tr>`)
      .join('');
    const expRows = expenseBreakdown
      .map(r => `<tr><td>${r.cat}</td><td class="num exp">৳ ${r.amt.toLocaleString('en-BD')}</td></tr>`)
      .join('');
    const voucherRows = filteredExpenses
      .map(
        ex => `
      <tr>
        <td style="font-family:monospace">${ex.voucherNo}</td>
        <td>${ex.title}<br/><small style="color:#64748b">${ex.category}</small></td>
        <td>${ex.expenseDate} &bull; ${ex.paymentMethod}</td>
        <td class="num exp">৳ ${Number(ex.amount || 0).toLocaleString('en-BD')}</td>
      </tr>`
      )
      .join('');

    printWin.document.write(`
      <!doctype html>
      <html>
      <head>
        <title>Bornomala Ideal School - ${periodLabel} Financial Statement</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b; padding: 28px; }
          .header { text-align: center; border-bottom: 3px solid #1e1b4b; padding-bottom: 14px; margin-bottom: 22px; }
          .header h1 { margin: 0; font-size: 22px; color: #1e1b4b; }
          .header p { margin: 4px 0 0; color: #64748b; font-size: 12px; }
          .badge { display: inline-block; background: #eef2ff; color: #3730a3; padding: 3px 10px; border-radius: 99px; font-size: 11px; font-weight: 700; margin-top: 8px; }
          .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 24px; }
          .card { border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; background: #f8fafc; }
          .card .label { font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 700; }
          .card .val { font-size: 20px; font-weight: 800; margin-top: 4px; }
          .inc { color: #059669; } .exp { color: #e11d48; }
          .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
          th, td { border-bottom: 1px solid #e2e8f0; padding: 8px 6px; text-align: left; }
          th { background: #f1f5f9; font-weight: 700; color: #475569; }
          .num { text-align: right; font-weight: 700; font-family: monospace; }
          .footer { margin-top: 36px; display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }
          .sig { border-top: 1px dashed #94a3b8; padding-top: 6px; width: 180px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Bornomala Ideal School (বর্ণমালা আইডিয়াল স্কুল)</h1>
          <p>Mehedibag, Gonjopara Road, Khagrachari Sadar, Khagrachari - 4400 &bull; EIIN: 0 &bull; Code: 0 &bull; Generated on ${todayStr}</p>
          <span class="badge">${periodMode.toUpperCase()} INCOME &amp; EXPENSE STATEMENT (${periodLabel})</span>
        </div>
        <div class="summary">
          <div class="card"><div class="label">Total Income</div><div class="val inc">৳ ${totalInc.toLocaleString('en-BD')}</div></div>
          <div class="card"><div class="label">Total Expenses</div><div class="val exp">৳ ${totalExp.toLocaleString('en-BD')}</div></div>
          <div class="card"><div class="label">Net Balance</div><div class="val" style="color:${netBalance >= 0 ? '#059669' : '#e11d48'}">৳ ${netBalance.toLocaleString('en-BD')}</div></div>
        </div>
        <div class="grid2">
          <div><h3>Income Breakdown</h3><table><thead><tr><th>Source</th><th class="num">Amount</th></tr></thead><tbody>${incRows || '<tr><td colspan="2">No income recorded</td></tr>'}</tbody></table></div>
          <div><h3>Expense Breakdown</h3><table><thead><tr><th>Category</th><th class="num">Amount</th></tr></thead><tbody>${expRows || '<tr><td colspan="2">No expenses recorded</td></tr>'}</tbody></table></div>
        </div>
        <h3>Expense Vouchers (${filteredExpenses.length})</h3>
        <table><thead><tr><th>Voucher #</th><th>Title &amp; Category</th><th>Date &amp; Method</th><th class="num">Amount</th></tr></thead><tbody>${voucherRows || '<tr><td colspan="4">No expense vouchers in period</td></tr>'}</tbody></table>
        <div class="footer"><div class="sig">Accounts Officer</div><div class="sig">Principal Approval</div></div>
        <script>window.onload = () => { window.print(); };</script>
      </body>
      </html>
    `);
    printWin.document.close();
  };

  return (
    <div className="space-y-6">
      {/* Header + Monthly / Yearly Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-900 px-5 py-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
        <div>
          <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">
            {periodMode === 'monthly' ? 'Monthly' : 'Yearly'} Income &amp; Expense Ledger ({periodLabel})
          </h3>
          <p className="text-xs text-gray-400">
            Switch between Monthly and Yearly financial breakdown or export PDF
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setPeriodMode('monthly')}
              className={`px-3 py-1.5 rounded-lg transition ${
                periodMode === 'monthly'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-gray-600 dark:text-slate-300'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setPeriodMode('yearly')}
              className={`px-3 py-1.5 rounded-lg transition ${
                periodMode === 'yearly'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-gray-600 dark:text-slate-300'
              }`}
            >
              Yearly
            </button>
          </div>

          {periodMode === 'monthly' && (
            <select
              value={selectedMonthIdx}
              onChange={e => setSelectedMonthIdx(Number(e.target.value))}
              aria-label="Select month"
              className="border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 text-xs font-semibold outline-none"
            >
              {MONTHS_OF_YEAR.map((m, idx) => (
                <option key={m} value={idx}>
                  {m}
                </option>
              ))}
            </select>
          )}

          <select
            value={selectedYear}
            onChange={e => setSelectedYear(Number(e.target.value))}
            aria-label="Select year"
            className="border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 text-xs font-semibold outline-none"
          >
            {[currentYear - 1, currentYear, currentYear + 1].map(y => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handlePrintPDF}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow transition"
          >
            <Printer size={16} />
            <span>Print PDF</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <AdminKPI
          label={`Total Income (${periodLabel})`}
          value={`৳ ${totalInc.toLocaleString('en-BD')}`}
          icon={TrendingUp}
          color="bg-emerald-500"
          sub={`${filteredPayments.length} receipts`}
        />
        <AdminKPI
          label={`Total Expenses (${periodLabel})`}
          value={`৳ ${totalExp.toLocaleString('en-BD')}`}
          icon={TrendingDown}
          color="bg-rose-500"
          sub={`${filteredExpenses.length} vouchers`}
        />
        <AdminKPI
          label={`Net Balance (${periodLabel})`}
          value={`৳ ${(totalInc - totalExp).toLocaleString('en-BD')}`}
          icon={DollarSign}
          color={totalInc >= totalExp ? 'bg-green-600' : 'bg-red-600'}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="font-bold text-gray-800 dark:text-slate-100 flex items-center gap-2">
            <TrendingUp size={18} className="text-emerald-500" />
            Income Breakdown
          </h3>
          <div className="space-y-3">
            {incomeBreakdown.length === 0 ? (
              <p className="text-xs text-gray-400">No payments recorded for {periodLabel}.</p>
            ) : (
              incomeBreakdown.map(r => (
                <div key={r.cat} className="flex items-center justify-between text-xs sm:text-sm">
                  <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                    <span className="text-gray-700 dark:text-slate-300 truncate w-28 sm:w-36 shrink-0">
                      {r.cat}
                    </span>
                    <div className="flex-1 h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${totalInc > 0 ? (r.amt / totalInc) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                  <span className="font-bold text-gray-800 dark:text-slate-100 ml-3 shrink-0">
                    ৳{r.amt.toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
          <p className="pt-3 border-t border-gray-100 dark:border-slate-800 text-right font-black text-emerald-600 text-sm">
            Total: ৳{totalInc.toLocaleString()}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="font-bold text-gray-800 dark:text-slate-100 flex items-center gap-2">
            <TrendingDown size={18} className="text-rose-500" />
            Expense Breakdown
          </h3>
          <div className="space-y-3">
            {expenseBreakdown.length === 0 ? (
              <p className="text-xs text-gray-400">No expenses recorded for {periodLabel}.</p>
            ) : (
              expenseBreakdown.map(r => (
                <div key={r.cat} className="flex items-center justify-between text-xs sm:text-sm">
                  <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                    <span className="text-gray-700 dark:text-slate-300 truncate w-28 sm:w-36 shrink-0">
                      {r.cat}
                    </span>
                    <div className="flex-1 h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-rose-400 rounded-full"
                        style={{ width: `${totalExp > 0 ? (r.amt / totalExp) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                  <span className="font-bold text-gray-800 dark:text-slate-100 ml-3 shrink-0">
                    ৳{r.amt.toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
          <p className="pt-3 border-t border-gray-100 dark:border-slate-800 text-right font-black text-rose-600 text-sm">
            Total: ৳{totalExp.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Recorded Expense Vouchers */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">
          Recorded Expense Vouchers — {periodLabel} ({filteredExpenses.length})
        </h3>
        <div tabIndex={0} role="region" aria-label="Recorded Expense Vouchers" className="responsive-table-wrap">
          <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[600px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                <th scope="col" className="text-left px-4 py-3 font-semibold">Voucher #</th>
                <th scope="col" className="text-left px-4 py-3 font-semibold">Title &amp; Category</th>
                <th scope="col" className="text-left px-4 py-3 font-semibold">Date &amp; Method</th>
                <th scope="col" className="text-right px-4 py-3 font-semibold">Amount</th>
                <th scope="col" className="text-right px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-6 text-gray-400 text-xs">
                    No expense vouchers recorded for {periodLabel}.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((ex: any, i: number) => (
                  <tr key={ex.voucherNo || i} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                    <td data-label="Voucher #" className="px-4 py-3 font-mono text-xs font-semibold text-indigo-600">
                      {ex.voucherNo}
                    </td>
                    <td data-label="Title" className="px-4 py-3">
                      <div className="font-bold text-gray-800 dark:text-slate-100">{ex.title}</div>
                      <div className="text-[11px] text-gray-400">{ex.category}</div>
                    </td>
                    <td data-label="Date & Method" className="px-4 py-3 text-xs text-gray-500">
                      {ex.expenseDate} &bull; {ex.paymentMethod}
                    </td>
                    <td data-label="Amount" className="px-4 py-3 text-right font-bold text-rose-600">
                      ৳{Number(ex.amount || 0).toLocaleString()}
                    </td>
                    <td data-label="Action" className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(ex.voucherNo)}
                        className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 text-red-500"
                        aria-label={`Delete expense ${ex.voucherNo}`}
                        title="Delete Expense"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
