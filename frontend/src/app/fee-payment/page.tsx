'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  GraduationCap,
  Printer,
  Receipt,
  Search,
  Smartphone,
  Wallet,
} from 'lucide-react';
import {
  api,
  INITIAL_CLASSES,
  INITIAL_EXAM_FEES,
  INITIAL_FEE_STRUCTURES,
  INITIAL_SCHOOL_SETTINGS,
} from '@/lib/api';
import { useInstitutionBranding } from '@/lib/useInstitutionBranding';
import {
  MONTHS_OF_YEAR,
  getClassPeriodicFees,
  getDhakaCurrentDateParts,
  getExpandedClassExamFees,
  getStudentMonthlyFee,
  getStudentPaidState,
  isExamFeePaidForStudent,
  isPeriodicFeePaidForStudent,
  sortStudentsByClassAndRoll,
} from '@/components/accountant/accountantUtils';
import FolkSideBorders from '@/components/shared/FolkSideBorders';

export default function FeeStatusAndHistoryPage() {
  const { bengaliName } = useInstitutionBranding();
  const { year: dhakaYear, monthIndex: runningMonthIndex } = useMemo(
    () => getDhakaCurrentDateParts(),
    []
  );
  const academicYear = String(dhakaYear || 2026);

  // Master data (hydrated from backend public options with local fallback)
  const [students, setStudents] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>(INITIAL_CLASSES);
  const [feeStructures, setFeeStructures] = useState<any[]>(INITIAL_FEE_STRUCTURES);
  const [examFees, setExamFees] = useState<any[]>(INITIAL_EXAM_FEES);
  const [localPayments, setLocalPayments] = useState<any[]>([]);
  const [bkashNumber, setBkashNumber] = useState<string>(INITIAL_SCHOOL_SETTINGS.bkashNumber);
  const [copiedBkash, setCopiedBkash] = useState<boolean>(false);

  // Search filter bar states: Class -> Section (if) -> Name -> Search button
  const [selectedClass, setSelectedClass] = useState<string>('10');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');

  // Active searched student & live read-only status/history
  const [searchedStudent, setSearchedStudent] = useState<any | null>(null);
  const [remotePaidMonths, setRemotePaidMonths] = useState<string[]>([]);
  const [remotePaidExams, setRemotePaidExams] = useState<string[]>([]);
  const [remotePaidCustomFees, setRemotePaidCustomFees] = useState<string[]>([]);
  const [remoteReceipts, setRemoteReceipts] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const storedStudents = localStorage.getItem('bornomala_students');
        if (storedStudents) {
          const parsed = JSON.parse(storedStudents);
          if (Array.isArray(parsed)) {
            setStudents(sortStudentsByClassAndRoll(parsed));
          }
        }
        const storedClasses = localStorage.getItem('bornomala_classes');
        if (storedClasses) {
          const parsed = JSON.parse(storedClasses);
          if (Array.isArray(parsed) && parsed.length > 0) setClasses(parsed);
        }
        const storedFees = localStorage.getItem('bornomala_fee_structures');
        if (storedFees) {
          const parsed = JSON.parse(storedFees);
          if (Array.isArray(parsed) && parsed.some((f: any) => f?.classId)) {
            setFeeStructures(parsed);
          }
        }
        const storedExamFees = localStorage.getItem('bornomala_exam_fees');
        if (storedExamFees) {
          const parsed = JSON.parse(storedExamFees);
          if (Array.isArray(parsed) && parsed.length > 0) setExamFees(parsed);
        }
        const storedPayments = localStorage.getItem('bornomala_payments');
        if (storedPayments) {
          const parsed = JSON.parse(storedPayments);
          if (Array.isArray(parsed)) setLocalPayments(parsed);
        }
        const storedSettings = localStorage.getItem('bornomala_settings');
        if (storedSettings) {
          const parsed = JSON.parse(storedSettings);
          if (parsed?.bkashNumber) setBkashNumber(String(parsed.bkashNumber));
        }
      } catch {
        // Ignore storage read errors
      }
    }

    let cancelled = false;
    (async () => {
      const [res, settingsRes] = await Promise.all([
        api.getPublicFeeOptions(),
        api.getSettingsSecure(),
      ]);
      if (cancelled) return;
      if (settingsRes.ok && settingsRes.data?.bkashNumber) {
        setBkashNumber(String(settingsRes.data.bkashNumber));
        localStorage.setItem('bornomala_settings', JSON.stringify(settingsRes.data));
      }
      if (!res.ok || !res.data) return;
      const d = res.data;
      if (Array.isArray(d.students)) {
        setStudents(sortStudentsByClassAndRoll(d.students));
        localStorage.setItem('bornomala_students', JSON.stringify(d.students));
      }
      if (Array.isArray(d.classes) && d.classes.length > 0) {
        setClasses(d.classes);
      }
      if (Array.isArray(d.feeStructures) && d.feeStructures.length > 0) {
        setFeeStructures(d.feeStructures);
      }
      if (Array.isArray(d.examFees) && d.examFees.length > 0) {
        setExamFees(d.examFees);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const availableSections = useMemo(() => {
    const classMeta = classes.find((c: any) => String(c.classId) === String(selectedClass));
    const fromMeta: string[] = Array.isArray(classMeta?.sections) ? classMeta.sections : [];
    const fromStudents = students
      .filter(s => String(s.class) === String(selectedClass) && s.section)
      .map(s => String(s.section));
    return Array.from(new Set([...fromMeta, ...fromStudents])).filter(Boolean);
  }, [classes, students, selectedClass]);

  const matchingStudents = useMemo(() => {
    return students.filter(s => {
      const sameClass = String(s.class) === String(selectedClass);
      const sameSec =
        selectedSection === 'all' ||
        String(s.section || '').toLowerCase() === String(selectedSection).toLowerCase();
      return sameClass && sameSec;
    });
  }, [students, selectedClass, selectedSection]);

  useEffect(() => {
    if (matchingStudents.length === 0) {
      setSelectedStudentId('');
      return;
    }
    const stillExists = matchingStudents.some(s => String(s.id) === String(selectedStudentId));
    if (!stillExists) {
      setSelectedStudentId(String(matchingStudents[0].id));
    }
  }, [matchingStudents, selectedStudentId]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError(null);

    const target = matchingStudents.find(s => String(s.id) === String(selectedStudentId));
    if (!target) {
      setSearchedStudent(null);
      setSearchError('No student matched the selected class/section/name.');
      return;
    }

    setIsSearching(true);
    const statusRes = await api.getPublicStudentFeeStatus(target.id, academicYear);
    setIsSearching(false);

    if (statusRes.ok && statusRes.data) {
      setRemotePaidMonths(
        Array.isArray(statusRes.data.paidMonths) ? statusRes.data.paidMonths : []
      );
      setRemotePaidExams(
        Array.isArray(statusRes.data.paidExams) ? statusRes.data.paidExams : []
      );
      setRemotePaidCustomFees(
        Array.isArray(statusRes.data.paidCustomFees) ? statusRes.data.paidCustomFees : []
      );
      setRemoteReceipts(
        Array.isArray(statusRes.data.receipts) ? statusRes.data.receipts : []
      );
    } else {
      setRemotePaidMonths([]);
      setRemotePaidExams([]);
      setRemotePaidCustomFees([]);
      setRemoteReceipts([]);
    }

    setSearchedStudent(target);
  };

  const mergedPaidState = useMemo(() => {
    if (!searchedStudent) {
      return {
        paidMonths: new Set<string>(),
        paidExams: new Set<string>(),
        paidExamKeys: new Set<string>(),
        paidCustomFees: new Set<string>(),
      };
    }
    const syntheticPayment =
      remotePaidMonths.length > 0 || remotePaidExams.length > 0 || remotePaidCustomFees.length > 0
        ? [
            {
              studentId: searchedStudent.id,
              academicYear,
              paidMonths: remotePaidMonths,
              paidExams: remotePaidExams,
              paidCustomFees: remotePaidCustomFees,
            },
          ]
        : [];
    return getStudentPaidState(
      searchedStudent.id,
      [...syntheticPayment, ...localPayments],
      academicYear
    );
  }, [searchedStudent, remotePaidMonths, remotePaidExams, remotePaidCustomFees, localPayments, academicYear]);

  // Combine unique payment receipts for history display
  const paymentHistoryList = useMemo(() => {
    if (!searchedStudent) return [];
    const localMatching = localPayments.filter(
      p => String(p.studentId) === String(searchedStudent.id)
    );
    const seen = new Set<string>();
    const combined: any[] = [];
    for (const r of [...remoteReceipts, ...localMatching]) {
      const key = String(r.receiptNo || `${r.date}-${r.amount}`);
      if (seen.has(key)) continue;
      seen.add(key);
      combined.push(r);
    }
    return combined;
  }, [searchedStudent, remoteReceipts, localPayments]);

  const monthlyRate = useMemo(() => {
    if (!searchedStudent) return 0;
    return getStudentMonthlyFee(searchedStudent.class, feeStructures);
  }, [searchedStudent, feeStructures]);

  const activeClassExams = useMemo(() => {
    if (!searchedStudent) return [];
    return getExpandedClassExamFees(searchedStudent.class, examFees);
  }, [searchedStudent, examFees]);

  const activeClassPeriodic = useMemo(() => {
    if (!searchedStudent) return [];
    return getClassPeriodicFees(searchedStudent.class, feeStructures);
  }, [searchedStudent, feeStructures]);

  const paidCount = MONTHS_OF_YEAR.filter(m => mergedPaidState.paidMonths.has(m)).length;

  return (
    <div className="relative min-h-dvh bg-gradient-to-br from-emerald-50 via-white to-green-50 dark:from-slate-950 dark:via-slate-900 dark:to-emerald-950/30 text-slate-800 dark:text-slate-100 flex flex-col">
      <FolkSideBorders variant="subpage" />
      {/* Header Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-emerald-200/80 dark:border-emerald-900/50 shadow-sm print:hidden">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold transition shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>হোম</span>
            </Link>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-extrabold text-emerald-900 dark:text-emerald-200 truncate font-bengali">
                বেতন ও ফি স্ট্যাটাস (Fee &amp; Payment History)
              </h1>
              <p className="text-[11px] sm:text-xs text-emerald-700/80 dark:text-emerald-400 truncate">
                {bengaliName} • Academic Session {academicYear}
              </p>
            </div>
          </div>

          {searchedStudent && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition shrink-0"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print Statement</span>
            </button>
          )}
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 py-6 sm:py-8 space-y-6">
        {/* bKash Payment Info Banner */}
        <section className="bg-gradient-to-r from-[#fff0f6] via-white to-emerald-50/70 dark:from-[#2b0f1d] dark:via-slate-900 dark:to-emerald-950/30 rounded-3xl border border-pink-200 dark:border-pink-900/60 shadow-sm p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#E2136E] text-white flex items-center justify-center shadow-md shadow-pink-600/20 shrink-0">
              <Smartphone className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-pink-100 dark:bg-pink-950/80 text-[#E2136E] dark:text-pink-300">
                bKash Payment
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white font-bengali leading-snug">
                bKash এর মাধ্যমে বেতন পরিশোধ করুন
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-bengali">
                Send Money / Payment করার সময় রেফারেন্সে শিক্ষার্থীর নাম, শ্রেণি ও রোল উল্লেখ করুন।
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-white dark:bg-slate-900 border-2 border-pink-200 dark:border-pink-800/80 rounded-2xl px-4 py-3 shadow-xs shrink-0">
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                bKash Number
              </span>
              <span className="font-mono text-lg sm:text-xl font-black text-[#E2136E] dark:text-pink-400 tracking-wide">
                {bkashNumber}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (typeof navigator !== 'undefined' && navigator.clipboard) {
                  navigator.clipboard.writeText(bkashNumber);
                }
                setCopiedBkash(true);
                setTimeout(() => setCopiedBkash(false), 2000);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 dark:bg-pink-950/60 dark:hover:bg-pink-900/60 text-[#E2136E] dark:text-pink-300 text-xs font-bold transition"
              title="Copy bKash Number"
            >
              {copiedBkash ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedBkash ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </section>

        {/* Search Filter Card */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-emerald-200 dark:border-emerald-900/60 border-t-4 border-t-emerald-600 shadow-lg shadow-emerald-950/5 p-5 sm:p-6 print:hidden">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white font-bengali">
                শিক্ষার্থীর বেতন ও ফি স্ট্যাটাস খুঁজুন
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Select Class, Section (if any), and Student Name, then click Search
              </p>
            </div>
          </div>

          <search>
            <form
              onSubmit={handleSearch}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end"
            >
              <div>
                <label
                  htmlFor="fee-class-select"
                  className="block text-xs font-bold text-emerald-900 dark:text-emerald-300 mb-1.5"
                >
                  Select Class *
                </label>
                <select
                  id="fee-class-select"
                  name="class"
                  value={selectedClass}
                  onChange={e => {
                    setSelectedClass(e.target.value);
                    setSelectedSection('all');
                  }}
                  required
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-emerald-200 dark:border-slate-700 bg-emerald-50/40 dark:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  {classes.map((cls: any) => (
                    <option key={cls.classId} value={String(cls.classId)}>
                      {cls.name || `Class ${cls.classId}`}
                    </option>
                  ))}
                </select>
              </div>

              {availableSections.length > 1 && (
                <div>
                  <label
                    htmlFor="fee-section-select"
                    className="block text-xs font-bold text-emerald-900 dark:text-emerald-300 mb-1.5"
                  >
                    Select Section (if any)
                  </label>
                  <select
                    id="fee-section-select"
                    name="section"
                    value={selectedSection}
                    onChange={e => setSelectedSection(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-emerald-200 dark:border-slate-700 bg-emerald-50/40 dark:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  >
                    <option value="all">All Sections</option>
                    {availableSections.map(sec => (
                      <option key={sec} value={sec}>
                        Section {sec}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="fee-student-select"
                  className="block text-xs font-bold text-emerald-900 dark:text-emerald-300 mb-1.5"
                >
                  Select Name *
                </label>
                <select
                  id="fee-student-select"
                  name="studentId"
                  value={selectedStudentId}
                  onChange={e => setSelectedStudentId(e.target.value)}
                  required
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-emerald-200 dark:border-slate-700 bg-emerald-50/40 dark:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  {matchingStudents.length === 0 ? (
                    <option value="">No students found in this class</option>
                  ) : (
                    matchingStudents.map(stu => (
                      <option key={stu.id} value={stu.id}>
                        {stu.name} (Sec {stu.section} • Roll {stu.roll})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <button
                type="submit"
                disabled={isSearching || matchingStudents.length === 0}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 disabled:opacity-50 text-white font-bold text-sm shadow-md shadow-emerald-600/20 inline-flex items-center justify-center gap-2 transition"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>{isSearching ? 'Searching...' : 'Search'}</span>
              </button>
            </form>
          </search>

          {searchError && (
            <p
              role="alert"
              className="mt-3 text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3 py-2 rounded-xl"
            >
              {searchError}
            </p>
          )}
        </section>

        {/* Prompt state before searching */}
        {!searchedStudent && (
          <section className="bg-white dark:bg-slate-900 rounded-3xl border border-emerald-200/80 dark:border-slate-800 p-10 text-center space-y-2 shadow-sm">
            <Wallet className="w-11 h-11 text-emerald-500 mx-auto" aria-hidden="true" />
            <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100 font-bengali">
              বেতন ও পেমেন্ট হিস্ট্রি দেখতে শিক্ষার্থী নির্বাচন করে Search দিন
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Select a student above and click Search to view their 12 Monthly Fee Boxes (Paid / Unpaid), Exam Fee status, and recorded payment details.
            </p>
          </section>
        )}

        {/* Read-Only Fee Boxes & Payment History Details */}
        {searchedStudent && (
          <div className="space-y-6">
            {/* Student Profile Strip */}
            <section className="bg-white dark:bg-slate-900 rounded-3xl border border-emerald-200 dark:border-emerald-900/60 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {searchedStudent.name}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    ID: {searchedStudent.id}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Class {searchedStudent.class} • Section {searchedStudent.section} • Roll {searchedStudent.roll} • Monthly Tuition Rate:{' '}
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    ৳{monthlyRate.toLocaleString()}
                  </strong>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                  {paidCount} / 12 Months Paid
                </span>
              </div>
            </section>

            {/* 12 Monthly Fee Status Boxes (Read-Only) */}
            <section className="bg-white dark:bg-slate-900 rounded-3xl border border-emerald-200 dark:border-emerald-900/60 p-5 sm:p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-sm sm:text-base font-extrabold text-emerald-900 dark:text-emerald-300 font-bengali">
                  ১২ মাসের বেতন স্ট্যাটাস (12 Monthly Fee Boxes — {academicYear})
                </h2>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  অফিস/অ্যাকাউন্ট্যান্ট কর্তৃক আপডেটকৃত
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {MONTHS_OF_YEAR.map((month, idx) => {
                  const isPaid = mergedPaidState.paidMonths.has(month);
                  const isCurrentOrPast = idx <= runningMonthIndex;

                  if (isPaid) {
                    return (
                      <div
                        key={month}
                        className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-500/80 flex flex-col justify-between gap-2 min-h-[84px]"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs sm:text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                            {month}
                          </span>
                          <CheckCircle2
                            className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                            aria-hidden="true"
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-emerald-700 dark:text-emerald-400">
                            ৳{monthlyRate.toLocaleString()}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white font-extrabold uppercase tracking-wide text-[10px]">
                            Paid
                          </span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={month}
                      className={`p-3.5 rounded-2xl border-2 flex flex-col justify-between gap-2 min-h-[84px] ${
                        isCurrentOrPast
                          ? 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60'
                          : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100">
                          {month}
                        </span>
                        <Clock
                          className={`w-4 h-4 shrink-0 ${
                            isCurrentOrPast ? 'text-rose-500' : 'text-amber-500'
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-600 dark:text-slate-300">
                          ৳{monthlyRate.toLocaleString()}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-extrabold uppercase tracking-wide text-[10px] ${
                            isCurrentOrPast
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                          }`}
                        >
                          Unpaid
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Other Fee Boxes (Admin-Configured Exam & Periodic Fees — Read-Only) */}
            {(activeClassExams.length > 0 || activeClassPeriodic.length > 0) && (
              <section className="bg-white dark:bg-slate-900 rounded-3xl border border-emerald-200 dark:border-emerald-900/60 p-5 sm:p-6 shadow-sm space-y-4">
                <h2 className="text-sm sm:text-base font-extrabold text-emerald-900 dark:text-emerald-300 font-bengali">
                  অন্যান্য ফি বক্স (Exam &amp; Periodic Fees)
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeClassExams.map((ex: any) => {
                    const examLabel = String(ex.examName || ex.examType || 'Exam Fee');
                    const examAmt = Math.max(0, Number(ex.amount) || 0);
                    const alreadyPaid = isExamFeePaidForStudent(ex, mergedPaidState);

                    return (
                      <div
                        key={ex.id || examLabel}
                        className={`p-4 rounded-2xl border-2 flex items-center justify-between gap-3 ${
                          alreadyPaid
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500/80'
                            : 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60'
                        }`}
                      >
                        <div>
                          <p
                            className={`text-sm font-extrabold ${
                              alreadyPaid
                                ? 'text-emerald-900 dark:text-emerald-200'
                                : 'text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            {examLabel} Exam Fee
                          </p>
                          <p
                            className={`text-xs font-bold ${
                              alreadyPaid
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            ৳{examAmt.toLocaleString()}
                          </p>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase inline-flex items-center gap-1 ${
                            alreadyPaid
                              ? 'bg-emerald-600 text-white'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300'
                          }`}
                        >
                          {alreadyPaid && <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                          {alreadyPaid ? 'Paid' : 'Unpaid'}
                        </span>
                      </div>
                    );
                  })}

                  {activeClassPeriodic.map((pf: any) => {
                    const alreadyPaid = isPeriodicFeePaidForStudent(pf, mergedPaidState);
                    return (
                      <div
                        key={pf.key}
                        className={`p-4 rounded-2xl border-2 flex items-center justify-between gap-3 ${
                          alreadyPaid
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500/80'
                            : 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60'
                        }`}
                      >
                        <div>
                          <p
                            className={`text-sm font-extrabold ${
                              alreadyPaid
                                ? 'text-emerald-900 dark:text-emerald-200'
                                : 'text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            {pf.label} <span className="text-[11px] font-semibold opacity-75">({pf.frequencyLabel})</span>
                          </p>
                          <p
                            className={`text-xs font-bold ${
                              alreadyPaid
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            ৳{Number(pf.amount || 0).toLocaleString()}
                          </p>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase inline-flex items-center gap-1 ${
                            alreadyPaid
                              ? 'bg-emerald-600 text-white'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300'
                          }`}
                        >
                          {alreadyPaid && <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                          {alreadyPaid ? 'Paid' : 'Unpaid'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Payment History Details */}
            <section className="bg-white dark:bg-slate-900 rounded-3xl border border-emerald-200 dark:border-emerald-900/60 p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                  <h2 className="text-sm sm:text-base font-extrabold text-emerald-900 dark:text-emerald-300 font-bengali">
                    পেমেন্ট হিস্ট্রি ও রসিদ তালিকা (Payment History)
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {paymentHistoryList.length} Record{paymentHistoryList.length === 1 ? '' : 's'}
                </span>
              </div>

              {paymentHistoryList.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center bg-emerald-50/40 dark:bg-slate-800/50 rounded-2xl">
                  এই শিক্ষার্থীর কোনো পরিশোধিত পেমেন্ট হিস্ট্রি এখনো রেকর্ড হয়নি।
                </p>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-emerald-100 dark:border-slate-800">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 uppercase text-[11px]">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-bold">Receipt No</th>
                        <th scope="col" className="px-4 py-3 font-bold">Date</th>
                        <th scope="col" className="px-4 py-3 font-bold">Months / Fee Details</th>
                        <th scope="col" className="px-4 py-3 font-bold">Method</th>
                        <th scope="col" className="px-4 py-3 font-bold text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-100 dark:divide-slate-800">
                      {paymentHistoryList.map((rec: any, idx: number) => {
                        const detailParts: string[] = [];
                        if (Array.isArray(rec.paidMonths) && rec.paidMonths.length > 0) {
                          detailParts.push(`Months: ${rec.paidMonths.join(', ')}`);
                        }
                        if (Array.isArray(rec.paidExams) && rec.paidExams.length > 0) {
                          detailParts.push(`Exams: ${rec.paidExams.join(', ')}`);
                        }
                        if (detailParts.length === 0 && Array.isArray(rec.items) && rec.items.length > 0) {
                          detailParts.push(rec.items.map((it: any) => it.name).filter(Boolean).join(', '));
                        }
                        if (rec.anyNote) detailParts.push(rec.anyNote);

                        return (
                          <tr key={rec.receiptNo || idx} className="hover:bg-emerald-50/40 dark:hover:bg-slate-800/50">
                            <td className="px-4 py-3 font-mono font-bold text-emerald-800 dark:text-emerald-300 whitespace-nowrap">
                              {rec.receiptNo || `REC-${idx + 1}`}
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {rec.date || rec.paymentDateIso || '-'}
                            </td>
                            <td className="px-4 py-3 text-slate-700 dark:text-slate-200">
                              {detailParts.join(' • ') || 'Tuition / School Fee'}
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {rec.method || 'Cash'}
                            </td>
                            <td className="px-4 py-3 text-right font-extrabold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                              ৳{Number(rec.amount || 0).toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
