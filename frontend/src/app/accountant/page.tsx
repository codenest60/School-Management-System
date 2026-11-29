'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  DollarSign, Search, Printer, CheckCircle, AlertCircle, Clock,
  Send, FileText, ArrowLeft, Filter, Users, Download, Eye,
  CreditCard, Landmark, Smartphone, Banknote, Shield, ShieldCheck, Bell,
  Calendar, ChevronRight, Menu, X, RefreshCw, CheckCircle2,
  PieChart, BarChart3, AlertTriangle, BookOpen, Layers, LogOut, Plus
} from 'lucide-react';
import {
  api, INITIAL_STUDENTS, INITIAL_INVOICES, INITIAL_PAYMENTS,
  INITIAL_FEE_STRUCTURES, INITIAL_CLASSES, INITIAL_EXPENSES
} from '@/lib/api';

type Tab = 'dashboard' | 'collection' | 'expenses' | 'students' | 'history' | 'dues' | 'structure' | 'reports';

const SIDEBAR_ITEMS: { key: Tab; label: string; icon: any }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: Layers },
  { key: 'collection', label: 'Fee Collection', icon: DollarSign },
  { key: 'expenses', label: 'Expense Ledger', icon: Banknote },
  { key: 'students', label: 'Student Search', icon: Users },
  { key: 'history', label: 'Payment History', icon: Clock },
  { key: 'dues', label: 'Due Students', icon: AlertTriangle },
  { key: 'structure', label: 'Fee Structure', icon: BookOpen },
  { key: 'reports', label: 'Collection Reports', icon: BarChart3 },
];

export default function AccountantPortalPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [students, setStudents] = useState<any[]>(INITIAL_STUDENTS);
  const [classes, setClasses] = useState<any[]>(INITIAL_CLASSES);
  const [invoices, setInvoices] = useState<any[]>(INITIAL_INVOICES);
  const [payments, setPayments] = useState<any[]>(INITIAL_PAYMENTS);

  // Search & Filters
  const [searchStudent, setSearchStudent] = useState('');
  const [collectionClassFilter, setCollectionClassFilter] = useState('all');
  const [collectionSectionFilter, setCollectionSectionFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [directorySearch, setDirectorySearch] = useState('');
  const [historyMethodFilter, setHistoryMethodFilter] = useState('all');

  // Fee Collection State
  const [selectedStudentId, setSelectedStudentId] = useState<string>('BIS-2026-003'); // Tanvir Hasan default
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'bKash' | 'Nagad' | 'Bank'>('bKash');
  const [payAmount, setPayAmount] = useState<number>(4500);
  const [lateFine, setLateFine] = useState<number>(0);
  const [discount, setDiscount] = useState<number>(0);
  const [trxId, setTrxId] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentRemarks, setPaymentRemarks] = useState('');

  // Modals & Receipts
  const [activeReceipt, setActiveReceipt] = useState<any | null>(null);
  const [lastConfirmedReceipt, setLastConfirmedReceipt] = useState<any | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [reminderToast, setReminderToast] = useState<string | null>(null);
  const [feeStructures, setFeeStructures] = useState<any[]>(INITIAL_FEE_STRUCTURES);

  // Secured Expenses Ledger State
  const [expenses, setExpenses] = useState<any[]>(INITIAL_EXPENSES);
  const [expCategoryFilter, setExpCategoryFilter] = useState('all');
  const [expenseError, setExpenseError] = useState<string | null>(null);
  const [isSubmittingExpense, setIsSubmittingExpense] = useState(false);
  const [newExpense, setNewExpense] = useState({
    title: '',
    category: 'Utilities',
    amount: '',
    paymentMethod: 'Cash',
    expenseDate: new Date().toISOString().split('T')[0],
    vendor: '',
    notes: ''
  });

  // Load live backend data (MongoDB single source of truth; localStorage only offline fallback)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const session = localStorage.getItem('bornomala_auth_session');
      if (!session) {
        router.push('/login');
        return;
      }
      try {
        const savedStudents = localStorage.getItem('bornomala_students');
        if (savedStudents) setStudents(JSON.parse(savedStudents));
        const savedClasses = localStorage.getItem('bornomala_classes');
        if (savedClasses) setClasses(JSON.parse(savedClasses));
        const savedFees = localStorage.getItem('bornomala_fee_structures');
        if (savedFees) setFeeStructures(JSON.parse(savedFees));
        const savedInvoices = localStorage.getItem('bornomala_invoices');
        if (savedInvoices) setInvoices(JSON.parse(savedInvoices));
        const savedPayments = localStorage.getItem('bornomala_payments');
        if (savedPayments) setPayments(JSON.parse(savedPayments));
        const savedExpenses = localStorage.getItem('bornomala_expenses');
        if (savedExpenses) setExpenses(JSON.parse(savedExpenses));
      } catch (e) {
        console.error(e);
      }
    }

    const syncAccountantData = async () => {
      const [stuRes, clsRes, feeRes, invRes, payRes, expRes] = await Promise.all([
        api.getStudentsSecure(),
        api.getClassesSecure(),
        api.getFeeStructuresSecure(),
        api.getInvoicesSecure(),
        api.getPaymentsSecure(),
        api.getExpensesSecure()
      ]);

      if (stuRes.ok && Array.isArray(stuRes.data)) {
        setStudents(stuRes.data);
        localStorage.setItem('bornomala_students', JSON.stringify(stuRes.data));
      }
      if (clsRes.ok && Array.isArray(clsRes.data) && clsRes.data.length > 0) {
        setClasses(clsRes.data);
        localStorage.setItem('bornomala_classes', JSON.stringify(clsRes.data));
      }
      if (feeRes.ok && Array.isArray(feeRes.data) && feeRes.data.length > 0) {
        setFeeStructures(feeRes.data);
        localStorage.setItem('bornomala_fee_structures', JSON.stringify(feeRes.data));
      }
      if (invRes.ok && Array.isArray(invRes.data)) {
        setInvoices(invRes.data);
        localStorage.setItem('bornomala_invoices', JSON.stringify(invRes.data));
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false);
        setActiveReceipt(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const collectionFilteredStudents = useMemo(() => {
    const q = searchStudent.trim().toLowerCase();
    return students.filter(s => {
      const matchClass =
        collectionClassFilter === 'all' || String(s.class) === String(collectionClassFilter);
      const matchSection =
        collectionSectionFilter === 'all' || s.section === collectionSectionFilter;
      const matchSearch =
        !q ||
        s.name?.toLowerCase().includes(q) ||
        s.id?.toLowerCase().includes(q) ||
        s.roll?.toLowerCase().includes(q) ||
        s.phone?.toLowerCase().includes(q);
      return matchClass && matchSection && matchSearch;
    });
  }, [students, collectionClassFilter, collectionSectionFilter, searchStudent]);

  const collectionSections = useMemo(() => {
    if (collectionClassFilter === 'all') return ['A', 'B'];
    const cls = classes.find((c: any) => String(c.classId) === String(collectionClassFilter));
    return cls?.sections?.length ? cls.sections : ['A', 'B'];
  }, [classes, collectionClassFilter]);

  // Selected student for fee collection
  const activeStudent = useMemo(() => {
    return students.find(s => s.id === selectedStudentId) || students[0];
  }, [students, selectedStudentId]);

  const activeInvoice = useMemo(() => {
    const inv = invoices.find(i => i.studentId === activeStudent?.id);
    if (inv) return inv;
    // Create virtual invoice if not exists
    return {
      invoiceId: `INV-2026-${activeStudent?.id?.slice(-3) || '999'}`,
      studentId: activeStudent?.id,
      studentName: activeStudent?.name,
      class: `Class ${activeStudent?.class}`,
      section: activeStudent?.section,
      roll: activeStudent?.roll,
      month: 'October 2026',
      items: [
        { name: 'Monthly Tuition Fee', amount: 2500 },
        { name: 'Examination Fee', amount: 800 },
        { name: 'Development Fee', amount: 500 }
      ],
      totalAmount: 3800,
      paidAmount: activeStudent?.feeStatus === 'paid' ? 3800 : 0,
      dueAmount: activeStudent?.feeStatus === 'paid' ? 0 : 3800,
      status: activeStudent?.feeStatus === 'paid' ? 'paid' : 'pending',
      dueDate: '2026-10-25'
    };
  }, [invoices, activeStudent]);

  // Handle student selection change
  const handleSelectStudent = (sId: string) => {
    setSelectedStudentId(sId);
    setLastConfirmedReceipt(null);
    setPaymentError(null);
    const inv = invoices.find(i => i.studentId === sId);
    if (inv) {
      setPayAmount(inv.dueAmount);
    } else {
      setPayAmount(2500);
    }
    setLateFine(0);
    setDiscount(0);
    setTrxId('');
  };

  // Submit payment confirmation handler (Separate from Print!)
  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);
    const baseAmt = Number(payAmount);
    const fineAmt = Number(lateFine) || 0;
    const discAmt = Number(discount) || 0;

    if (!Number.isFinite(baseAmt) || baseAmt <= 0) {
      setPaymentError('Please enter a valid paying amount greater than ৳0.');
      return;
    }
    if (fineAmt < 0 || discAmt < 0) {
      setPaymentError('Late fine and discount cannot be negative.');
      return;
    }
    if (baseAmt + fineAmt - discAmt <= 0) {
      setPaymentError('Net collectible amount must be greater than ৳0.');
      return;
    }
    if (paymentMethod !== 'Cash' && trxId.trim().length < 4) {
      setPaymentError(`Please enter a valid Transaction ID (TrxID) for ${paymentMethod}.`);
      return;
    }
    if ((activeInvoice?.dueAmount ?? 0) > 0 && baseAmt > activeInvoice.dueAmount) {
      setPaymentError(`Paying amount (৳${baseAmt.toLocaleString()}) cannot exceed current due balance (৳${activeInvoice.dueAmount.toLocaleString()}).`);
      return;
    }

    setIsSubmittingPayment(true);
    const requestPayload = {
      invoiceId: activeInvoice.invoiceId,
      studentId: activeStudent.id,
      studentName: activeStudent.name,
      class: `Class ${activeStudent.class}`,
      roll: activeStudent.roll,
      baseAmount: baseAmt,
      lateFine: fineAmt,
      discount: discAmt,
      amount: baseAmt + fineAmt - discAmt,
      method: paymentMethod,
      trxId: trxId.trim(),
      remarks: paymentRemarks.trim(),
      items: activeInvoice.items || [{ name: 'Tuition Fee', amount: baseAmt }]
    };

    const secureRes = await api.createPaymentSecure(requestPayload);
    setIsSubmittingPayment(false);

    if (!secureRes.ok && !secureRes.networkError) {
      setPaymentError(secureRes.message || 'Payment rejected by server security policy.');
      return;
    }

    const netPayment = baseAmt + fineAmt - discAmt;
    const savedRecord = secureRes.ok && secureRes.data
      ? secureRes.data
      : {
          receiptNo: `REC-2026-${Date.now().toString().slice(-6)}`,
          invoiceId: activeInvoice.invoiceId,
          studentId: activeStudent.id,
          studentName: activeStudent.name,
          class: `Class ${activeStudent.class}`,
          roll: activeStudent.roll,
          amount: netPayment,
          baseAmount: baseAmt,
          lateFine: fineAmt,
          discount: discAmt,
          method: paymentMethod,
          trxId: trxId.trim() || `${paymentMethod.toUpperCase()}-CTR-${Date.now().toString().slice(-6)}`,
          date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
          receivedBy: 'Mr. Akram Khan (Accountant)',
          status: 'Confirmed',
          items: activeInvoice.items || [{ name: 'Tuition Fee', amount: baseAmt }],
          dueRemaining: Math.max(0, (activeInvoice?.dueAmount || 0) - baseAmt)
        };

    const newPaid = (activeInvoice?.paidAmount || 0) + baseAmt;
    const newDue = Math.max(0, (activeInvoice?.totalAmount || 0) - newPaid);
    const updatedInvoice = {
      ...activeInvoice,
      paidAmount: newPaid,
      dueAmount: newDue,
      status: newDue === 0 ? 'paid' : 'partial',
      lastPaymentDate: paymentDate
    };

    const hasExistingInv = invoices.some(inv => inv.invoiceId === activeInvoice.invoiceId);
    const updatedInvoices = hasExistingInv
      ? invoices.map(inv => (inv.invoiceId === activeInvoice.invoiceId ? updatedInvoice : inv))
      : [updatedInvoice, ...invoices];
    setInvoices(updatedInvoices);

    const updatedPayments = [savedRecord, ...payments];
    setPayments(updatedPayments);

    const updatedStudents =
      newDue === 0
        ? students.map(s => (s.id === activeStudent.id ? { ...s, feeStatus: 'paid' } : s))
        : students;
    if (newDue === 0) setStudents(updatedStudents);

    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_invoices', JSON.stringify(updatedInvoices));
      localStorage.setItem('bornomala_payments', JSON.stringify(updatedPayments));
      localStorage.setItem('bornomala_students', JSON.stringify(updatedStudents));
    }

    setPayAmount(newDue);
    setLateFine(0);
    setDiscount(0);
    setTrxId('');
    setPaymentRemarks('');
    setLastConfirmedReceipt(savedRecord);
    setReminderToast(`Payment Confirmed (${savedRecord.receiptNo})! Click "Print Receipt" whenever ready to print.`);
    setTimeout(() => setReminderToast(null), 5000);
  };

  // Separate Print Receipt Handler
  const handlePrintStudentReceipt = () => {
    const targetReceipt =
      (lastConfirmedReceipt && lastConfirmedReceipt.studentId === activeStudent?.id
        ? lastConfirmedReceipt
        : null) || payments.find(p => p.studentId === activeStudent?.id);

    if (!targetReceipt) {
      setPaymentError('No confirmed receipt found for this student yet. Confirm payment first.');
      return;
    }
    setActiveReceipt(targetReceipt);
  };

  // Secured Expense Submission
  const handleRecordExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setExpenseError(null);
    const amt = Number(newExpense.amount);
    if (!newExpense.title.trim() || !Number.isFinite(amt) || amt <= 0) {
      setExpenseError('Enter a valid expense title and positive amount.');
      return;
    }

    setIsSubmittingExpense(true);
    const res = await api.createExpenseSecure({
      ...newExpense,
      amount: amt
    });
    setIsSubmittingExpense(false);

    if (!res.ok && !res.networkError) {
      setExpenseError(res.message || 'Expense submission rejected by backend security.');
      return;
    }

    const createdExpense =
      res.ok && res.data
        ? res.data
        : {
            ...newExpense,
            amount: amt,
            voucherNo: `EXP-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
            recordedBy: 'Mr. Akram Khan',
            recordedByRole: 'Accountant',
            status: 'Verified'
          };

    const updatedExpenses = [createdExpense, ...expenses];
    setExpenses(updatedExpenses);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_expenses', JSON.stringify(updatedExpenses));
    }
    setNewExpense({
      title: '',
      category: 'Utilities',
      amount: '',
      paymentMethod: 'Cash',
      expenseDate: new Date().toISOString().split('T')[0],
      vendor: '',
      notes: ''
    });
    setReminderToast(`Expense Verified & Logged (${createdExpense.voucherNo})`);
    setTimeout(() => setReminderToast(null), 4500);
  };

  // Send fee reminder trigger
  const handleSendReminder = (st: any, amount: number) => {
    setReminderToast(`SMS Notification sent to ${st.guardian?.name || 'Guardian'} (${st.guardian?.phone || '+880 17xx-xxxxxx'}) for unpaid fee of ৳${amount.toLocaleString()}`);
    setTimeout(() => {
      setReminderToast(null);
    }, 4500);
  };

  // Summary Metrics
  const totalCollectedToday = useMemo(() => {
    return payments.reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [payments]);

  const totalOutstandingDues = useMemo(() => {
    return invoices.reduce((acc, inv) => acc + (inv.dueAmount || 0), 0);
  }, [invoices]);

  const dueStudentsList = useMemo(() => {
    return students.filter(s => s.feeStatus === 'pending' || s.feeStatus === 'overdue' || invoices.some(i => i.studentId === s.id && i.dueAmount > 0));
  }, [students, invoices]);

  return (
    <div className="flex min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans">
      
      {/* ─── TOAST NOTIFICATION ─────────────────────────────────────── */}
      {reminderToast && (
        <div className="fixed top-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 bg-emerald-600 text-white px-4 sm:px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-white flex-shrink-0" />
          <span className="text-sm font-semibold">{reminderToast}</span>
          <button type="button" aria-label="Dismiss notification" onClick={() => setReminderToast(null)} className="ml-auto sm:ml-2 hover:opacity-75 p-1"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* ─── MOBILE BACKDROP OVERLAY ─── */}
      {sidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)} 
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 md:hidden" 
        />
      )}

      {/* ─── LEFT SIDEBAR ────────────────────────────────────────── */}
      <aside id="accountant-sidebar" className={`fixed inset-y-0 left-0 z-40 w-64 max-w-[80dvw] md:max-w-none h-[100svh] bg-slate-900 text-white flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 border-r border-slate-800`}>
        {/* Brand */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-black text-white text-lg shadow-lg">
              ৳
            </div>
            <div>
              <div className="font-bold text-sm tracking-wide">Bornomala Accounts</div>
              <div className="text-[11px] text-emerald-400 font-mono">Accounts &amp; Billing ERP</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card */}
        <div className="p-4 mx-3 my-3 bg-slate-800/80 rounded-2xl border border-slate-700/60 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-white text-sm">
            AK
          </div>
          <div className="overflow-hidden">
            <div className="text-xs font-bold truncate">Mr. Akram Khan</div>
            <div className="text-[10px] text-slate-400 truncate">Chief Accounts Officer</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 space-y-1.5 overflow-y-auto pt-2">
          {SIDEBAR_ITEMS.map(item => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => { setTab(item.key); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.key === 'dues' && dueStudentsList.length > 0 && (
                  <span className="ml-auto bg-rose-500/80 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                    {dueStudentsList.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer shortcuts */}
        <div className="p-4 border-t border-slate-800 space-y-2">
          <button
            onClick={() => {
              if (typeof window !== 'undefined') {
                localStorage.removeItem('bornomala_auth_session');
                localStorage.removeItem('bornomala_token');
              }
              router.push('/login');
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 rounded-xl text-xs text-rose-300 hover:text-rose-200 font-bold transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
          <Link
            href="/"
            className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Exit to Public Portal</span>
          </Link>
        </div>
      </aside>

      {/* ─── MAIN CONTENT ─────────────────────────────────────────── */}
      <div className="flex-1 md:ml-64 flex flex-col min-w-0">
        
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 sm:px-4 md:px-8 py-3 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
              aria-controls="accountant-sidebar"
              className="md:hidden shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 min-w-0">
                <span className="truncate">Accountant Financial Desk</span>
                <span className="hidden sm:inline-flex shrink-0 text-xs font-normal text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                  Live Billing Terminal
                </span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block truncate">
                Bornomala Ideal School &bull; Khagrachari Campus &bull; Academic Year 2026
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => { setTab('collection'); }}
              className="flex items-center gap-1.5 sm:gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 sm:px-3.5 min-h-[40px] rounded-xl transition shadow-sm"
            >
              <DollarSign className="w-3.5 h-3.5 shrink-0" />
              <span>Collect Fee</span>
            </button>
            <div className="hidden lg:block h-6 w-px bg-slate-200 dark:bg-slate-800"></div>
            <div className="hidden sm:flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="hidden lg:inline text-xs text-slate-500 font-mono">Counter #01 Online</span>
            </div>
          </div>
        </header>

        {/* Page Content Body */}
        <main className="p-4 md:p-8 space-y-6 flex-1">

          {/* ══════════════════════════════════════════════════════════
              TAB 1: DASHBOARD
              ══════════════════════════════════════════════════════════ */}
          {tab === 'dashboard' && (
            <div className="space-y-6">
              
              {/* Top Stats Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Today's Collection</span>
                    <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl text-emerald-600">
                      <DollarSign className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                    ৳ 35,500
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                    <span className="text-emerald-600 font-bold">+14%</span> vs yesterday
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Monthly Revenue</span>
                    <div className="p-2 bg-blue-50 dark:bg-blue-950/40 rounded-xl text-blue-600">
                      <BarChart3 className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-blue-600 dark:text-blue-400">
                    ৳ 12,80,500
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">October 2026 Collection</div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Outstanding Dues</span>
                    <div className="p-2 bg-rose-50 dark:bg-rose-950/40 rounded-xl text-rose-600">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
                    ৳ 1,25,000
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Unpaid by 42 students</div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Clearance Ratio</span>
                    <div className="p-2 bg-purple-50 dark:bg-purple-950/40 rounded-xl text-purple-600">
                      <CheckCircle className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-purple-600 dark:text-purple-400">
                    94.2%
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">1,398 of 1,485 cleared</div>
                </div>
              </div>

              {/* Quick Actions & Recent Activity Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Left 8 cols: Recent Collected Payments */}
                <div className="lg:col-span-8 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-800 dark:text-slate-100">Recent Payment Transactions</h3>
                      <p className="text-xs text-slate-400">Live collection logs with receipt verification</p>
                    </div>
                    <button
                      onClick={() => setTab('history')}
                      className="text-xs text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-1"
                    >
                      <span>View All</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="responsive-table-wrap overflow-x-auto -mx-2 sm:mx-0" tabIndex={0} role="region" aria-label="Recent payment transactions">
                    <table className="responsive-stack-table w-full text-left text-xs min-w-[500px]">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold">
                          <th className="py-2.5">Receipt #</th>
                          <th className="py-2.5">Student</th>
                          <th className="py-2.5">Class / Roll</th>
                          <th className="py-2.5">Amount</th>
                          <th className="py-2.5">Method</th>
                          <th className="py-2.5 text-right">Receipt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {payments.slice(0, 5).map((p, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                            <td data-label="Receipt #" className="py-3 font-mono font-bold text-emerald-600">{p.receiptNo}</td>
                            <td data-label="Student" className="py-3 font-semibold text-slate-800 dark:text-slate-200">{p.studentName}</td>
                            <td data-label="Class / Roll" className="py-3 text-slate-500">{p.class} (Roll {p.roll})</td>
                            <td data-label="Amount" className="py-3 font-bold text-slate-900 dark:text-slate-100">৳ {p.amount?.toLocaleString()}</td>
                            <td data-label="Method" className="py-3">
                              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                p.method === 'bKash' ? 'bg-pink-100 text-pink-700' :
                                p.method === 'Nagad' ? 'bg-orange-100 text-orange-700' :
                                p.method === 'Bank' ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'
                              }`}>
                                {p.method}
                              </span>
                            </td>
                            <td data-label="Print" className="py-3 text-right">
                              <button
                                type="button"
                                onClick={() => setActiveReceipt(p)}
                                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300"
                                title="Print Receipt"
                                aria-label="Print Receipt"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Right 4 cols: High Due Alert Students */}
                <div className="lg:col-span-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-800 dark:text-slate-100">Overdue Alerts</h3>
                      <p className="text-xs text-slate-400">Immediate follow-up required</p>
                    </div>
                    <span className="text-xs font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full">
                      {dueStudentsList.length} Dues
                    </span>
                  </div>

                  <div className="space-y-3">
                    {dueStudentsList.slice(0, 4).map((st, idx) => {
                      const inv = invoices.find(i => i.studentId === st.id);
                      const due = inv ? inv.dueAmount : 3800;
                      return (
                        <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-3">
                          <div>
                            <div className="font-bold text-xs text-slate-800 dark:text-slate-200">{st.name}</div>
                            <div className="text-[11px] text-slate-400">Class {st.class}-{st.section} &bull; Roll {st.roll}</div>
                            <div className="text-xs font-bold text-rose-600 mt-0.5">৳ {due.toLocaleString()} Due</div>
                          </div>
                          <button
                            onClick={() => handleSendReminder(st, due)}
                            className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs flex items-center gap-1 font-semibold transition"
                            title="Send SMS Fee Reminder"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">SMS</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => setTab('dues')}
                    className="w-full py-2.5 border border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 rounded-2xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-emerald-600 transition text-center"
                  >
                    View All Due Students &rarr;
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 2: FEE COLLECTION (TERMINAL)
              ══════════════════════════════════════════════════════════ */}
          {tab === 'collection' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              
              {/* Left Column: Optimized Select Student & Breakdown (Balanced 50% width) */}
              <div className="space-y-6">
                
                {/* Optimized Search & Class Student Selector */}
                <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                      <Search className="w-4 h-4 text-emerald-600" />
                      <span>Select Student</span>
                    </h3>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                      {collectionFilteredStudents.length} Found
                    </span>
                  </div>

                  {/* Class + Section Filter Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Filter by Class
                      </label>
                      <select
                        value={collectionClassFilter}
                        onChange={e => {
                          setCollectionClassFilter(e.target.value);
                          setCollectionSectionFilter('all');
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="all">All Classes ({students.length})</option>
                        {classes.map((c: any) => (
                          <option key={c.classId} value={String(c.classId)}>
                            Class {c.classId}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Section
                      </label>
                      <select
                        value={collectionSectionFilter}
                        onChange={e => setCollectionSectionFilter(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="all">All Sections</option>
                        {collectionSections.map((sec: string) => (
                          <option key={sec} value={sec}>
                            Section {sec}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Direct ID / Name / Roll Search */}
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Write Student ID (e.g. BIS-2026-003), Name or Roll..."
                      value={searchStudent}
                      onChange={e => {
                        const val = e.target.value;
                        setSearchStudent(val);
                        const trimmed = val.trim().toLowerCase();
                        const exact = students.find(
                          s => s.id?.toLowerCase() === trimmed || s.name?.toLowerCase() === trimmed
                        );
                        if (exact) {
                          handleSelectStudent(exact.id);
                        }
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && collectionFilteredStudents.length > 0) {
                          e.preventDefault();
                          handleSelectStudent(collectionFilteredStudents[0].id);
                        }
                      }}
                      className="w-full pl-10 pr-9 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                    {(searchStudent || collectionClassFilter !== 'all' || collectionSectionFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchStudent('');
                          setCollectionClassFilter('all');
                          setCollectionSectionFilter('all');
                        }}
                        className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-rose-500 rounded"
                        title="Clear search & filters"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Student Quick List */}
                  <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                    {collectionFilteredStudents.length === 0 ? (
                      <div className="text-center py-6 text-xs text-slate-400 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                        No students matched your class or search filter.
                      </div>
                    ) : (
                      collectionFilteredStudents.map(st => {
                        const isSelected = st.id === selectedStudentId;
                        return (
                          <div
                            key={st.id}
                            onClick={() => handleSelectStudent(st.id)}
                            className={`p-3 rounded-2xl border cursor-pointer transition flex items-center justify-between gap-2 ${
                              isSelected
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200 shadow-sm'
                                : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/60 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {st.photo ? (
                                <img
                                  src={st.photo}
                                  alt={st.name}
                                  className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white shrink-0" style={{ backgroundColor: st.avatarColor || '#10b981' }}>
                                  {st.avatarInitial || st.name.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="font-bold text-xs truncate">{st.name}</div>
                                <div className="text-[11px] text-slate-500 truncate">ID: {st.id} &bull; Cl: {st.class}-{st.section} &bull; Roll: {st.roll}</div>
                              </div>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                              st.feeStatus === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                            }`}>
                              {st.feeStatus?.toUpperCase()}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Selected Student Billing Summary Card */}
                {activeStudent && (
                  <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                      <div>
                        <h4 className="font-bold text-slate-800 dark:text-slate-100">{activeStudent.name}</h4>
                        <div className="text-xs text-slate-400">Class {activeStudent.class} &bull; Sec {activeStudent.section} &bull; Roll {activeStudent.roll}</div>
                      </div>
                      <span className="text-xs font-mono font-bold bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-xl">
                        {activeStudent.id}
                      </span>
                    </div>

                    <div className="text-xs space-y-2 text-slate-600 dark:text-slate-300">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Father / Guardian:</span>
                        <span className="font-semibold">{activeStudent.fatherName || activeStudent.guardian?.name || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Contact:</span>
                        <span className="font-semibold">{activeStudent.phone || activeStudent.guardian?.phone || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Billing Cycle:</span>
                        <span className="font-semibold">October 2026</span>
                      </div>
                    </div>

                    {/* Invoice Itemized Breakdown */}
                    <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 space-y-2 text-xs">
                      <div className="font-bold text-slate-700 dark:text-slate-300 pb-1 border-b border-slate-200 dark:border-slate-700">
                        Monthly Fee Breakdown
                      </div>
                      {(activeInvoice?.items || []).map((itm: any, idx: number) => (
                        <div key={idx} className="flex justify-between text-slate-600 dark:text-slate-400">
                          <span>{itm.name}</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">৳ {itm.amount.toLocaleString()}</span>
                        </div>
                      ))}
                      <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between font-bold text-slate-900 dark:text-slate-100">
                        <span>Total Payable:</span>
                        <span>৳ {(activeInvoice?.totalAmount || 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-emerald-600 font-semibold">
                        <span>Already Paid:</span>
                        <span>- ৳ {(activeInvoice?.paidAmount || 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-rose-600 font-bold border-t border-slate-200 dark:border-slate-700 pt-1">
                        <span>Current Due Balance:</span>
                        <span>৳ {(activeInvoice?.dueAmount || 0).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Payment Collection Form (Balanced 50% width) */}
              <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-4 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2">
                      <DollarSign className="w-5 h-5 text-emerald-600" />
                      <span>Receive Student Payment</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Processing payment for <strong className="text-slate-700 dark:text-slate-200">{activeStudent?.name}</strong> ({activeStudent?.id})
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Secured
                  </span>
                </div>

                {paymentError && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{paymentError}</span>
                  </div>
                )}

                {lastConfirmedReceipt && lastConfirmedReceipt.studentId === activeStudent?.id && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 space-y-1 text-xs">
                    <div className="flex items-center justify-between font-bold text-emerald-800 dark:text-emerald-300">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        Payment Confirmed &amp; Verified
                      </span>
                      <span className="font-mono">{lastConfirmedReceipt.receiptNo}</span>
                    </div>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                      Amount: <strong>৳ {Number(lastConfirmedReceipt.amount || 0).toLocaleString()}</strong> ({lastConfirmedReceipt.method})
                      {lastConfirmedReceipt.integrityHash ? ` • Hash: ${lastConfirmedReceipt.integrityHash}` : ''}
                    </p>
                  </div>
                )}

                <form onSubmit={handleConfirmPayment} className="space-y-4">
                  
                  {/* Payment Method Selector */}
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
                      Select Payment Method *
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {(['bKash', 'Nagad', 'Cash', 'Bank'] as const).map(m => {
                        const selected = paymentMethod === m;
                        return (
                          <button
                            type="button"
                            key={m}
                            onClick={() => setPaymentMethod(m)}
                            className={`p-3 rounded-2xl border text-center font-bold text-xs transition flex flex-col items-center gap-1.5 ${
                              selected
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-900/20'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                            }`}
                          >
                            {m === 'Cash' && <Banknote className="w-4 h-4" />}
                            {m === 'bKash' && <Smartphone className="w-4 h-4 text-pink-400" />}
                            {m === 'Nagad' && <Smartphone className="w-4 h-4 text-orange-400" />}
                            {m === 'Bank' && <Landmark className="w-4 h-4" />}
                            <span>{m}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Amounts Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                        Paying Amount (৳) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={payAmount}
                        onChange={e => setPayAmount(Number(e.target.value))}
                        className="w-full p-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                        Late Fine (৳)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={lateFine}
                        onChange={e => setLateFine(Number(e.target.value))}
                        className="w-full p-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                        Discount / Waiver (৳)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={discount}
                        onChange={e => setDiscount(Number(e.target.value))}
                        className="w-full p-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                  </div>

                  {/* Transaction ID & Date */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                        {paymentMethod === 'Cash' ? 'Cash Counter Slip #' : 'Transaction ID (TrxID) *'}
                      </label>
                      <input
                        type="text"
                        placeholder={paymentMethod === 'Cash' ? 'e.g. CASH-SLIP-01' : 'e.g. BK9X841A7M'}
                        value={trxId}
                        onChange={e => setTrxId(e.target.value)}
                        className="w-full p-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-mono focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                        Payment Date
                      </label>
                      <input
                        type="date"
                        value={paymentDate}
                        onChange={e => setPaymentDate(e.target.value)}
                        className="w-full p-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                  </div>

                  {/* Remarks / Notes */}
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Accountant Remarks (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Partial tuition cleared, balance to be cleared next week."
                      value={paymentRemarks}
                      onChange={e => setPaymentRemarks(e.target.value)}
                      className="w-full p-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>

                  {/* Net Calculated Total Banner + Separate Confirm & Print Buttons */}
                  <div className="bg-emerald-50 dark:bg-emerald-950/40 p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">Net Amount to Collect</div>
                        <div className="text-xl font-black text-emerald-700 dark:text-emerald-400">
                          ৳ {(Number(payAmount) + Number(lateFine) - Number(discount)).toLocaleString()}
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Step 1: Confirm &rarr; Step 2: Print
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="submit"
                        disabled={isSubmittingPayment}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs px-5 py-3 rounded-2xl shadow-lg shadow-emerald-900/20 transition flex items-center justify-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isSubmittingPayment ? 'Verifying...' : 'Confirm Payment'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handlePrintStudentReceipt}
                        disabled={
                          !(lastConfirmedReceipt && lastConfirmedReceipt.studentId === activeStudent?.id) &&
                          !payments.some(p => p.studentId === activeStudent?.id)
                        }
                        className="flex-1 sm:flex-initial bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-white font-bold text-xs px-5 py-3 rounded-2xl shadow transition flex items-center justify-center gap-2"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Print Receipt</span>
                      </button>
                    </div>
                  </div>

                </form>
              </div>

            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 2.5: SECURED EXPENSE LEDGER
              ══════════════════════════════════════════════════════════ */}
          {tab === 'expenses' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Add Expense Form */}
                <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div>
                      <h3 className="font-bold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2">
                        <Plus className="w-4 h-4 text-rose-600" />
                        <span>Record School Expense</span>
                      </h3>
                      <p className="text-[11px] text-slate-400">Protected by RBAC &amp; Audit Integrity Hash</p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <ShieldCheck className="w-3 h-3" />
                      Audited
                    </span>
                  </div>

                  {expenseError && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{expenseError}</span>
                    </div>
                  )}

                  <form onSubmit={handleRecordExpense} className="space-y-3 text-xs">
                    <div>
                      <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Expense Title *</label>
                      <input
                        type="text"
                        required
                        value={newExpense.title}
                        onChange={e => setNewExpense({ ...newExpense, title: e.target.value })}
                        placeholder="e.g. Science Lab Chemical Supply"
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Category *</label>
                        <select
                          value={newExpense.category}
                          onChange={e => setNewExpense({ ...newExpense, category: e.target.value })}
                          className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                        >
                          <option value="Teacher Salaries">Teacher Salaries</option>
                          <option value="Staff Salaries">Staff Salaries</option>
                          <option value="Utilities">Utilities</option>
                          <option value="Maintenance">Maintenance</option>
                          <option value="Supplies & Other">Supplies &amp; Other</option>
                          <option value="Events & Exam">Events &amp; Exam</option>
                          <option value="Infrastructure">Infrastructure</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Amount (৳) *</label>
                        <input
                          type="number"
                          min="1"
                          required
                          value={newExpense.amount}
                          onChange={e => setNewExpense({ ...newExpense, amount: e.target.value })}
                          placeholder="0"
                          className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Payment Method *</label>
                        <select
                          value={newExpense.paymentMethod}
                          onChange={e => setNewExpense({ ...newExpense, paymentMethod: e.target.value })}
                          className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                        >
                          <option value="Cash">Cash</option>
                          <option value="Bank">Bank</option>
                          <option value="bKash">bKash</option>
                          <option value="Nagad">Nagad</option>
                          <option value="Cheque">Cheque</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Expense Date *</label>
                        <input
                          type="date"
                          required
                          value={newExpense.expenseDate}
                          onChange={e => setNewExpense({ ...newExpense, expenseDate: e.target.value })}
                          className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Vendor / Payee</label>
                      <input
                        type="text"
                        value={newExpense.vendor}
                        onChange={e => setNewExpense({ ...newExpense, vendor: e.target.value })}
                        placeholder="Supplier or person paid"
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
                      <input
                        type="text"
                        value={newExpense.notes}
                        onChange={e => setNewExpense({ ...newExpense, notes: e.target.value })}
                        placeholder="Voucher note or purpose"
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingExpense}
                      className="w-full bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl shadow transition flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isSubmittingExpense ? 'Recording...' : 'Verify & Record Expense'}</span>
                    </button>
                  </form>
                </div>

                {/* Expenses Ledger Table */}
                <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div>
                      <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Verified Expense Vouchers</h3>
                      <p className="text-xs text-slate-400">
                        Total Recorded: <strong className="text-rose-600">৳ {expenses.reduce((a, b) => a + (Number(b.amount) || 0), 0).toLocaleString()}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={expCategoryFilter}
                        onChange={e => setExpCategoryFilter(e.target.value)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold outline-none"
                      >
                        <option value="all">All Categories</option>
                        <option value="Teacher Salaries">Teacher Salaries</option>
                        <option value="Staff Salaries">Staff Salaries</option>
                        <option value="Utilities">Utilities</option>
                        <option value="Maintenance">Maintenance</option>
                        <option value="Supplies & Other">Supplies &amp; Other</option>
                        <option value="Events & Exam">Events &amp; Exam</option>
                        <option value="Infrastructure">Infrastructure</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Print
                      </button>
                    </div>
                  </div>

                  <div className="responsive-table-wrap overflow-x-auto" tabIndex={0} role="region" aria-label="Verified expense vouchers">
                    <table className="responsive-stack-table w-full text-left text-xs min-w-[540px]">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold">
                          <th className="py-2.5">Voucher #</th>
                          <th className="py-2.5">Title &amp; Category</th>
                          <th className="py-2.5">Date &amp; Method</th>
                          <th className="py-2.5 text-right">Amount</th>
                          <th className="py-2.5 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {expenses
                          .filter(e => expCategoryFilter === 'all' || e.category === expCategoryFilter)
                          .map((exp, idx) => (
                            <tr key={exp.voucherNo || idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                              <td data-label="Voucher #" className="py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                {exp.voucherNo}
                              </td>
                              <td data-label="Title & Category" className="py-3">
                                <div className="font-bold text-slate-800 dark:text-slate-100">{exp.title}</div>
                                <div className="text-[11px] text-slate-400">
                                  {exp.category}{exp.vendor ? ` • ${exp.vendor}` : ''}
                                </div>
                              </td>
                              <td data-label="Date & Method" className="py-3">
                                <div className="font-mono">{exp.expenseDate}</div>
                                <div className="text-[11px] text-slate-400">{exp.paymentMethod}</div>
                              </td>
                              <td data-label="Amount" className="py-3 text-right font-black text-rose-600">
                                ৳ {Number(exp.amount || 0).toLocaleString()}
                              </td>
                              <td data-label="Status" className="py-3 text-right">
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                                  {exp.status || 'Verified'}
                                </span>
                                {exp.integrityHash && (
                                  <div className="text-[9px] font-mono text-slate-400 mt-0.5">
                                    #{exp.integrityHash.slice(0, 8)}
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 3: STUDENT SEARCH & FEE STATUS
              ══════════════════════════════════════════════════════════ */}
          {tab === 'students' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Student Directory &amp; Billing Records</h3>
                  <p className="text-xs text-slate-400">Find any student by class, ID or name and verify dues status</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                    <input
                      type="text"
                      value={directorySearch}
                      onChange={e => setDirectorySearch(e.target.value)}
                      placeholder="Search ID, name or roll..."
                      className="pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:ring-2 focus:ring-emerald-500 w-full"
                    />
                  </div>
                  <select
                    value={classFilter}
                    onChange={e => setClassFilter(e.target.value)}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold outline-none"
                  >
                    <option value="all">All Classes</option>
                    {classes.map((c: any) => (
                      <option key={c.classId} value={String(c.classId)}>Class {c.classId}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Table */}
              <div className="responsive-table-wrap overflow-x-auto -mx-2 sm:mx-0" tabIndex={0} role="region" aria-label="Student directory and billing status">
                <table className="responsive-stack-table w-full text-left text-xs min-w-[600px]">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-3">Student ID</th>
                      <th className="py-3">Student Name</th>
                      <th className="py-3">Class &amp; Roll</th>
                      <th className="py-3">Contact Info</th>
                      <th className="py-3">Fee Status</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {students
                      .filter(s => {
                        const matchCls = classFilter === 'all' || String(s.class) === String(classFilter);
                        const q = directorySearch.trim().toLowerCase();
                        const matchQ = !q || s.name?.toLowerCase().includes(q) || s.id?.toLowerCase().includes(q) || s.roll?.toLowerCase().includes(q);
                        return matchCls && matchQ;
                      })
                      .map(st => (
                        <tr key={st.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                          <td data-label="Student ID" className="py-3.5 font-mono font-bold text-slate-600 dark:text-slate-300">{st.id}</td>
                          <td data-label="Student Name" className="py-3.5 font-bold text-slate-800 dark:text-slate-100">{st.name}</td>
                          <td data-label="Class & Roll" className="py-3.5 text-slate-500">Class {st.class}-{st.section} &bull; Roll {st.roll}</td>
                          <td data-label="Contact" className="py-3.5">
                            <div className="font-semibold text-slate-700 dark:text-slate-300">{st.guardian?.name || 'N/A'}</div>
                            <div className="text-[11px] text-slate-400">{st.guardian?.phone || st.phone}</div>
                          </td>
                          <td data-label="Fee Status" className="py-3.5">
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              st.feeStatus === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                              st.feeStatus === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'
                            }`}>
                              {st.feeStatus?.toUpperCase()}
                            </span>
                          </td>
                          <td data-label="Action" className="py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                handleSelectStudent(st.id);
                                setTab('collection');
                              }}
                              className="px-3 py-1.5 min-h-[36px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 hover:bg-emerald-100 dark:hover:bg-emerald-900 rounded-xl font-bold text-xs transition"
                            >
                              Collect Fee &rarr;
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 4: PAYMENT HISTORY
              ══════════════════════════════════════════════════════════ */}
          {tab === 'history' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Fee Collection History Logs</h3>
                  <p className="text-xs text-slate-400">All authenticated receipts, transaction IDs and payments</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  {(['all', 'bKash', 'Nagad', 'Cash', 'Bank'] as const).map(m => (
                    <button
                      key={m}
                      onClick={() => setHistoryMethodFilter(m)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                        historyMethodFilter === m
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {m === 'all' ? 'All Methods' : m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transactions Table */}
              <div className="responsive-table-wrap overflow-x-auto -mx-2 sm:mx-0" tabIndex={0} role="region" aria-label="Payment history logs">
                <table className="responsive-stack-table w-full text-left text-xs min-w-[700px]">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-3">Receipt No</th>
                      <th className="py-3">Date &amp; Time</th>
                      <th className="py-3">Student Name</th>
                      <th className="py-3">ID &amp; Class</th>
                      <th className="py-3">Amount</th>
                      <th className="py-3">Method &amp; TrxID</th>
                      <th className="py-3">Received By</th>
                      <th className="py-3 text-right">View / Print</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {payments
                      .filter(p => historyMethodFilter === 'all' || p.method === historyMethodFilter)
                      .map((p, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                          <td data-label="Receipt No" className="py-3.5 font-mono font-bold text-emerald-600">{p.receiptNo}</td>
                          <td data-label="Date & Time" className="py-3.5 text-slate-500">{p.date}</td>
                          <td data-label="Student Name" className="py-3.5 font-bold text-slate-800 dark:text-slate-100">{p.studentName}</td>
                          <td data-label="ID & Class" className="py-3.5 text-slate-500">{p.studentId} &bull; {p.class}</td>
                          <td data-label="Amount" className="py-3.5 font-black text-slate-900 dark:text-slate-100">৳ {p.amount?.toLocaleString()}</td>
                          <td data-label="Method & TrxID" className="py-3.5">
                            <div className="font-semibold">{p.method}</div>
                            <div className="text-[10px] font-mono text-slate-400">{p.trxId}</div>
                          </td>
                          <td data-label="Received By" className="py-3.5 text-slate-500">{p.receivedBy}</td>
                          <td data-label="Receipt" className="py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => setActiveReceipt(p)}
                              className="px-3 py-1.5 min-h-[36px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 transition"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Receipt</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 5: DUE STUDENTS & SMS REMINDER
              ══════════════════════════════════════════════════════════ */}
          {tab === 'dues' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                    <span>Outstanding Due Tracking &amp; Automated SMS Alert</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Monitor overdue tuition balances and send automated reminder SMS to parents
                  </p>
                </div>
                <div className="text-xs font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-3 py-1.5 rounded-xl self-start sm:self-auto shrink-0">
                  Total Dues: ৳ {totalOutstandingDues.toLocaleString()}
                </div>
              </div>

              {/* Dues List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {dueStudentsList.map((st, idx) => {
                  const inv = invoices.find(i => i.studentId === st.id);
                  const due = inv ? inv.dueAmount : 3800;
                  return (
                    <div key={idx} className="p-5 bg-slate-50 dark:bg-slate-800/60 rounded-3xl border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold text-sm shrink-0">
                            {st.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate">{st.name}</div>
                            <div className="text-xs text-slate-500">ID: {st.id} &bull; Class {st.class}-{st.section} &bull; Roll: {st.roll}</div>
                          </div>
                        </div>
                        <span className="text-xs font-black text-rose-600 bg-rose-100 dark:bg-rose-900/40 px-2.5 py-1 rounded-full shrink-0">
                          ৳ {due.toLocaleString()} Due
                        </span>
                      </div>

                      <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
                        <div className="flex flex-wrap justify-between gap-2">
                          <span>Guardian:</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-200">{st.guardian?.name || 'N/A'}</span>
                        </div>
                        <div className="flex flex-wrap justify-between gap-2">
                          <span>Guardian Phone:</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-200">{st.guardian?.phone || st.phone}</span>
                        </div>
                        <div className="flex flex-wrap justify-between gap-2">
                          <span>Unpaid Period:</span>
                          <span className="font-semibold text-rose-500">October 2026</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                        <button
                          type="button"
                          onClick={() => handleSendReminder(st, due)}
                          className="flex-1 min-h-[40px] py-2 px-3 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm"
                        >
                          <Send className="w-3.5 h-3.5 shrink-0" />
                          <span>Send SMS Reminder</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleSelectStudent(st.id);
                            setTab('collection');
                          }}
                          className="min-h-[40px] py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition"
                        >
                          Collect Fee
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 6: FEE STRUCTURE
              ══════════════════════════════════════════════════════════ */}
          {tab === 'structure' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Official School Fee Structure (2026)</h3>
                  <p className="text-xs text-slate-400">Admin configured standard fee schedule by class groups</p>
                </div>
                <span className="text-xs bg-slate-100 dark:bg-slate-800 font-bold px-3 py-1 rounded-xl self-start sm:self-auto shrink-0">
                  Approved by Governing Body
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {feeStructures.map((fs, idx) => (
                  <div key={idx} className="p-6 bg-slate-50 dark:bg-slate-800/60 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-4">
                    <div className="font-bold text-sm text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700 pb-2">
                      {fs.classGroup}
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Monthly Tuition:</span>
                        <span className="font-bold">৳ {fs.tuition.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Exam Fee (Termly):</span>
                        <span className="font-bold">৳ {fs.exam.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Transport Facility:</span>
                        <span className="font-bold">৳ {fs.transport.toLocaleString()}</span>
                      </div>
                      {fs.computer ? (
                        <div className="flex justify-between">
                          <span className="text-slate-500">Computer &amp; Digital:</span>
                          <span className="font-bold">৳ {fs.computer.toLocaleString()}</span>
                        </div>
                      ) : null}
                      {fs.lab ? (
                        <div className="flex justify-between">
                          <span className="text-slate-500">Science Lab Fee:</span>
                          <span className="font-bold">৳ {fs.lab.toLocaleString()}</span>
                        </div>
                      ) : null}
                    </div>

                    <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex justify-between font-black text-sm text-emerald-600 dark:text-emerald-400">
                      <span>Total Base Monthly:</span>
                      <span>৳ {fs.total.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 7: COLLECTION REPORTS
              ══════════════════════════════════════════════════════════ */}
          {tab === 'reports' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Financial Revenue &amp; Collection Analytics</h3>
                    <p className="text-xs text-slate-400">Daily and monthly aggregations by payment method</p>
                  </div>
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white rounded-xl text-xs font-bold transition hover:bg-slate-800"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Export Statement</span>
                  </button>
                </div>

                {/* Method Breakdown Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-4 bg-pink-50 dark:bg-pink-950/30 rounded-2xl border border-pink-200 dark:border-pink-900/40">
                    <div className="text-xs font-bold text-pink-700 dark:text-pink-300">bKash Collections</div>
                    <div className="text-xl font-black text-pink-800 dark:text-pink-200 mt-1">৳ 7,45,000</div>
                    <div className="text-[10px] text-pink-600 mt-0.5">58% of digital</div>
                  </div>
                  <div className="p-4 bg-orange-50 dark:bg-orange-950/30 rounded-2xl border border-orange-200 dark:border-orange-900/40">
                    <div className="text-xs font-bold text-orange-700 dark:text-orange-300">Nagad Collections</div>
                    <div className="text-xl font-black text-orange-800 dark:text-orange-200 mt-1">৳ 2,80,000</div>
                    <div className="text-[10px] text-orange-600 mt-0.5">22% of digital</div>
                  </div>
                  <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-900/40">
                    <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Cash Counter</div>
                    <div className="text-xl font-black text-emerald-800 dark:text-emerald-200 mt-1">৳ 1,95,500</div>
                    <div className="text-[10px] text-emerald-600 mt-0.5">Physical deposits</div>
                  </div>
                  <div className="p-4 bg-indigo-50 dark:bg-indigo-950/30 rounded-2xl border border-indigo-200 dark:border-indigo-900/40">
                    <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300">Bank Transfers</div>
                    <div className="text-xl font-black text-indigo-800 dark:text-indigo-200 mt-1">৳ 60,000</div>
                    <div className="text-[10px] text-indigo-600 mt-0.5">Direct EFT / Pay Order</div>
                  </div>
                </div>

                {/* Daily Aggregation Table */}
                <div className="space-y-3">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Monthly Day-by-Day Summary</h4>
                  <div className="responsive-table-wrap overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl" tabIndex={0} role="region" aria-label="Monthly day-by-day collection summary">
                    <table className="responsive-stack-table w-full text-left text-xs min-w-[520px]">
                      <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 font-semibold">
                        <tr>
                          <th className="p-3">Date</th>
                          <th className="p-3">Receipts Issued</th>
                          <th className="p-3">Cash Collected</th>
                          <th className="p-3">Digital (MFS)</th>
                          <th className="p-3 text-right">Day Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        <tr>
                          <td data-label="Date" className="p-3 font-semibold">Oct 15, 2026</td>
                          <td data-label="Receipts Issued" className="p-3">28 Receipts</td>
                          <td data-label="Cash Collected" className="p-3">৳ 12,000</td>
                          <td data-label="Digital (MFS)" className="p-3">৳ 23,500</td>
                          <td data-label="Day Total" className="p-3 text-right font-black text-emerald-600">৳ 35,500</td>
                        </tr>
                        <tr>
                          <td data-label="Date" className="p-3 font-semibold">Oct 14, 2026</td>
                          <td data-label="Receipts Issued" className="p-3">34 Receipts</td>
                          <td data-label="Cash Collected" className="p-3">৳ 18,500</td>
                          <td data-label="Digital (MFS)" className="p-3">৳ 31,000</td>
                          <td data-label="Day Total" className="p-3 text-right font-black text-emerald-600">৳ 49,500</td>
                        </tr>
                        <tr>
                          <td data-label="Date" className="p-3 font-semibold">Oct 13, 2026</td>
                          <td data-label="Receipts Issued" className="p-3">22 Receipts</td>
                          <td data-label="Cash Collected" className="p-3">৳ 9,000</td>
                          <td data-label="Digital (MFS)" className="p-3">৳ 19,200</td>
                          <td data-label="Day Total" className="p-3 text-right font-black text-emerald-600">৳ 28,200</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* ─── PRINTABLE MONEY RECEIPT MODAL ─────────────────────────── */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 w-full max-w-xl max-h-[90dvh] overflow-y-auto print:max-h-none print:overflow-visible rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl print:shadow-none p-5 sm:p-6 md:p-8 space-y-6 relative my-auto">
            
            {/* Modal Controls */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 print:hidden">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Official Money Receipt</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 min-h-[40px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Receipt</span>
                </button>
                <button
                  type="button"
                  aria-label="Close receipt"
                  onClick={() => setActiveReceipt(null)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Printable Receipt Body */}
            <div id="printable-receipt" className="space-y-5 text-slate-800 dark:text-slate-100">
              
              {/* School Header */}
              <div className="text-center space-y-1 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="text-xl font-black tracking-tight text-emerald-700 dark:text-emerald-400">
                  BORNOMALA IDEAL SCHOOL
                </div>
                <div className="text-xs font-bengla font-semibold text-slate-600 dark:text-slate-300">
                  বর্ণমালা আইডিয়াল স্কুল &bull; মহাদিবাগ, গঞ্জপাড়া রোড, খাগড়াছড়ি সদর, খাগড়াছড়ি - ৪৪০০
                </div>
                <div className="text-[11px] text-slate-400">
                  EIIN: 134215 &bull; Phone: +880 2-9661234 &bull; accounts@bornomala.edu.bd
                </div>
                <div className="inline-block mt-1 px-3 py-0.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 rounded-full font-bold text-xs uppercase tracking-wider border border-emerald-200 dark:border-emerald-800">
                  Student Fee Money Receipt
                </div>
              </div>

              {/* Receipt & Student Meta */}
              <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3 sm:gap-4 text-xs bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80">
                <div>
                  <div className="text-slate-400">Receipt No:</div>
                  <div className="font-mono font-bold text-emerald-600">{activeReceipt.receiptNo}</div>
                </div>
                <div>
                  <div className="text-slate-400">Payment Date:</div>
                  <div className="font-semibold">{activeReceipt.date}</div>
                </div>
                <div>
                  <div className="text-slate-400">Student Name:</div>
                  <div className="font-bold text-slate-900 dark:text-slate-100">{activeReceipt.studentName}</div>
                </div>
                <div>
                  <div className="text-slate-400">Student ID &amp; Roll:</div>
                  <div className="font-semibold">{activeReceipt.studentId} &bull; {activeReceipt.class} (Roll {activeReceipt.roll})</div>
                </div>
                <div>
                  <div className="text-slate-400">Payment Method:</div>
                  <div className="font-bold">{activeReceipt.method}</div>
                </div>
                <div>
                  <div className="text-slate-400">Transaction ID:</div>
                  <div className="font-mono font-bold">{activeReceipt.trxId}</div>
                </div>
              </div>

              {/* Fee Items Table */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-semibold">
                    <tr>
                      <th className="p-2.5">Description</th>
                      <th className="p-2.5 text-right">Amount (৳)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    <tr>
                      <td className="p-2.5">Tuition &amp; Educational Service Fee (October 2026)</td>
                      <td className="p-2.5 text-right font-semibold">৳ {activeReceipt.amount?.toLocaleString()}</td>
                    </tr>
                  </tbody>
                  <tfoot className="bg-slate-50 dark:bg-slate-800/60 font-bold border-t border-slate-200 dark:border-slate-800">
                    <tr>
                      <td className="p-2.5">Total Paid Amount:</td>
                      <td className="p-2.5 text-right text-emerald-600 font-black">৳ {activeReceipt.amount?.toLocaleString()}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Signatures */}
              <div className="pt-8 grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-6 sm:gap-8 text-center text-xs">
                <div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-slate-500 font-medium">
                    Student / Guardian Signature
                  </div>
                </div>
                <div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-emerald-600 font-bold">
                    Authorized Cashier / Accountant
                  </div>
                  <div className="text-[10px] text-slate-400">{activeReceipt.receivedBy}</div>
                </div>
              </div>

              <div className="text-center text-[10px] text-slate-400 pt-2 space-y-0.5">
                <div>This is a computer generated official receipt from Bornomala ERP System.</div>
                {activeReceipt.integrityHash && (
                  <div className="font-mono text-emerald-600 dark:text-emerald-400">
                    Verification Hash: {activeReceipt.integrityHash}
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
