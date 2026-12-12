'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Landmark,
  Printer,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import {
  AccountOfficerProfile,
  generate8DigitSecurityCode,
  getClassPeriodicFees,
  getDhakaCurrentDateParts,
  getExpandedClassExamFees,
  getStudentMonthlyFee,
  getStudentPaidState,
  isExamFeePaidForStudent,
  isPeriodicFeePaidForStudent,
  MONTHS_OF_YEAR,
  PeriodicFeeItem,
} from './accountantUtils';

type PaymentMethod = 'Cash' | 'bKash' | 'Nagad' | 'Bank';

interface StudentPaymentModalProps {
  open: boolean;
  student: any | null;
  onClose: () => void;
  feeStructures: any[];
  examFees: any[];
  payments: any[];
  officer: AccountOfficerProfile;
  onPaymentApproved: (savedRecord: any) => void;
  onOpenReceipt: (receipt: any) => void;
}

export default function StudentPaymentModal({
  open,
  student,
  onClose,
  feeStructures,
  examFees,
  payments,
  officer,
  onPaymentApproved,
  onOpenReceipt,
}: StudentPaymentModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { year, isoDate } = useMemo(() => getDhakaCurrentDateParts(), []);
  const academicYear = String(year);

  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [selectedExams, setSelectedExams] = useState<string[]>([]);
  const [selectedPeriodicKeys, setSelectedPeriodicKeys] = useState<string[]>([]);
  const [anyAmount, setAnyAmount] = useState<string>('');
  const [anyNote, setAnyNote] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [trxId, setTrxId] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedReceipt, setConfirmedReceipt] = useState<any | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Reset form selections whenever a new student opens
  useEffect(() => {
    if (open && student) {
      setSelectedMonths([]);
      setSelectedExams([]);
      setSelectedPeriodicKeys([]);
      setAnyAmount('');
      setAnyNote('');
      setPaymentMethod(null);
      setTrxId('');
      setErrorMsg(null);
      setConfirmedReceipt(null);
    }
  }, [open, student?.id]);

  const monthlyFee = useMemo(
    () => (student ? getStudentMonthlyFee(student.class, feeStructures) : 0),
    [student, feeStructures]
  );

  const classExamFees = useMemo(
    () => (student ? getExpandedClassExamFees(student.class, examFees) : []),
    [student, examFees]
  );

  const classPeriodicFees = useMemo(
    () => (student ? getClassPeriodicFees(student.class, feeStructures) : []),
    [student, feeStructures]
  );

  const paidState = useMemo(
    () =>
      student
        ? getStudentPaidState(student.id, payments, academicYear)
        : {
            paidMonths: new Set<string>(),
            paidExams: new Set<string>(),
            paidExamKeys: new Set<string>(),
            paidCustomFees: new Set<string>(),
          },
    [student, payments, academicYear]
  );
  const { paidMonths } = paidState;

  // Strict sequence handler for 12 Monthly boxes
  const handleToggleMonth = (monthName: string, idx: number) => {
    setErrorMsg(null);
    if (paidMonths.has(monthName)) return;

    if (selectedMonths.includes(monthName)) {
      // Unselecting an earlier yellow month automatically unselects subsequent yellow months
      const remaining = selectedMonths.filter(m => {
        const mIdx = MONTHS_OF_YEAR.indexOf(m as any);
        return mIdx < idx;
      });
      setSelectedMonths(remaining);
      return;
    }

    // Must have all prior months either Paid or Selected
    for (let i = 0; i < idx; i += 1) {
      const prevMonth = MONTHS_OF_YEAR[i];
      if (!paidMonths.has(prevMonth) && !selectedMonths.includes(prevMonth)) {
        setErrorMsg(
          `Sequential rule: Please select/pay ${prevMonth} before selecting ${monthName}.`
        );
        return;
      }
    }

    setSelectedMonths(prev => [...prev, monthName]);
  };

  // Strict sequence handler for Class-wise Admin Exam Fee boxes
  const handleToggleExam = (examObj: any, idx: number) => {
    setErrorMsg(null);
    const examName = String(examObj?.examName || examObj?.examType || '');
    if (!examName || isExamFeePaidForStudent(examObj, paidState)) return;

    if (selectedExams.includes(examName)) {
      const remaining = selectedExams.filter(name => {
        const exIdx = classExamFees.findIndex(e => String(e.examName || e.examType) === name);
        return exIdx !== -1 && exIdx < idx;
      });
      setSelectedExams(remaining);
      return;
    }

    for (let i = 0; i < idx; i += 1) {
      const prevEx = classExamFees[i];
      const prevExamName = String(prevEx?.examName || prevEx?.examType || '');
      if (prevEx && !isExamFeePaidForStudent(prevEx, paidState) && !selectedExams.includes(prevExamName)) {
        setErrorMsg(
          `Sequential rule: Please select/pay "${prevExamName}" before selecting "${examName}".`
        );
        return;
      }
    }

    setSelectedExams(prev => [...prev, examName]);
  };

  const handleTogglePeriodic = (item: PeriodicFeeItem) => {
    setErrorMsg(null);
    if (isPeriodicFeePaidForStudent(item, paidState)) return;
    setSelectedPeriodicKeys(prev =>
      prev.includes(item.key) ? prev.filter(k => k !== item.key) : [...prev, item.key]
    );
  };

  const parsedAnyAmount = Math.max(0, Number(anyAmount) || 0);
  const monthlySubtotal = selectedMonths.length * monthlyFee;
  const examSubtotal = selectedExams.reduce((sum, name) => {
    const ex =
      classExamFees.find(e => String(e.examName || e.examType) === name) ||
      examFees.find(e => String(e.examName || e.examType) === name);
    return sum + (Number(ex?.amount) || 0);
  }, 0);
  const periodicSubtotal = selectedPeriodicKeys.reduce((sum, key) => {
    const pf = classPeriodicFees.find(p => p.key === key);
    return sum + (Number(pf?.amount) || 0);
  }, 0);
  const grandTotal = monthlySubtotal + examSubtotal + periodicSubtotal + parsedAnyAmount;

  const handleApprovePayment = async () => {
    if (!student) return;
    setErrorMsg(null);

    if (grandTotal <= 0) {
      setErrorMsg('Please select at least one Monthly box, Exam/Periodic box, or enter an amount in Any Section.');
      return;
    }
    if (!paymentMethod) {
      setErrorMsg('Mandatory: Please click one payment method box (Cash, bKash, Nagad, or Bank).');
      return;
    }

    const items: { name: string; amount: number }[] = [];
    for (const m of selectedMonths) {
      items.push({ name: `Monthly Fee (${m} ${academicYear})`, amount: monthlyFee });
    }
    for (const exName of selectedExams) {
      const exObj =
        classExamFees.find(e => String(e.examName || e.examType) === exName) ||
        examFees.find(e => String(e.examName || e.examType) === exName);
      items.push({ name: `Exam Fee (${exName})`, amount: Number(exObj?.amount) || 0 });
    }
    for (const key of selectedPeriodicKeys) {
      const pf = classPeriodicFees.find(p => p.key === key);
      if (pf) {
        items.push({ name: `${pf.label} (${pf.frequencyLabel})`, amount: pf.amount });
      }
    }
    if (parsedAnyAmount > 0) {
      items.push({
        name: anyNote.trim() ? `Other: ${anyNote.trim()}` : 'Other / Miscellaneous Fee',
        amount: parsedAnyAmount,
      });
    }

    setIsSubmitting(true);
    const payload = {
      studentId: student.id,
      studentName: student.name,
      class: `Class ${student.class}`,
      roll: student.roll,
      baseAmount: grandTotal,
      amount: grandTotal,
      method: paymentMethod,
      trxId: trxId.trim(),
      remarks: anyNote.trim(),
      receivedBy: `${officer.name} (${officer.roleLabel})`,
      paidMonths: selectedMonths,
      paidExams: selectedExams,
      paidCustomFees: selectedPeriodicKeys,
      anyAmount: parsedAnyAmount,
      anyNote: anyNote.trim(),
      academicYear,
      paymentDateIso: isoDate,
      items,
    };

    const res = await api.createPaymentSecure(payload);
    setIsSubmitting(false);

    if (!res.ok && !res.networkError) {
      setErrorMsg(res.message || 'Payment approval failed.');
      return;
    }

    const securityCode = res.ok && res.data?.securityCode ? res.data.securityCode : generate8DigitSecurityCode();
    const savedRecord =
      res.ok && res.data
        ? res.data
        : {
            ...payload,
            receiptNo: `REC-${academicYear}-${Date.now().toString().slice(-6)}`,
            securityCode,
            trxId: trxId.trim() || `${paymentMethod.toUpperCase()}-${securityCode}`,
            date: new Date().toLocaleString('en-US', {
              timeZone: 'Asia/Dhaka',
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            }),
            status: 'Confirmed',
          };

    onPaymentApproved(savedRecord);
    setConfirmedReceipt(savedRecord);
    setSelectedMonths([]);
    setSelectedExams([]);
    setAnyAmount('');
    setAnyNote('');
    setTrxId('');
  };

  if (!open || !student) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="student-fee-popup-title"
      onCancel={e => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-1.25rem)] max-w-4xl rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0 text-slate-800 dark:text-slate-100 shadow-2xl overflow-hidden"
    >
      {/* Popup Header */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-800/60">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 id="student-fee-popup-title" className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100">
              {student.name}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
              {student.id}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Class {student.class} - Section {student.section} &bull; Roll #{student.roll} &bull; Monthly Fee: ৳{monthlyFee.toLocaleString()}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close fee collection popup"
          className="min-h-[40px] min-w-[40px] shrink-0 flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="max-h-[80dvh] overflow-y-auto p-5 sm:p-6 space-y-6">
        {errorMsg && (
          <div role="alert" className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {confirmedReceipt && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-400 dark:border-emerald-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 text-xs">
              <div className="font-extrabold text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Payment Approved! Receipt #{confirmedReceipt.receiptNo}</span>
              </div>
              <div className="text-emerald-700 dark:text-emerald-300">
                Security Code: <strong className="font-mono text-sm">{confirmedReceipt.securityCode}</strong> &bull; Paid: <strong>৳{Number(confirmedReceipt.amount || 0).toLocaleString()}</strong> ({confirmedReceipt.method})
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenReceipt(confirmedReceipt)}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow shrink-0 transition"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Generate / Print Receipt</span>
            </button>
          </div>
        )}

        {/* ─── SECTION i: MONTHLY PAYMENT SECTION (12 BOXES) ─── */}
        <section aria-labelledby="monthly-payment-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="monthly-payment-heading" className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                i. Monthly Payment Section ({academicYear})
              </h2>
              <p className="text-[11px] text-slate-500">
                Click in sequence (January &rarr; December). Red = Unpaid, Yellow = Selected, Green = Paid
              </p>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-bold">
              <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-300">Unpaid</span>
              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-400">Selected</span>
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 border border-emerald-400">Paid</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {MONTHS_OF_YEAR.map((monthName, idx) => {
              const isPaid = paidMonths.has(monthName);
              const isSelected = selectedMonths.includes(monthName);

              return (
                <button
                  key={monthName}
                  type="button"
                  disabled={isPaid}
                  onClick={() => handleToggleMonth(monthName, idx)}
                  className={`p-3 rounded-2xl border-2 text-center transition flex flex-col items-center justify-between min-h-[84px] ${
                    isPaid
                      ? 'bg-emerald-500/15 border-emerald-500 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-600 dark:text-emerald-200 cursor-default'
                      : isSelected
                      ? 'bg-amber-300/35 border-amber-500 text-amber-950 dark:bg-amber-900/40 dark:border-amber-400 dark:text-amber-100 shadow-md scale-[1.02]'
                      : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-400 text-rose-900 dark:bg-rose-950/40 dark:border-rose-700 dark:text-rose-200'
                  }`}
                >
                  <span className="text-xs font-extrabold">{monthName}</span>
                  <span className="text-sm font-mono font-black">৳{monthlyFee.toLocaleString()}</span>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider">
                    {isPaid ? 'Paid' : isSelected ? 'Selected' : 'Unpaid'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ─── SECTION ii: EXAM & PERIODIC NON-MONTHLY FEES (ADMIN CLASS-WISE) ─── */}
        <section aria-labelledby="exam-fee-heading" className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <h2 id="exam-fee-heading" className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              ii. Exam &amp; Periodic Fees Section (Class {student.class})
            </h2>
            <p className="text-[11px] text-slate-500">
              Exam fees &amp; non-monthly class fees (e.g. 1x/Year, 2x/Year) &bull; Paid items turn green automatically
            </p>
          </div>

          {classExamFees.length === 0 && classPeriodicFees.length === 0 ? (
            <div className="p-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-400 text-center">
              No active exam or periodic fees configured by Admin for Class {student.class} yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {classExamFees.map((ex, idx) => {
                const examName = String(ex.examName || ex.examType || '');
                const amt = Number(ex.amount) || 0;
                const isPaid = isExamFeePaidForStudent(ex, paidState);
                const isSelected = selectedExams.includes(examName);

                return (
                  <button
                    key={ex.id || `${ex.classId || 'cls'}-${examName}-${idx}`}
                    type="button"
                    disabled={isPaid}
                    onClick={() => handleToggleExam(ex, idx)}
                    className={`p-3.5 rounded-2xl border-2 text-center transition flex flex-col items-center justify-between min-h-[92px] ${
                      isPaid
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-600 dark:text-emerald-200 cursor-default'
                        : isSelected
                        ? 'bg-amber-300/35 border-amber-500 text-amber-950 dark:bg-amber-900/40 dark:border-amber-400 dark:text-amber-100 shadow-md scale-[1.02]'
                        : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-400 text-rose-900 dark:bg-rose-950/40 dark:border-rose-700 dark:text-rose-200'
                    }`}
                  >
                    <span className="text-xs font-extrabold">{examName}</span>
                    <span className="text-[10px] font-semibold opacity-75">
                      Exam Fee &bull; {ex.frequencyLabel || '1x / Year'}
                    </span>
                    <span className="text-sm font-mono font-black">৳{amt.toLocaleString()}</span>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider">
                      {isPaid ? 'Paid' : isSelected ? 'Selected' : 'Unpaid'}
                    </span>
                  </button>
                );
              })}

              {classPeriodicFees.map(pf => {
                const isPaid = isPeriodicFeePaidForStudent(pf, paidState);
                const isSelected = selectedPeriodicKeys.includes(pf.key);

                return (
                  <button
                    key={pf.key}
                    type="button"
                    disabled={isPaid}
                    onClick={() => handleTogglePeriodic(pf)}
                    className={`p-3.5 rounded-2xl border-2 text-center transition flex flex-col items-center justify-between min-h-[92px] ${
                      isPaid
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-600 dark:text-emerald-200 cursor-default'
                        : isSelected
                        ? 'bg-amber-300/35 border-amber-500 text-amber-950 dark:bg-amber-900/40 dark:border-amber-400 dark:text-amber-100 shadow-md scale-[1.02]'
                        : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-400 text-rose-900 dark:bg-rose-950/40 dark:border-rose-700 dark:text-rose-200'
                    }`}
                  >
                    <span className="text-xs font-extrabold">{pf.label}</span>
                    <span className="text-[10px] font-semibold opacity-75">{pf.frequencyLabel}</span>
                    <span className="text-sm font-mono font-black">৳{pf.amount.toLocaleString()}</span>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider">
                      {isPaid ? 'Paid' : isSelected ? 'Selected' : 'Unpaid'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* ─── SECTION iii: ANY SECTION (AMOUNT + NOTE) ─── */}
        <section aria-labelledby="any-section-heading" className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <h2 id="any-section-heading" className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            iii. Any Section (Other / Custom Fee)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4">
              <label htmlFor="any-fee-amount" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Amount (৳)
              </label>
              <input
                id="any-fee-amount"
                type="number"
                min="0"
                step="any"
                placeholder="0"
                value={anyAmount}
                onChange={e => setAnyAmount(e.target.value)}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="sm:col-span-8">
              <label htmlFor="any-fee-note" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Note (e.g., ID Card, Picnic, Development, TC)
              </label>
              <input
                id="any-fee-note"
                type="text"
                placeholder="Write purpose or note for this amount..."
                value={anyNote}
                onChange={e => setAnyNote(e.target.value)}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </section>

        {/* ─── MANDATORY PAYMENT METHOD (4 BOXES) ─── */}
        <section aria-labelledby="payment-method-heading" className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="payment-method-heading" className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              Payment Method (Mandatory Click) *
            </h2>
            <span className="text-[11px] font-semibold text-slate-400">
              Select Cash, bKash, Nagad, or Bank before Approve
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(
              [
                { key: 'Cash', label: 'Cash', icon: Banknote, activeClass: 'bg-emerald-600 text-white border-emerald-600' },
                { key: 'bKash', label: 'bKash', icon: Smartphone, activeClass: 'bg-pink-600 text-white border-pink-600' },
                { key: 'Nagad', label: 'Nagad', icon: Smartphone, activeClass: 'bg-orange-600 text-white border-orange-600' },
                { key: 'Bank', label: 'Bank', icon: Landmark, activeClass: 'bg-indigo-600 text-white border-indigo-600' },
              ] as const
            ).map(item => {
              const Icon = item.icon;
              const active = paymentMethod === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setPaymentMethod(item.key);
                    setErrorMsg(null);
                  }}
                  aria-pressed={active}
                  className={`p-3.5 min-h-[64px] rounded-2xl border-2 font-extrabold text-xs flex flex-col items-center justify-center gap-1.5 transition ${
                    active
                      ? `${item.activeClass} shadow-lg`
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-400'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {paymentMethod && paymentMethod !== 'Cash' && (
            <div className="max-w-sm">
              <label htmlFor="optional-trx-id" className="block text-[11px] font-bold text-slate-500 mb-1">
                {paymentMethod} Transaction ID / Reference (Optional)
              </label>
              <input
                id="optional-trx-id"
                type="text"
                value={trxId}
                onChange={e => setTrxId(e.target.value)}
                placeholder="Leave blank to auto-generate reference"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}
        </section>

        {/* ─── TOTAL & APPROVE FOOTER ─── */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span>Account Officer: {officer.name} &bull; 8-digit Security Code generated on approve</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-emerald-400">
              Total Payable: ৳{grandTotal.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-300">
              Monthly ({selectedMonths.length}): ৳{monthlySubtotal.toLocaleString()} &bull; Exam ({selectedExams.length}): ৳{examSubtotal.toLocaleString()} &bull; Periodic ({selectedPeriodicKeys.length}): ৳{periodicSubtotal.toLocaleString()} &bull; Any: ৳{parsedAnyAmount.toLocaleString()}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {confirmedReceipt && (
              <button
                type="button"
                onClick={() => onOpenReceipt(confirmedReceipt)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>Print Receipt</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleApprovePayment}
              disabled={isSubmitting}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-slate-950 font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 shadow-lg transition"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{isSubmitting ? 'Approving...' : 'Approve Payment'}</span>
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
