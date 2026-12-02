'use client';

import React, { useMemo } from 'react';
import {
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

  return (
    <div className="space-y-6">
      {/* 8 Requested Dashboard KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <AdminKPI
          label="Total Students"
          value={students.length}
          icon={GraduationCap}
          color="bg-indigo-500"
          sub="Enrolled active directory"
        />
        <AdminKPI
          label="Total Teachers"
          value={teachers.length}
          icon={Users}
          color="bg-purple-500"
          sub="Assigned academic faculty"
        />
        <AdminKPI
          label="Total Staffs"
          value={staff.length}
          icon={Briefcase}
          color="bg-cyan-600"
          sub="Administrative & support"
        />
        <AdminKPI
          label="Today's Present"
          value={todayPresent}
          icon={UserCheck}
          color="bg-emerald-500"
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
          color="bg-rose-500"
          sub="Recorded today"
        />
        <AdminKPI
          label={`Total Revenue (${runningYear})`}
          value={`৳ ${runningYearFinance.totalRevenue.toLocaleString('en-BD')}`}
          icon={TrendingUp}
          color="bg-teal-500"
          sub={`${runningYearFinance.revenueCount} receipts this year`}
        />
        <AdminKPI
          label={`Total Expenses (${runningYear})`}
          value={`৳ ${runningYearFinance.totalExpenses.toLocaleString('en-BD')}`}
          icon={TrendingDown}
          color="bg-orange-500"
          sub={`${runningYearFinance.expenseCount} vouchers this year`}
        />
        <AdminKPI
          label={`Net Balance (${runningYear})`}
          value={`৳ ${runningYearFinance.netBalance.toLocaleString('en-BD')}`}
          icon={DollarSign}
          color={runningYearFinance.netBalance >= 0 ? 'bg-green-600' : 'bg-rose-600'}
          sub="Running year net position"
        />
      </div>

      {/* Monthly Revenue vs Expenses Graph (Running Year) & Recent Payments (5) Row-by-Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">
                Monthly Revenue vs Expenses ({runningYear})
              </h3>
              <p className="text-[11px] text-gray-400">
                January to {MONTHS_OF_YEAR[runningMonthIdx]} {runningYear}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('income')}
              className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
            >
              <span>Full Ledger</span>
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {runningYearFinance.monthlySeries.map(d => (
              <div key={d.month} className="flex items-center gap-2 sm:gap-3 text-xs">
                <span className="w-8 text-gray-500 font-bold shrink-0">{d.month}</span>
                <div className="flex-1 space-y-1">
                  <div className="h-2.5 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full transition-all"
                      style={{
                        width: `${d.revenue > 0 ? Math.max(4, (d.revenue / runningYearFinance.maxBarValue) * 100) : 0}%`,
                      }}
                      title={`Revenue: ৳${d.revenue.toLocaleString()}`}
                    />
                  </div>
                  <div className="h-2.5 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-orange-400 rounded-full transition-all"
                      style={{
                        width: `${d.expenses > 0 ? Math.max(4, (d.expenses / runningYearFinance.maxBarValue) * 100) : 0}%`,
                      }}
                      title={`Expenses: ৳${d.expenses.toLocaleString()}`}
                    />
                  </div>
                </div>
                <div className="text-right font-mono text-[11px] shrink-0 w-28">
                  <div className="font-bold text-indigo-600 dark:text-indigo-400">
                    +৳{d.revenue.toLocaleString()}
                  </div>
                  <div className="text-orange-500">
                    -৳{d.expenses.toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-4 pt-2 border-t border-gray-100 dark:border-slate-800 text-xs text-gray-500">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-indigo-500 rounded" /> Revenue
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-orange-400 rounded" /> Expenses
            </span>
          </div>
        </div>

        {/* Recent Payments (5) Row-by-Row View */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">
              Recent Payments (Latest 5)
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('income')}
              className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
            >
              <span>View All</span>
              <ChevronRight size={14} />
            </button>
          </div>
          <div tabIndex={0} role="region" aria-label="Recent 5 Payments" className="responsive-table-wrap">
            <table className="w-full text-xs min-w-[440px]">
              <thead>
                <tr className="text-left text-gray-400 border-b border-gray-100 dark:border-slate-800">
                  <th scope="col" className="pb-2 font-semibold">Student</th>
                  <th scope="col" className="pb-2 font-semibold">Method / Trx</th>
                  <th scope="col" className="pb-2 font-semibold">Date</th>
                  <th scope="col" className="pb-2 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-gray-400">
                      No payments recorded yet.
                    </td>
                  </tr>
                ) : (
                  payments.slice(0, 5).map((p: any, i: number) => (
                    <tr key={p.receiptNo || i} className="hover:bg-gray-50/60 dark:hover:bg-slate-800/30">
                      <td className="py-2.5 pr-2 font-bold text-gray-800 dark:text-slate-100">
                        {p.studentName}
                      </td>
                      <td className="py-2.5 pr-2 text-gray-500">
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400">{p.method}</span>
                        <span className="block text-[10px] font-mono text-gray-400">
                          {p.securityCode ? `Code: ${p.securityCode}` : p.trxId || '-'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-2 text-gray-400 font-mono text-[11px]">
                        {p.paymentDateIso || String(p.date || '').split(' ')[0]}
                      </td>
                      <td className="py-2.5 text-right font-black text-emerald-600 font-mono">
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

      {/* Recent Admissions (5) Row-by-Row View */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">
            Recent Admissions (Latest 5)
          </h3>
          <button
            type="button"
            onClick={() => onNavigateTab('admissions')}
            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
          >
            <span>Manage All ({pendingAdmissionsCount} pending)</span>
            <ChevronRight size={14} />
          </button>
        </div>
        <div tabIndex={0} role="region" aria-label="Recent 5 Admission Applications" className="responsive-table-wrap">
          <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[550px]">
            <thead>
              <tr className="text-left text-gray-400 border-b border-gray-100 dark:border-slate-800">
                <th scope="col" className="pb-2 font-semibold">Applicant</th>
                <th scope="col" className="pb-2 font-semibold">Class</th>
                <th scope="col" className="pb-2 font-semibold">Parent / Contact</th>
                <th scope="col" className="pb-2 font-semibold">Date</th>
                <th scope="col" className="pb-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
              {admissions.slice(0, 5).map((a: any, i: number) => (
                <tr
                  key={a.appId || i}
                  className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40 cursor-pointer"
                  onClick={() => onNavigateTab('admissions')}
                >
                  <td data-label="Applicant" className="py-2.5 font-bold text-gray-800 dark:text-slate-100">
                    {a.studentName || a.name}
                  </td>
                  <td data-label="Class" className="py-2.5 text-gray-600 dark:text-slate-300">
                    {a.applyingClass || `Class ${a.class}`}
                  </td>
                  <td data-label="Parent" className="py-2.5 text-gray-600 dark:text-slate-300">
                    {a.fatherName || a.guardianName || '-'}
                  </td>
                  <td data-label="Date" className="py-2.5 text-gray-400 font-mono text-[11px]">
                    {a.date}
                  </td>
                  <td data-label="Status" className="py-2.5">
                    <AdminBadge
                      text={a.status}
                      color={
                        a.status === 'Approved'
                          ? 'bg-emerald-100 text-emerald-700'
                          : a.status === 'Rejected'
                          ? 'bg-red-100 text-red-700'
                          : a.status === 'Under Review'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-amber-100 text-amber-700'
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
