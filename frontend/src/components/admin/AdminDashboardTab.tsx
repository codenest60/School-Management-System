'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Briefcase,
  ChevronRight,
  DollarSign,
  GraduationCap,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { AdminBadge, AdminKPI } from './AdminSharedUI';
import {
  getDhakaCurrentDateParts,
  MONTHS_OF_YEAR,
  parseDateYearMonth,
} from '@/components/accountant/accountantUtils';

interface AdminDashboardTabProps {
  students: any[];
  teachers: any[];
  staff: any[];
  todayPresent: number;
  todayAbsent: number;
  payments: any[];
  expenses: any[];
  admissions: any[];
  onNavigateTab: (tab: any) => void;
}

const admissionStatusBadge = (status?: string) => {
  if (status === 'Approved') {
    return 'bg-[#cce8dc] text-[#0f5132] border border-[#9fd4bd] dark:bg-emerald-950/60 dark:text-emerald-300';
  }
  if (status === 'Rejected') {
    return 'bg-[#f6d5d9] text-[#842029] border border-[#e5aeb5] dark:bg-rose-950/60 dark:text-rose-300';
  }
  if (status === 'Under Review') {
    return 'bg-[#cde6f7] text-[#0c4a6e] border border-[#9cc9e8] dark:bg-sky-950/50 dark:text-sky-300';
  }
  return 'bg-[#f7e7c8] text-[#7a4b00] border border-[#e7ca91] dark:bg-amber-950/50 dark:text-amber-300';
};

export default function AdminDashboardTab({
  students,
  teachers,
  staff,
  todayPresent,
  todayAbsent,
  payments,
  expenses,
  admissions,
  onNavigateTab,
}: AdminDashboardTabProps) {
  const [selectedAdmissionIdx, setSelectedAdmissionIdx] = useState(0);

  const { year: runningYear, monthIndex: runningMonthIdx } = useMemo(
    () => getDhakaCurrentDateParts(),
    []
  );

  const runningYearFinance = useMemo(() => {
    let totalRevenue = 0;
    let revenueCount = 0;
    for (const p of payments) {
      const ym = parseDateYearMonth(p.paymentDateIso, p.date || p.createdAt);
      if (!ym || ym.year === runningYear) {
        totalRevenue += Number(p.amount) || 0;
        revenueCount += 1;
      }
    }

    let totalExpenses = 0;
    let expenseCount = 0;
    for (const ex of expenses) {
      const ym = parseDateYearMonth(ex.expenseDate, ex.createdAt);
      if (!ym || ym.year === runningYear) {
        totalExpenses += Number(ex.amount) || 0;
        expenseCount += 1;
      }
    }

    const monthlySeries = [];
    for (let m = 0; m <= runningMonthIdx; m += 1) {
      const mRev = payments.reduce((sum, p) => {
        const ym = parseDateYearMonth(p.paymentDateIso, p.date || p.createdAt);
        if (ym && ym.year === runningYear && ym.monthIndex === m) {
          return sum + (Number(p.amount) || 0);
        }
        return sum;
      }, 0);
      const mExp = expenses.reduce((sum, ex) => {
        const ym = parseDateYearMonth(ex.expenseDate, ex.createdAt);
        if (ym && ym.year === runningYear && ym.monthIndex === m) {
          return sum + (Number(ex.amount) || 0);
        }
        return sum;
      }, 0);
      monthlySeries.push({
        month: MONTHS_OF_YEAR[m].slice(0, 3),
        fullName: MONTHS_OF_YEAR[m],
        revenue: mRev,
        expenses: mExp,
      });
    }

    const maxBarValue = Math.max(
      1,
      ...monthlySeries.map(d => Math.max(d.revenue, d.expenses))
    );

    return {
      totalRevenue,
      revenueCount,
      totalExpenses,
      expenseCount,
      netBalance: totalRevenue - totalExpenses,
      monthlySeries,
      maxBarValue,
    };
  }, [payments, expenses, runningYear, runningMonthIdx]);

  const pendingAdmissionsCount = useMemo(
    () => admissions.filter(a => a.status !== 'Approved' && a.status !== 'Rejected').length,
    [admissions]
  );

  const visibleAdmissions = admissions.slice(0, 5);
  const activeAdmission =
    visibleAdmissions[selectedAdmissionIdx] || visibleAdmissions[0] || null;

  return (
    <div className="space-y-6">
      {/* Editorial Hero Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#456885] dark:text-slate-400">
            Your School Operations
          </p>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#0f2942] dark:text-white tracking-tight mt-1 leading-tight">
            Clear records. Connected campus.
          </h1>
          <p className="text-sm text-[#3f627e] dark:text-slate-400 mt-1">
            Review students, admissions, attendance, and school finances in one place.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('fees')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0369a1] hover:bg-[#075985] text-white text-xs sm:text-sm font-semibold shadow-sm shadow-sky-900/20 dark:shadow-none transition shrink-0"
        >
          <span>Manage fees</span>
          <ArrowUpRight size={16} />
        </button>
      </div>

      {/* 8 Calm Minimal KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <AdminKPI
          label="Total Students"
          value={students.length}
          icon={GraduationCap}
          sub="Enrolled active directory"
        />
        <AdminKPI
          label="Total Teachers"
          value={teachers.length}
          icon={Users}
          sub="Assigned academic faculty"
        />
        <AdminKPI
          label="Total Staffs"
          value={staff.length}
          icon={Briefcase}
          sub="Administrative & support"
        />
        <AdminKPI
          label="Today's Present"
          value={todayPresent}
          icon={UserCheck}
          sub={
            students.length > 0
              ? `${((todayPresent / students.length) * 100).toFixed(1)}% attendance`
              : '0% today'
          }
        />
        <AdminKPI
          label="Today's Absent"
          value={todayAbsent}
          icon={UserX}
          sub="Recorded today"
        />
        <AdminKPI
          label={`Total Revenue (${runningYear})`}
          value={`৳ ${runningYearFinance.totalRevenue.toLocaleString('en-BD')}`}
          icon={TrendingUp}
          sub={`${runningYearFinance.revenueCount} receipts this year`}
        />
        <AdminKPI
          label={`Total Expenses (${runningYear})`}
          value={`৳ ${runningYearFinance.totalExpenses.toLocaleString('en-BD')}`}
          icon={TrendingDown}
          sub={`${runningYearFinance.expenseCount} vouchers this year`}
        />
        <AdminKPI
          label={`Net Balance (${runningYear})`}
          value={`৳ ${runningYearFinance.netBalance.toLocaleString('en-BD')}`}
          icon={DollarSign}
          sub="Running year net position"
        />
      </div>

      {/* Editorial Split Workspace: Admissions Table + Live Details Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="lg:col-span-8 bg-[#f2f7fb] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-[#bfd6e8] dark:border-slate-800 shadow-[0_2px_6px_rgba(12,74,110,0.06)] flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#52718c]">
                Your Workspace
              </p>
              <h3 className="text-lg sm:text-xl font-bold text-[#0f2942] dark:text-slate-100 mt-0.5">
                Recent Admissions
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-[#d4e8f7] dark:bg-sky-950/60 border border-[#b2d2e9] dark:border-sky-900/60 text-[#0c4a6e] dark:text-sky-300 text-xs font-semibold">
                {admissions.length} records
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab('admissions')}
                className="text-xs font-semibold text-[#0369a1] dark:text-sky-400 hover:text-[#075985] flex items-center gap-0.5"
              >
                <span>View all</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          <div tabIndex={0} role="region" aria-label="Recent 5 Admission Applications" className="responsive-table-wrap flex-1">
            <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[520px]">
              <thead>
                <tr className="text-left text-[11px] font-bold text-[#1e3a5f] dark:text-slate-400 bg-[#d8e8f4] dark:bg-slate-800/70">
                  <th scope="col" className="py-2.5 px-3.5 rounded-l-xl">Applicant</th>
                  <th scope="col" className="py-2.5 px-3">Class</th>
                  <th scope="col" className="py-2.5 px-3">Parent / Contact</th>
                  <th scope="col" className="py-2.5 px-3.5 rounded-r-xl text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d5e5f1] dark:divide-slate-800">
                {visibleAdmissions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-[#52718c] text-xs">
                      No admission applications yet.
                    </td>
                  </tr>
                ) : (
                  visibleAdmissions.map((a: any, i: number) => {
                    const isSelected = activeAdmission && (activeAdmission.appId || activeAdmission) === (a.appId || a);
                    return (
                      <tr
                        key={a.appId || i}
                        onClick={() => setSelectedAdmissionIdx(i)}
                        className={`cursor-pointer transition ${
                          isSelected
                            ? 'bg-[#dcecf8] dark:bg-sky-950/30'
                            : 'hover:bg-[#e5f0f9] dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td data-label="Applicant" className="py-3.5 px-3.5 font-semibold text-[#0f2942] dark:text-slate-100">
                          {a.studentName || a.name}
                          <span className="block text-[11px] font-mono font-normal text-[#52718c] mt-0.5">
                            {a.appId || `APP-${String(i + 1).padStart(3, '0')}`}
                          </span>
                        </td>
                        <td data-label="Class" className="py-3.5 px-3 text-[#33506b] dark:text-slate-300">
                          {a.applyingClass || `Class ${a.class}`}
                        </td>
                        <td data-label="Parent" className="py-3.5 px-3 text-[#33506b] dark:text-slate-300">
                          {a.fatherName || a.guardianName || '-'}
                        </td>
                        <td data-label="Status" className="py-3.5 px-3.5 text-right">
                          <AdminBadge
                            text={a.status || 'Pending'}
                            color={admissionStatusBadge(a.status)}
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-4 bg-[#f2f7fb] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-[#bfd6e8] dark:border-slate-800 shadow-[0_2px_6px_rgba(12,74,110,0.06)] flex flex-col">
          <div className="mb-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#52718c]">
              Application Document
            </p>
            <h3 className="text-lg sm:text-xl font-bold text-[#0f2942] dark:text-slate-100 mt-0.5">
              Admission details
            </h3>
            <p className="text-xs text-[#4a6d8a] dark:text-slate-400 mt-1">
              {activeAdmission
                ? `${activeAdmission.appId || 'Pending ID'} · ${activeAdmission.studentName || activeAdmission.name}`
                : `${pendingAdmissionsCount} pending applications`}
            </p>
          </div>

          <div className="flex-1 rounded-2xl bg-[#e4eff8] dark:bg-slate-800/40 border border-[#c1d7e8] dark:border-slate-700/70 p-4 space-y-4 text-xs">
            {activeAdmission ? (
              <>
                <div className="pb-3 border-b border-[#c5dbea] dark:border-slate-700/60">
                  <p className="text-sm font-bold text-[#0f2942] dark:text-slate-100">
                    {activeAdmission.studentName || activeAdmission.name}
                  </p>
                  <p className="text-[#3f627e] dark:text-slate-400 mt-0.5">
                    Applying for {activeAdmission.applyingClass || `Class ${activeAdmission.class}`}
                  </p>
                </div>

                <div>
                  <p className="font-bold text-[#1e3a5f] dark:text-slate-200">Guardian &amp; Contact</p>
                  <p className="text-[#33506b] dark:text-slate-400 mt-0.5">
                    {activeAdmission.fatherName || activeAdmission.guardianName || 'Not provided'}
                  </p>
                  {activeAdmission.phone && (
                    <p className="text-[#3f627e] dark:text-slate-400 font-mono mt-0.5">
                      {activeAdmission.phone}
                    </p>
                  )}
                </div>

                <div>
                  <p className="font-bold text-[#1e3a5f] dark:text-slate-200">Submitted date</p>
                  <p className="text-[#33506b] dark:text-slate-400 mt-0.5 font-mono">
                    {activeAdmission.date || '—'}
                  </p>
                </div>

                <div>
                  <p className="font-bold text-[#1e3a5f] dark:text-slate-200">Next step</p>
                  <p className="text-[#33506b] dark:text-slate-400 mt-0.5 leading-relaxed">
                    {activeAdmission.status === 'Approved'
                      ? 'Application approved. Ready for class roll assignment.'
                      : activeAdmission.status === 'Rejected'
                      ? 'Marked as rejected in the admissions log.'
                      : 'Review documents and approve or schedule admission test.'}
                  </p>
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center py-8 text-[#52718c]">
                <GraduationCap size={24} className="text-[#0284c7] mb-2" />
                <p className="font-semibold text-[#1e3a5f] dark:text-slate-300">No applications selected</p>
                <p className="text-[11px] mt-1">New online applications will appear here for review.</p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('admissions')}
            className="mt-4 w-full py-2.5 rounded-xl bg-[#d4e8f7] hover:bg-[#bddcf3] dark:bg-sky-950/50 dark:hover:bg-sky-950 border border-[#a8cde8] dark:border-sky-800 text-[#0c4a6e] dark:text-sky-300 text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <span>Open Admissions ({pendingAdmissionsCount} pending)</span>
            <ArrowUpRight size={14} />
          </button>
        </div>
      </div>

      {/* Monthly Revenue vs Expenses & Recent Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <div className="bg-[#f2f7fb] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-[#bfd6e8] dark:border-slate-800 shadow-[0_2px_6px_rgba(12,74,110,0.06)] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#52718c]">
                Finance Overview
              </p>
              <h3 className="font-bold text-[#0f2942] dark:text-slate-100 text-base mt-0.5">
                Revenue vs Expenses ({runningYear})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('income')}
              className="text-xs font-semibold text-[#0369a1] dark:text-sky-400 hover:text-[#075985] flex items-center gap-0.5"
            >
              <span>Full Ledger</span>
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {runningYearFinance.monthlySeries.map(d => (
              <div key={d.month} className="flex items-center gap-2.5 sm:gap-3 text-xs">
                <span className="w-8 text-[#3f627e] font-semibold shrink-0">{d.month}</span>
                <div className="flex-1 space-y-1.5">
                  <div className="h-2 bg-[#d9e9f5] dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0284c7] rounded-full transition-all"
                      style={{
                        width: `${d.revenue > 0 ? Math.max(4, (d.revenue / runningYearFinance.maxBarValue) * 100) : 0}%`,
                      }}
                      title={`Revenue: ৳${d.revenue.toLocaleString()}`}
                    />
                  </div>
                  <div className="h-2 bg-[#d9e9f5] dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#7c96ac] dark:bg-slate-600 rounded-full transition-all"
                      style={{
                        width: `${d.expenses > 0 ? Math.max(4, (d.expenses / runningYearFinance.maxBarValue) * 100) : 0}%`,
                      }}
                      title={`Expenses: ৳${d.expenses.toLocaleString()}`}
                    />
                  </div>
                </div>
                <div className="text-right font-mono text-[11px] shrink-0 w-28 tabular-nums">
                  <div className="font-semibold text-[#0369a1] dark:text-sky-400">
                    +৳{d.revenue.toLocaleString()}
                  </div>
                  <div className="text-[#52718c]">
                    -৳{d.expenses.toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-4 pt-3 border-t border-[#d5e5f1] dark:border-slate-800 text-xs text-[#3f627e]">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#0284c7] rounded-full" /> Revenue
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#7c96ac] dark:bg-slate-600 rounded-full" /> Expenses
            </span>
          </div>
        </div>

        {/* Recent Payments (5) Row-by-Row View */}
        <div className="bg-[#f2f7fb] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-[#bfd6e8] dark:border-slate-800 shadow-[0_2px_6px_rgba(12,74,110,0.06)] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#52718c]">
                Recent Receipts
              </p>
              <h3 className="font-bold text-[#0f2942] dark:text-slate-100 text-base mt-0.5">
                Recent Payments
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('income')}
              className="text-xs font-semibold text-[#0369a1] dark:text-sky-400 hover:text-[#075985] flex items-center gap-0.5"
            >
              <span>View All</span>
              <ChevronRight size={14} />
            </button>
          </div>
          <div tabIndex={0} role="region" aria-label="Recent 5 Payments" className="responsive-table-wrap">
            <table className="w-full text-xs min-w-[420px]">
              <thead>
                <tr className="text-left text-[11px] font-bold text-[#1e3a5f] bg-[#d8e8f4] dark:bg-slate-800/70">
                  <th scope="col" className="py-2.5 px-3 rounded-l-xl">Student</th>
                  <th scope="col" className="py-2.5 px-3">Method</th>
                  <th scope="col" className="py-2.5 px-3">Date</th>
                  <th scope="col" className="py-2.5 px-3 rounded-r-xl text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d5e5f1] dark:divide-slate-800">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-[#52718c]">
                      No payments recorded yet.
                    </td>
                  </tr>
                ) : (
                  payments.slice(0, 5).map((p: any, i: number) => (
                    <tr key={p.receiptNo || i} className="hover:bg-[#e5f0f9] dark:hover:bg-slate-800/30 transition">
                      <td className="py-3 px-3 font-semibold text-[#0f2942] dark:text-slate-100">
                        {p.studentName}
                      </td>
                      <td className="py-3 px-3 text-[#33506b]">
                        <span className="font-semibold text-[#0369a1] dark:text-sky-400">{p.method}</span>
                        <span className="block text-[10px] font-mono text-[#52718c]">
                          {p.securityCode ? `Code: ${p.securityCode}` : p.trxId || '-'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#52718c] font-mono text-[11px]">
                        {p.paymentDateIso || String(p.date || '').split(' ')[0]}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-[#0369a1] dark:text-sky-400 font-mono tabular-nums">
                        ৳{Number(p.amount || 0).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
