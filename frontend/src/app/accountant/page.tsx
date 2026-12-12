'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  Banknote,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  DollarSign,
  Layers,
  LogOut,
  Menu,
  Printer,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  api,
  INITIAL_CLASSES,
  INITIAL_EXAM_FEES,
  INITIAL_EXPENSES,
  INITIAL_FEE_STRUCTURES,
  INITIAL_PAYMENTS,
  INITIAL_STUDENTS,
} from '@/lib/api';
import { getPortalPathForRole, clearStoredSession } from '@/components/shared/AutoLogoutBanner';
import { getAuthSessionRaw } from '@/lib/authSession';
import { useHistoryBackClose, useUrlTab } from '@/lib/useUrlTab';
import {
  computeFeeRowTotal,
  computeMonthlyCollectionHistory,
  computeStudentFeeStatus,
  getClassPeriodicFees,
  getDhakaCurrentDateParts,
  getExpandedClassExamFees,
  getStudentPaidState,
  isExamFeePaidForStudent,
  isPeriodicFeePaidForStudent,
  resolveAccountOfficer,
  sortStudentsByClassAndRoll,
} from '@/components/accountant/accountantUtils';
import StudentPaymentModal from '@/components/accountant/StudentPaymentModal';
import ReceiptModal from '@/components/accountant/ReceiptModal';
import ExpensesView from '@/components/accountant/ExpensesView';

type Tab = 'dashboard' | 'collection' | 'expenses' | 'structure';
const VALID_TABS: readonly Tab[] = ['dashboard', 'collection', 'expenses', 'structure'];

const SIDEBAR_ITEMS: { key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: Layers },
  { key: 'collection', label: 'Fee Collection', icon: DollarSign },
  { key: 'expenses', label: 'Expenses', icon: Banknote },
  { key: 'structure', label: 'Fee Structure', icon: BookOpen },
];

export default function AccountantPortalPage() {
  const router = useRouter();
  const [tab, setTab] = useUrlTab<Tab>('dashboard', VALID_TABS);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [sessionUser, setSessionUser] = useState<{ name?: string; email?: string; role?: string } | null>(null);

  // Core Data States
  const [students, setStudents] = useState<any[]>(INITIAL_STUDENTS);
  const [classes, setClasses] = useState<any[]>(INITIAL_CLASSES);
  const [feeStructures, setFeeStructures] = useState<any[]>(INITIAL_FEE_STRUCTURES);
  const [examFees, setExamFees] = useState<any[]>(INITIAL_EXAM_FEES);
  const [payments, setPayments] = useState<any[]>(INITIAL_PAYMENTS);
  const [expenses, setExpenses] = useState<any[]>(INITIAL_EXPENSES);

  // Fee Collection Search Filters (applied cleanly with Search button or filter change)
  const [draftClass, setDraftClass] = useState<string>('all');
  const [draftSection, setDraftSection] = useState<string>('all');
  const [draftQuery, setDraftQuery] = useState<string>('');
  const [appliedFilter, setAppliedFilter] = useState<{
    classId: string;
    section: string;
    query: string;
  }>({ classId: 'all', section: 'all', query: '' });

  // Dashboard expanded month row
  const [expandedMonthIdx, setExpandedMonthIdx] = useState<number | null>(null);

  // Modals
  const [activeStudentForPayment, setActiveStudentForPayment] = useState<any | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<any | null>(null);

  useHistoryBackClose(
    Boolean(activeStudentForPayment),
    () => setActiveStudentForPayment(null),
    'accountant-payment-modal'
  );
  useHistoryBackClose(
    Boolean(activeReceipt),
    () => setActiveReceipt(null),
    'accountant-receipt-modal'
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sessionRaw = getAuthSessionRaw();
      if (!sessionRaw) {
        router.push('/login');
        return;
      }
      try {
        const parsed = JSON.parse(sessionRaw);
        if (!parsed?.isLoggedIn) {
          clearStoredSession();
          router.replace('/login');
          return;
        }
        if (!['Accountant', 'Admin'].includes(parsed.role)) {
          router.replace(getPortalPathForRole(parsed.role));
          return;
        }
        setSessionUser(parsed);
      } catch {
        clearStoredSession();
        router.replace('/login');
        return;
      }

      try {
        const savedStudents = localStorage.getItem('bornomala_students');
        if (savedStudents) setStudents(JSON.parse(savedStudents));
        const savedClasses = localStorage.getItem('bornomala_classes');
        if (savedClasses) setClasses(JSON.parse(savedClasses));
        const savedFees = localStorage.getItem('bornomala_fee_structures');
        if (savedFees) {
          const parsed = JSON.parse(savedFees);
          if (Array.isArray(parsed) && parsed.some((f: any) => f.classId && Array.isArray(f.customFees))) {
            setFeeStructures(parsed);
          }
        }
        const savedExamFees = localStorage.getItem('bornomala_exam_fees');
        if (savedExamFees) {
          const parsedExamFees = JSON.parse(savedExamFees);
          if (Array.isArray(parsedExamFees) && parsedExamFees.some((e: any) => e.classId)) {
            setExamFees(parsedExamFees);
          }
        }
        const savedPayments = localStorage.getItem('bornomala_payments');
        if (savedPayments) setPayments(JSON.parse(savedPayments));
        const savedExpenses = localStorage.getItem('bornomala_expenses');
        if (savedExpenses) setExpenses(JSON.parse(savedExpenses));
      } catch (e) {
        console.error(e);
      }
    }

    const syncAccountantData = async () => {
      const [stuRes, clsRes, feeRes, exmFeeRes, payRes, expRes] = await Promise.all([
        api.getStudentsSecure(),
        api.getClassesSecure(),
        api.getFeeStructuresSecure(),
        api.getExamFeesSecure(),
        api.getPaymentsSecure(),
        api.getExpensesSecure(),
      ]);

      if (stuRes.ok && Array.isArray(stuRes.data)) {
        setStudents(stuRes.data);
        localStorage.setItem('bornomala_students', JSON.stringify(stuRes.data));
      }
      if (clsRes.ok && Array.isArray(clsRes.data) && clsRes.data.length > 0) {
        setClasses(clsRes.data);
        localStorage.setItem('bornomala_classes', JSON.stringify(clsRes.data));
      }
      if (feeRes.ok && Array.isArray(feeRes.data) && feeRes.data.some((f: any) => f.classId)) {
        setFeeStructures(feeRes.data);
        localStorage.setItem('bornomala_fee_structures', JSON.stringify(feeRes.data));
      }
      if (exmFeeRes.ok && Array.isArray(exmFeeRes.data) && exmFeeRes.data.length > 0) {
        setExamFees(exmFeeRes.data);
        localStorage.setItem('bornomala_exam_fees', JSON.stringify(exmFeeRes.data));
      }
      if (payRes.ok && Array.isArray(payRes.data)) {
        setPayments(payRes.data);
        localStorage.setItem('bornomala_payments', JSON.stringify(payRes.data));
      }
      if (expRes.ok && Array.isArray(expRes.data)) {
        setExpenses(expRes.data);
        localStorage.setItem('bornomala_expenses', JSON.stringify(expRes.data));
      }
    };

    syncAccountantData();
  }, [router]);

  const officer = useMemo(() => resolveAccountOfficer(sessionUser), [sessionUser]);
  const currentDateParts = useMemo(() => getDhakaCurrentDateParts(), []);
  const academicYear = String(currentDateParts.year);

  // Dashboard Monthly History (January to Running Month)
  const monthlyHistoryRows = useMemo(
    () =>
      computeMonthlyCollectionHistory(
        payments,
        currentDateParts.year,
        currentDateParts.monthIndex
      ),
    [payments, currentDateParts.year, currentDateParts.monthIndex]
  );

  const thisMonthCollection = useMemo(() => {
    const runningRow = monthlyHistoryRows[monthlyHistoryRows.length - 1];
    return runningRow ? runningRow.totalAmount : 0;
  }, [monthlyHistoryRows]);

  const thisYearCollection = useMemo(
    () => monthlyHistoryRows.reduce((sum, r) => sum + r.totalAmount, 0),
    [monthlyHistoryRows]
  );

  // Available sections for selected class in Fee Collection
  const availableSections = useMemo(() => {
    if (draftClass === 'all') return ['A', 'B'];
    const cls = classes.find((c: any) => String(c.classId) === String(draftClass));
    return cls?.sections?.length ? cls.sections : ['A', 'B'];
  }, [classes, draftClass]);

  const filteredCollectionStudents = useMemo(() => {
    const q = appliedFilter.query.trim().toLowerCase();
    const list = students.filter(s => {
      const matchClass =
        appliedFilter.classId === 'all' || String(s.class) === String(appliedFilter.classId);
      const matchSection =
        appliedFilter.section === 'all' ||
        String(s.section || 'A').toUpperCase() === String(appliedFilter.section).toUpperCase();
      const matchQuery =
        !q ||
        String(s.name || '').toLowerCase().includes(q) ||
        String(s.id || '').toLowerCase().includes(q) ||
        String(s.roll || '').toLowerCase().includes(q);
      return matchClass && matchSection && matchQuery;
    });
    return sortStudentsByClassAndRoll(list);
  }, [students, appliedFilter]);

  const handleCollectionSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedFilter({
      classId: draftClass,
      section: draftSection,
      query: draftQuery,
    });
  };

  const handlePaymentApproved = (savedRecord: any) => {
    const updatedPayments = [savedRecord, ...payments];
    setPayments(updatedPayments);

    const updatedStudents = students.map(s =>
      s.id === savedRecord.studentId ? { ...s, feeStatus: 'paid' } : s
    );
    setStudents(updatedStudents);

    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_payments', JSON.stringify(updatedPayments));
      localStorage.setItem('bornomala_students', JSON.stringify(updatedStudents));
    }

    showToast(
      `Approved! Security Code: ${savedRecord.securityCode || 'N/A'} (${savedRecord.receiptNo})`
    );
  };

  return (
    <div className="flex min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans">
      {/* Live Status Toast */}
      <div
        role="status"
        aria-live="polite"
        className="fixed top-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 pointer-events-none"
      >
        {toastMessage && (
          <div className="pointer-events-auto bg-emerald-600 text-white px-4 sm:px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="text-sm font-semibold">{toastMessage}</span>
          </div>
        )}
      </div>

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 md:hidden"
        />
      )}

      {/* Left Sidebar (4 Tabs Only) */}
      <aside
        id="accountant-sidebar"
        aria-label="Accountant portal navigation"
        className={`fixed inset-y-0 left-0 z-40 w-64 max-w-[80dvw] md:max-w-none h-[100svh] bg-slate-900 text-white flex flex-col transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0 border-r border-slate-800`}
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-black text-white text-lg shadow-lg">
              ৳
            </div>
            <div>
              <div className="font-bold text-sm tracking-wide">Bornomala Accounts</div>
              <div className="text-[11px] text-emerald-400 font-mono">Accounts Portal</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Account Officer Card */}
        <div className="p-4 mx-3 my-3 bg-slate-800/80 rounded-2xl border border-slate-700/60 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-white text-sm shrink-0">
            {officer.initials}
          </div>
          <div className="overflow-hidden min-w-0">
            <div className="text-xs font-bold truncate">{officer.name}</div>
            <div className="text-[10px] text-emerald-300 truncate">{officer.roleLabel}</div>
            <div className="text-[10px] text-slate-400 truncate">{officer.email}</div>
          </div>
        </div>

        {/* 4 Navigation Items */}
        <nav aria-label="Accountant sections" className="flex-1 px-3 space-y-1.5 overflow-y-auto pt-1">
          {SIDEBAR_ITEMS.map(item => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setTab(item.key);
                  setSidebarOpen(false);
                }}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => {
              clearStoredSession();
              router.push('/');
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 min-h-[40px] bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 rounded-xl text-xs text-rose-300 hover:text-rose-200 font-bold transition"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Logout</span>
          </button>
          <Link
            href="/"
            className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exit to Public Portal</span>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:ml-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 sm:px-4 md:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
              aria-controls="accountant-sidebar"
              className="md:hidden shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2 min-w-0">
                <span className="truncate">{officer.name}</span>
                <span className="hidden sm:inline-flex shrink-0 text-[11px] font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                  {officer.roleLabel}
                </span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block truncate">
                Bornomala Ideal School &bull; {currentDateParts.monthName} {currentDateParts.year}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setTab('collection')}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 min-h-[40px] rounded-xl transition shadow-sm shrink-0"
          >
            <DollarSign className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Fee Collection</span>
          </button>
        </header>

        <main className="p-4 md:p-8 space-y-6 flex-1">
          {/* ══════════════════════════════════════════════════════════
              TAB 1: DASHBOARD
              ══════════════════════════════════════════════════════════ */}
          {tab === 'dashboard' && (
            <div className="space-y-6">
              {/* Officer Greeting + 2 Small Collection Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div className="lg:col-span-6 bg-gradient-to-br from-emerald-800 via-teal-900 to-slate-900 text-white p-6 rounded-3xl shadow-lg flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      Account Officer
                    </span>
                    <h2 className="text-2xl font-extrabold mt-1">{officer.name}</h2>
                    <p className="text-xs text-slate-300 mt-1">
                      Showing collections from January to {currentDateParts.monthName} {currentDateParts.year}
                    </p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-2 text-xs font-mono text-emerald-200 bg-white/10 px-3 py-1.5 rounded-xl self-start">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Running Month: {currentDateParts.monthName} {currentDateParts.year}</span>
                  </div>
                </div>

                {/* Small Card 1: This Month Collection */}
                <div className="lg:col-span-3 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-bold uppercase tracking-wider">This Month Collection</span>
                    <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600">
                      <DollarSign className="w-4 h-4" aria-hidden="true" />
                    </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-3 font-mono">
                    ৳ {thisMonthCollection.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {currentDateParts.monthName} {currentDateParts.year}
                  </div>
                </div>

                {/* Small Card 2: This Year Collection */}
                <div className="lg:col-span-3 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-bold uppercase tracking-wider">This Year Collection</span>
                    <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600">
                      <Award className="w-4 h-4" aria-hidden="true" />
                    </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400 mt-3 font-mono">
                    ৳ {thisYearCollection.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Jan – {currentDateParts.monthName} {currentDateParts.year}
                  </div>
                </div>
              </div>

              {/* Collection History Row by Row (January to Running Month) */}
              <section
                aria-labelledby="monthly-collection-history-heading"
                className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <h2 id="monthly-collection-history-heading" className="font-bold text-base text-slate-900 dark:text-slate-100">
                      Collection History (January – {currentDateParts.monthName} {currentDateParts.year})
                    </h2>
                    <p className="text-xs text-slate-400">
                      Month-by-month total collection; click any month row with transactions to view 8-digit security codes
                    </p>
                  </div>
                </div>

                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Monthly collection history from January to running month"
                  className="responsive-table-wrap rounded-2xl border border-slate-200 dark:border-slate-800"
                >
                  <table className="responsive-stack-table w-full text-left text-xs min-w-[520px]">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th scope="col" className="px-4 py-3 w-16">#</th>
                        <th scope="col" className="px-4 py-3">Month</th>
                        <th scope="col" className="px-4 py-3 text-center">Transactions</th>
                        <th scope="col" className="px-4 py-3 text-right">Total Collection</th>
                        <th scope="col" className="px-4 py-3 text-right w-28">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {monthlyHistoryRows.map(row => {
                        const isExpanded = expandedMonthIdx === row.monthIndex;
                        return (
                          <React.Fragment key={row.monthName}>
                            <tr
                              className={`transition ${
                                row.monthIndex === currentDateParts.monthIndex
                                  ? 'bg-emerald-50/60 dark:bg-emerald-950/20'
                                  : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                              }`}
                            >
                              <td data-label="#" className="px-4 py-3 font-mono text-slate-400">
                                {String(row.monthIndex + 1).padStart(2, '0')}
                              </td>
                              <td data-label="Month" className="px-4 py-3 font-bold text-slate-800 dark:text-slate-100">
                                {row.monthName} {currentDateParts.year}
                                {row.monthIndex === currentDateParts.monthIndex && (
                                  <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                                    Running
                                  </span>
                                )}
                              </td>
                              <td data-label="Transactions" className="px-4 py-3 text-center font-mono">
                                {row.count}
                              </td>
                              <td data-label="Total Collection" className="px-4 py-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">
                                ৳ {row.totalAmount.toLocaleString()}
                              </td>
                              <td data-label="Details" className="px-4 py-3 text-right">
                                {row.count > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedMonthIdx(isExpanded ? null : row.monthIndex)
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 text-slate-700 dark:text-slate-200 text-[11px] font-bold inline-flex items-center gap-1"
                                  >
                                    <span>{isExpanded ? 'Hide' : 'View'}</span>
                                    {isExpanded ? (
                                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                                    ) : (
                                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                                    )}
                                  </button>
                                ) : (
                                  <span className="text-slate-300 dark:text-slate-600">—</span>
                                )}
                              </td>
                            </tr>
                            {isExpanded && row.transactions.length > 0 && (
                              <tr>
                                <td colSpan={5} className="bg-slate-50 dark:bg-slate-800/40 px-4 py-3">
                                  <div className="space-y-2">
                                    {row.transactions.map((tx: any, tIdx: number) => (
                                      <div
                                        key={tx.receiptNo || tIdx}
                                        className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                                      >
                                        <div>
                                          <span className="font-bold">{tx.studentName}</span>{' '}
                                          <span className="text-slate-400">({tx.studentId})</span>
                                          <div className="text-[11px] text-slate-500">
                                            Receipt: <span className="font-mono">{tx.receiptNo}</span> &bull; Security:{' '}
                                            <strong className="font-mono text-indigo-600">{tx.securityCode || 'N/A'}</strong> &bull; {tx.method}
                                          </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <span className="font-mono font-extrabold text-emerald-600">
                                            ৳{Number(tx.amount || 0).toLocaleString()}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => setActiveReceipt(tx)}
                                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1"
                                          >
                                            <Printer className="w-3 h-3" aria-hidden="true" />
                                            <span>Print</span>
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Recent Transaction History with 8-Digit Security Code */}
              <section
                aria-labelledby="recent-transactions-heading"
                className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 id="recent-transactions-heading" className="font-bold text-base text-slate-900 dark:text-slate-100">
                      Recent Collection Transactions (Security Verified)
                    </h2>
                    <p className="text-xs text-slate-400">
                      Every transaction includes an 8-digit random security code and Account Officer name
                    </p>
                  </div>
                </div>

                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Recent payment transactions with security codes"
                  className="responsive-table-wrap rounded-2xl border border-slate-200 dark:border-slate-800"
                >
                  <table className="responsive-stack-table w-full text-left text-xs min-w-[680px]">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th scope="col" className="px-4 py-3">8-Digit Security #</th>
                        <th scope="col" className="px-4 py-3">Receipt #</th>
                        <th scope="col" className="px-4 py-3">Student</th>
                        <th scope="col" className="px-4 py-3">Method</th>
                        <th scope="col" className="px-4 py-3">Account Officer</th>
                        <th scope="col" className="px-4 py-3 text-right">Amount</th>
                        <th scope="col" className="px-4 py-3 text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {payments.slice(0, 12).map((p, idx) => (
                        <tr key={p.receiptNo || idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                          <td data-label="Security #" className="px-4 py-3">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-mono font-extrabold">
                              <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                              {p.securityCode || 'N/A'}
                            </span>
                          </td>
                          <td data-label="Receipt #" className="px-4 py-3 font-mono text-slate-500">
                            {p.receiptNo}
                          </td>
                          <td data-label="Student" className="px-4 py-3">
                            <div className="font-bold text-slate-800 dark:text-slate-100">{p.studentName}</div>
                            <div className="text-[11px] text-slate-400">{p.class} (Roll {p.roll})</div>
                          </td>
                          <td data-label="Method" className="px-4 py-3 font-bold">
                            {p.method}
                          </td>
                          <td data-label="Account Officer" className="px-4 py-3 text-slate-600 dark:text-slate-300">
                            {p.receivedBy || officer.name}
                          </td>
                          <td data-label="Amount" className="px-4 py-3 text-right font-mono font-black text-emerald-600">
                            ৳ {Number(p.amount || 0).toLocaleString()}
                          </td>
                          <td data-label="Receipt" className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setActiveReceipt(p)}
                              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-xs font-bold inline-flex items-center gap-1 transition"
                            >
                              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Print</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 2: FEE COLLECTION
              ══════════════════════════════════════════════════════════ */}
          {tab === 'collection' && (
            <div className="space-y-6">
              {/* Filter Bar: Select Class, Select Section, Search Input + Search Button */}
              <section
                aria-labelledby="fee-collection-filter-heading"
                className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
              >
                <div>
                  <h2 id="fee-collection-filter-heading" className="font-bold text-base text-slate-900 dark:text-slate-100">
                    Student Fee Collection
                  </h2>
                  <p className="text-xs text-slate-400">
                    Select Class &amp; Section and click Search, then click any student row to collect fees
                  </p>
                </div>

                <form onSubmit={handleCollectionSearch} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-3">
                    <label htmlFor="fc-class" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Select Class
                    </label>
                    <select
                      id="fc-class"
                      value={draftClass}
                      onChange={e => {
                        const val = e.target.value;
                        setDraftClass(val);
                        setDraftSection('all');
                        setAppliedFilter(prev => ({ ...prev, classId: val, section: 'all' }));
                      }}
                      className="w-full px-3 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="all">All Classes</option>
                      {classes.map((c: any) => (
                        <option key={c.classId} value={String(c.classId)}>
                          {c.name || `Class ${c.classId}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  {availableSections.length > 1 && (
                    <div className="sm:col-span-3">
                      <label htmlFor="fc-section" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                        Select Section (Optional)
                      </label>
                      <select
                        id="fc-section"
                        value={draftSection}
                        onChange={e => {
                          const val = e.target.value;
                          setDraftSection(val);
                          setAppliedFilter(prev => ({ ...prev, section: val }));
                        }}
                        className="w-full px-3 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="all">All Sections</option>
                        {availableSections.map((sec: string) => (
                          <option key={sec} value={sec}>
                            Section {sec}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="sm:col-span-4">
                    <label htmlFor="fc-search" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Student Name / ID / Roll
                    </label>
                    <input
                      id="fc-search"
                      type="text"
                      value={draftQuery}
                      onChange={e => setDraftQuery(e.target.value)}
                      placeholder="Optional name, ID, or roll..."
                      className="w-full px-3 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow flex items-center justify-center gap-1.5 transition"
                    >
                      <Search className="w-4 h-4" aria-hidden="true" />
                      <span>Search</span>
                    </button>
                  </div>
                </form>
              </section>

              {/* Row-by-Row Student List */}
              <section
                aria-labelledby="fee-collection-list-heading"
                className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 id="fee-collection-list-heading" className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                    Students List ({filteredCollectionStudents.length})
                  </h2>
                  <span className="text-xs text-slate-400">
                    Click on a student row to open Payment Popup
                  </span>
                </div>

                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Students fee collection list"
                  className="responsive-table-wrap rounded-2xl border border-slate-200 dark:border-slate-800"
                >
                  <table className="responsive-stack-table w-full text-left text-xs min-w-[620px]">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th scope="col" className="px-4 py-3 w-20">Roll</th>
                        <th scope="col" className="px-4 py-3">Student Name</th>
                        <th scope="col" className="px-4 py-3">Student ID</th>
                        <th scope="col" className="px-4 py-3">Class &amp; Section</th>
                        <th scope="col" className="px-4 py-3">Paid Status ({academicYear})</th>
                        <th scope="col" className="px-4 py-3 text-right">Collect</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredCollectionStudents.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                            No students matched the selected class, section, or search criteria.
                          </td>
                        </tr>
                      ) : (
                        filteredCollectionStudents.map(st => {
                          const paidState = getStudentPaidState(st.id, payments, academicYear);
                          const { paidMonths } = paidState;
                          const clsExams = getExpandedClassExamFees(st.class, examFees);
                          const paidExamsList = clsExams.filter(ex => isExamFeePaidForStudent(ex, paidState));
                          const clsPeriodic = getClassPeriodicFees(st.class, feeStructures);
                          const paidPeriodicList = clsPeriodic.filter(pf => isPeriodicFeePaidForStudent(pf, paidState));
                          const feeStatusSummary = computeStudentFeeStatus(
                            st,
                            payments,
                            examFees,
                            academicYear,
                            feeStructures
                          );

                          return (
                            <tr
                              key={st.id}
                              onClick={() => setActiveStudentForPayment(st)}
                              className="cursor-pointer hover:bg-emerald-50/60 dark:hover:bg-emerald-950/20 transition"
                            >
                              <td data-label="Roll" className="px-4 py-3.5 font-mono font-bold text-indigo-600">
                                {st.roll}
                              </td>
                              <td data-label="Student Name" className="px-4 py-3.5">
                                <button
                                  type="button"
                                  onClick={e => {
                                    e.stopPropagation();
                                    setActiveStudentForPayment(st);
                                  }}
                                  className="font-bold text-slate-900 dark:text-slate-100 hover:text-emerald-600 text-left"
                                >
                                  {st.name}
                                </button>
                              </td>
                              <td data-label="Student ID" className="px-4 py-3.5 font-mono text-slate-500">
                                {st.id}
                              </td>
                              <td data-label="Class & Section" className="px-4 py-3.5 font-semibold">
                                Class {st.class} - Section {st.section}
                              </td>
                              <td data-label="Paid Status" className="px-4 py-3.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                    {paidMonths.size}/12 Mo
                                  </span>
                                  {paidExamsList.map(ex => (
                                    <span
                                      key={ex.id || ex.examName}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white"
                                    >
                                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                      <span>{ex.displayName || ex.examName}: Paid</span>
                                    </span>
                                  ))}
                                  {paidPeriodicList.map(pf => (
                                    <span
                                      key={pf.key}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-teal-600 text-white"
                                    >
                                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                      <span>{pf.label}: Paid</span>
                                    </span>
                                  ))}
                                  {feeStatusSummary.isPaid && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700">
                                      All Paid
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td data-label="Collect" className="px-4 py-3.5 text-right">
                                <button
                                  type="button"
                                  onClick={e => {
                                    e.stopPropagation();
                                    setActiveStudentForPayment(st);
                                  }}
                                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                                >
                                  Collect Fee
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 3: EXPENSES
              ══════════════════════════════════════════════════════════ */}
          {tab === 'expenses' && (
            <ExpensesView
              expenses={expenses}
              setExpenses={setExpenses}
              officer={officer}
              onToast={showToast}
            />
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 4: FEE STRUCTURE (ADMIN CREATED CHART)
              ══════════════════════════════════════════════════════════ */}
          {tab === 'structure' && (
            <div className="space-y-6">
              {/* Class 1–10 Monthly Fee Chart */}
              <section
                aria-labelledby="fee-chart-heading"
                className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <h2 id="fee-chart-heading" className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100">
                      Official Monthly Fee Structure Chart ({academicYear})
                    </h2>
                    <p className="text-xs text-slate-400">
                      Created and maintained by School Administration (Class 1 – Class 10)
                    </p>
                  </div>
                  <span className="text-xs bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                    Admin Approved Chart
                  </span>
                </div>

                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Class-wise monthly fee structure chart"
                  className="responsive-table-wrap rounded-2xl border border-slate-200 dark:border-slate-800"
                >
                  <table className="responsive-stack-table w-full text-left text-xs min-w-[600px]">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th scope="col" className="px-4 py-3">Class</th>
                        <th scope="col" className="px-4 py-3 text-right">Monthly Fee</th>
                        <th scope="col" className="px-4 py-3">Additional Fee Boxes</th>
                        <th scope="col" className="px-4 py-3 text-right">Total Monthly Fee</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {feeStructures.map((fs, idx) => {
                        const customBoxes = Array.isArray(fs.customFees) ? fs.customFees : [];
                        const rowTotal = computeFeeRowTotal(fs);
                        return (
                          <tr key={fs.key || idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                            <td data-label="Class" className="px-4 py-3 font-extrabold text-slate-800 dark:text-slate-100">
                              {fs.classGroup}
                            </td>
                            <td data-label="Monthly Fee" className="px-4 py-3 text-right font-mono font-semibold">
                              ৳ {Number(fs.tuition || 0).toLocaleString()}
                            </td>
                            <td data-label="Additional Fee Boxes" className="px-4 py-3">
                              {customBoxes.length === 0 ? (
                                <span className="text-[11px] text-slate-400">Fixed tuition only</span>
                              ) : (
                                <div className="flex flex-wrap gap-1.5">
                                  {customBoxes.map((cf: any, cIdx: number) => (
                                    <span
                                      key={cf.id || cIdx}
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                                        !cf.frequency || cf.frequency === 'monthly'
                                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                                          : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800/50'
                                      }`}
                                    >
                                      <span>{cf.name}:</span>
                                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                        ৳{Number(cf.amount || 0).toLocaleString()}
                                      </span>
                                      <span className="text-[10px] opacity-75">
                                        ({!cf.frequency || cf.frequency === 'monthly' ? 'Monthly' : `${cf.timesPerYear || 1}x/Yr`})
                                      </span>
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td data-label="Total Monthly" className="px-4 py-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">
                              ৳ {rowTotal.toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Exam Fee Schedule Chart */}
              <section
                aria-labelledby="exam-chart-heading"
                className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
              >
                <div>
                  <h2 id="exam-chart-heading" className="font-bold text-base text-slate-900 dark:text-slate-100">
                    Class-wise Examination Fee Schedule (Admin Configured)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Class-specific Half Yearly &amp; Annual exam fees displayed in Student Fee Collection
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {examFees.map((ex, idx) => (
                    <div
                      key={ex.id || idx}
                      className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                        ex.isActive === false
                          ? 'bg-slate-100/60 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 opacity-65'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300">
                            {ex.className || (ex.classId ? `Class ${ex.classId}` : 'All Classes')}
                          </span>
                          {ex.examType && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                              {ex.examType}
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                          {ex.examName}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-lg font-mono font-black text-emerald-600">
                          ৳ {Number(ex.amount || 0).toLocaleString()}
                        </div>
                        <div className="text-[10px] font-bold uppercase text-slate-400">
                          {ex.isActive === false ? 'Paused' : 'Active'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* POPUP: STUDENT PAYMENT MODAL */}
      <StudentPaymentModal
        open={Boolean(activeStudentForPayment)}
        student={activeStudentForPayment}
        onClose={() => setActiveStudentForPayment(null)}
        feeStructures={feeStructures}
        examFees={examFees}
        payments={payments}
        officer={officer}
        onPaymentApproved={handlePaymentApproved}
        onOpenReceipt={rec => setActiveReceipt(rec)}
      />

      {/* POPUP: PRINTABLE MONEY RECEIPT */}
      <ReceiptModal
        receipt={activeReceipt}
        onClose={() => setActiveReceipt(null)}
        officerName={officer.name}
      />
    </div>
  );
}
