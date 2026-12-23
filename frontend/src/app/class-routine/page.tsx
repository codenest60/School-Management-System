'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, Printer, Search, Clock, MapPin, User,
  UserCheck, AlertCircle, CalendarDays, Coffee, Sparkles
} from 'lucide-react';
import {
  api, INITIAL_CLASSES, INITIAL_ROUTINE,
  buildDefaultRoutineForClass, getClassDisplayName, RoutinePeriod, RoutineSlot
} from '@/lib/api';
import { useInstitutionBranding } from '@/lib/useInstitutionBranding';
import FolkSideBorders from '@/components/shared/FolkSideBorders';

const BN_CLASS_LABELS: Record<string, string> = {
  '1': '১ম শ্রেণি (Class 1)',
  '2': '২য় শ্রেণি (Class 2)',
  '3': '৩য় শ্রেণি (Class 3)',
  '4': '৪র্থ শ্রেণি (Class 4)',
  '5': '৫ম শ্রেণি (Class 5)',
  '6': '৬ষ্ঠ শ্রেণি (Class 6)',
  '7': '৭ম শ্রেণি (Class 7)',
  '8': '৮ম শ্রেণি (Class 8)',
  '9': '৯ম শ্রেণি (Class 9)',
  '10': '১০ম শ্রেণি (Class 10)',
};

const DAYS: {
  key: keyof Omit<RoutinePeriod, 'period' | 'time'>;
  bn: string;
  en: string;
}[] = [
  { key: 'sat', bn: 'শনিবার', en: 'Saturday' },
  { key: 'sun', bn: 'রবিবার', en: 'Sunday' },
  { key: 'mon', bn: 'সোমবার', en: 'Monday' },
  { key: 'tue', bn: 'মঙ্গলবার', en: 'Tuesday' },
  { key: 'wed', bn: 'বুধবার', en: 'Wednesday' },
  { key: 'thu', bn: 'বৃহস্পতিবার', en: 'Thursday' }
];

const QUICK_SAMPLES = [
  { classId: '10', section: 'A', label: 'Class 10 • Sec A' },
  { classId: '10', section: 'B', label: 'Class 10 • Sec B' },
  { classId: '9', section: 'A', label: 'Class 9 • Sec A' },
  { classId: '6', section: 'A', label: 'Class 6 • Sec A' },
  { classId: '4', section: 'B', label: 'Class 4 • Sec B' },
];

const TABLE_CSS = `
  .class-routine-wrapper {
    overflow: auto;
    max-inline-size: 100%;
    container-type: inline-size;
    container-name: routine-table;
  }
  .class-routine-table {
    border-collapse: separate;
    border-spacing: 0;
  }
  .class-routine-table thead {
    position: sticky;
    inset-block-start: 0;
    z-index: 2;
  }
  .class-routine-table tbody th[scope="row"] {
    position: sticky;
    inset-inline-start: 0;
    z-index: 1;
  }
  @media screen {
    @container routine-table (width < 580px) {
      .class-routine-table,
      .class-routine-table thead,
      .class-routine-table tbody,
      .class-routine-table tr,
      .class-routine-table th,
      .class-routine-table td {
        display: block;
        min-width: 0 !important;
        width: 100% !important;
      }
      .class-routine-table thead {
        display: none;
      }
      .class-routine-table tbody tr {
        margin-block-end: 1rem;
        border: 1px solid #a7f3d0;
        border-radius: 0.75rem;
        overflow: hidden;
      }
      .class-routine-table tbody th[scope="row"] {
        position: sticky;
        inset-block-start: 0;
        z-index: 2;
      }
      .class-routine-table tbody td[data-period]::before {
        content: attr(data-period) ": ";
        font-weight: 700;
        color: #047857;
        display: inline-block;
        margin-bottom: 0.2rem;
      }
    }
  }
  @media print {
    .class-routine-wrapper {
      overflow: visible !important;
      container-type: normal !important;
    }
    .class-routine-table thead,
    .class-routine-table tbody th[scope="row"] {
      position: static !important;
    }
    .class-routine-table tr {
      break-inside: avoid;
      page-break-inside: avoid;
    }
  }
`;

export default function ClassRoutinePage() {
  const { schoolName, bengaliName, schoolLogoUrl } = useInstitutionBranding();
  const [classes, setClasses] = useState<any[]>(INITIAL_CLASSES);
  const [routines, setRoutines] = useState<Record<string, RoutinePeriod[]>>(INITIAL_ROUTINE);

  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedSection, setSelectedSection] = useState<string>('');
  const [appliedFilter, setAppliedFilter] = useState<{
    classId: string;
    section: string;
  } | null>(null);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  useEffect(() => {
    let localSavedRoutines: Record<string, RoutinePeriod[]> = {};
    if (typeof window !== 'undefined') {
      try {
        const savedClasses = localStorage.getItem('bornomala_classes');
        if (savedClasses) setClasses(JSON.parse(savedClasses));

        const savedRoutines = localStorage.getItem('bornomala_routines');
        if (savedRoutines) {
          localSavedRoutines = JSON.parse(savedRoutines);
          setRoutines({ ...INITIAL_ROUTINE, ...localSavedRoutines });
        }
      } catch (e) {
        console.error(e);
      }
    }

    Promise.all([api.getClassesSecure(), api.getRoutinesSecure()]).then(([clsRes, rtnRes]) => {
      if (clsRes.ok && Array.isArray(clsRes.data) && clsRes.data.length > 0) {
        setClasses(clsRes.data);
        localStorage.setItem('bornomala_classes', JSON.stringify(clsRes.data));
      }
      if (rtnRes.ok && rtnRes.data && typeof rtnRes.data === 'object') {
        const merged = { ...INITIAL_ROUTINE, ...rtnRes.data };
        setRoutines(merged);
        localStorage.setItem('bornomala_routines', JSON.stringify(merged));
      }
    });
  }, []);

  const selectedClassObj = useMemo(
    () => classes.find(c => String(c.classId) === String(selectedClassId)) || null,
    [classes, selectedClassId]
  );

  const availableSections: string[] = useMemo(() => {
    return selectedClassObj?.sections?.length ? selectedClassObj.sections : ['A', 'B'];
  }, [selectedClassObj]);

  const handleClassChange = (clsId: string) => {
    setSelectedClassId(clsId);
    setValidationMsg(null);
    if (!clsId) {
      setSelectedSection('');
      return;
    }
    const cls = classes.find(c => String(c.classId) === String(clsId));
    const secs: string[] = cls?.sections?.length ? cls.sections : ['A', 'B'];
    if (secs.length <= 1 || !secs.includes(selectedSection)) {
      setSelectedSection(secs[0]);
    }
  };

  const handleViewRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId) {
      setValidationMsg('অনুগ্রহ করে প্রথমে একটি ক্লাস নির্বাচন করুন।');
      return;
    }
    const targetSection =
      availableSections.length <= 1 ? availableSections[0] : selectedSection;
    if (!targetSection) {
      setValidationMsg('অনুগ্রহ করে সেকশন নির্বাচন করুন।');
      return;
    }
    setValidationMsg(null);
    setSelectedSection(targetSection);
    setAppliedFilter({ classId: selectedClassId, section: targetSection });
  };

  const handleQuickSelect = (clsId: string, sec: string) => {
    setSelectedClassId(clsId);
    setSelectedSection(sec);
    setValidationMsg(null);
    setAppliedFilter({ classId: clsId, section: sec });
  };

  const activeClassObj = useMemo(() => {
    if (!appliedFilter) return null;
    return classes.find(c => String(c.classId) === String(appliedFilter.classId)) || null;
  }, [classes, appliedFilter]);

  const activeSectionsForSheet: string[] = useMemo(() => {
    return activeClassObj?.sections?.length ? activeClassObj.sections : ['A', 'B'];
  }, [activeClassObj]);

  const activePeriods: RoutinePeriod[] = useMemo(() => {
    if (!appliedFilter) return [];
    const key = `${appliedFilter.classId}-${appliedFilter.section}`;
    return (
      routines[key] ||
      INITIAL_ROUTINE[key] ||
      buildDefaultRoutineForClass(appliedFilter.classId, appliedFilter.section)
    );
  }, [appliedFilter, routines]);

  const classTeacherName = useMemo(() => {
    if (!appliedFilter || !activeClassObj) return 'Assigned Class Teacher';
    return (
      activeClassObj.sectionTeachers?.[appliedFilter.section] ||
      activeClassObj.classTeacher ||
      'Assigned Class Teacher'
    );
  }, [activeClassObj, appliedFilter]);

  const getSlotDisplay = (slot: any): RoutineSlot => {
    if (!slot) return { subject: 'Free / Study', teacher: '' };
    if (typeof slot === 'string') return { subject: slot, teacher: '' };
    return { subject: slot.subject || 'Free / Study', teacher: slot.teacher || '' };
  };

  return (
    <div className="relative min-h-dvh bg-gradient-to-b from-emerald-50/60 via-slate-50 to-teal-50/40 dark:from-slate-950 dark:via-slate-950 dark:to-emerald-950/20 print:!bg-white print:!text-black text-slate-800 dark:text-slate-100 flex flex-col">
      <FolkSideBorders variant="subpage" />
      <style>{TABLE_CSS}</style>

      {/* Top Gradient Green Header (Hidden on Print) */}
      <header className="relative z-20 bg-gradient-to-r from-emerald-950 via-emerald-800 to-teal-700 text-white py-3.5 px-4 sm:px-6 shadow-md print:hidden">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3 min-w-0">
            <img src={schoolLogoUrl} alt={`${schoolName} Logo`} className="w-10 h-10 object-contain bg-white rounded-full p-0.5 shadow shrink-0" />
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold font-bengali leading-tight">
                {bengaliName} &bull; ক্লাস রুটিন
              </h1>
              <p className="text-[11px] text-emerald-100">
                {schoolName} &bull; Daily Class Timetable &amp; Print Portal
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold transition font-bengali"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>হোম পেজে ফিরে যান</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Filter Card with Green-Teal Gradient Theme (Hidden on Print) */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-emerald-200/80 dark:border-slate-800 border-b-4 border-b-emerald-600 p-4 sm:p-6 space-y-4 print:hidden">
          <form onSubmit={handleViewRoutine} className="flex flex-col md:flex-row md:items-end gap-4">
            <div className="w-full md:flex-1 md:min-w-[200px]">
              <label
                htmlFor="routine-class-select"
                className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5 font-bengali"
              >
                ক্লাস নির্বাচন করুন: <span className="text-rose-600">*</span>
              </label>
              <select
                id="routine-class-select"
                value={selectedClassId}
                onChange={e => handleClassChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-emerald-500/80 dark:border-emerald-500 bg-white dark:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-emerald-400"
              >
                <option value="">-- ক্লাস নির্বাচন করুন --</option>
                {classes.map(c => {
                  const isDefaultNumeric = !c.name || c.name === `Class ${c.classId}`;
                  return (
                    <option key={c.classId} value={String(c.classId)}>
                      {isDefaultNumeric ? (BN_CLASS_LABELS[String(c.classId)] || c.name) : c.name}
                    </option>
                  );
                })}
              </select>
            </div>

            {availableSections.length > 1 && (
              <div className="w-full md:flex-1 md:min-w-[200px]">
                <label
                  htmlFor="routine-section-select"
                  className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5 font-bengali"
                >
                  সেকশন নির্বাচন করুন: <span className="text-rose-600">*</span>
                </label>
                <select
                  id="routine-section-select"
                  value={selectedSection}
                  onChange={e => {
                    setSelectedSection(e.target.value);
                    setValidationMsg(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-teal-500/80 dark:border-teal-500 bg-white dark:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-teal-400"
                >
                  <option value="">-- সেকশন নির্বাচন করুন --</option>
                  {availableSections.map(sec => (
                    <option key={sec} value={sec}>
                      Section {sec}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="shrink-0">
              <button
                type="submit"
                className="w-full md:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 hover:from-emerald-700 hover:via-green-700 hover:to-teal-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition inline-flex items-center justify-center gap-2 font-bengali"
              >
                <Search className="w-4 h-4" />
                <span>রুটিন দেখুন</span>
              </button>
            </div>
          </form>

          {validationMsg && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-semibold flex items-center gap-2 font-bengali">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationMsg}</span>
            </div>
          )}

          {/* Quick Sample Select Chips */}
          <div className="pt-3 border-t border-emerald-100 dark:border-slate-800 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <span className="font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Quick View:
            </span>
            {QUICK_SAMPLES.map(chip => (
              <button
                key={`${chip.classId}-${chip.section}`}
                type="button"
                onClick={() => handleQuickSelect(chip.classId, chip.section)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                  appliedFilter?.classId === chip.classId && appliedFilter?.section === chip.section
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                    : 'bg-emerald-50/80 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200/70 dark:border-slate-700'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </section>

        {/* Empty State vs Routine Sheet */}
        {!appliedFilter ? (
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200/80 dark:border-slate-800 border-t-4 border-t-emerald-500 shadow-sm min-h-[290px] flex flex-col items-center justify-center p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 mb-4">
              <CalendarDays className="w-7 h-7" />
            </div>
            <p className="text-base sm:text-lg text-slate-700 dark:text-slate-200 font-bold font-bengali">
              ক্লাস রুটিন দেখতে উপরে থেকে ক্লাস এবং সেকশন নির্বাচন করুন।
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Select Class &amp; Section above to inspect the weekly Sat–Thu timetable and print.
            </p>
          </section>
        ) : (
          <section className="bg-white dark:bg-slate-900 rounded-3xl border border-emerald-200 dark:border-slate-800 shadow-md overflow-hidden print:border-0 print:shadow-none print:rounded-none print:!bg-white print:!text-black">
            {/* Interactive Action Toolbar (Hidden on Print) */}
            <div className="px-5 sm:px-8 py-4 bg-gradient-to-r from-emerald-50 via-green-50/70 to-teal-50 dark:from-slate-800/90 dark:to-slate-800/70 border-b border-emerald-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 print:hidden">
              {activeSectionsForSheet.length > 1 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 mr-1 font-bengali">
                    সেকশন পরিবর্তন:
                  </span>
                  {activeSectionsForSheet.map(sec => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => handleQuickSelect(appliedFilter.classId, sec)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                        appliedFilter.section === sec
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                          : 'bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                      }`}
                    >
                      Section {sec}
                    </button>
                  ))}
                </div>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600 hover:from-green-700 hover:via-emerald-700 hover:to-teal-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/20 transition inline-flex items-center gap-2 font-bengali"
              >
                <Printer className="w-4 h-4" />
                <span>রুটিন প্রিন্ট করুন (Print / PDF)</span>
              </button>
            </div>

            {/* Official Printable Weekly Routine Document */}
            <div className="printable-area p-5 sm:p-8 space-y-6 print:!bg-white print:!text-black">
              {/* Official School Header */}
              <div className="text-center border-b-2 border-emerald-700 dark:border-slate-700 pb-5 space-y-2">
                <div className="flex items-center justify-center gap-3">
                  <img src={schoolLogoUrl} alt={`${schoolName} Logo`} className="w-12 h-12 rounded-full object-contain bg-white p-0.5" />
                  <div className="text-left">
                    <h2 className="text-xl sm:text-2xl font-black text-emerald-900 dark:text-white font-bengali print:text-emerald-900">
                      {bengaliName} ({schoolName})
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Mehedibag, Gonjopara Road, Khagrachari Sadar, Khagrachari - 4400 &bull; EIIN: 0 &bull; Code: 0 &bull; Academic Timetable 2026
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                  <span className="px-4 py-1 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-xs sm:text-sm shadow-sm print:bg-emerald-700 print:text-white [print-color-adjust:exact]">
                    দৈনিক ক্লাস রুটিন &bull; {getClassDisplayName(classes, appliedFilter.classId)} (Section {appliedFilter.section})
                  </span>
                  <span className="px-3.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-bold text-xs inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    {activeClassObj?.room || `Room ${appliedFilter.classId}0${appliedFilter.section === 'A' ? '1' : '2'}`}
                  </span>
                  <span className="px-3.5 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 font-bold text-xs inline-flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5" />
                    Class Teacher: {classTeacherName}
                  </span>
                </div>
              </div>

              {/* Weekly Timetable Matrix (Accessible Scrollable Region + Print-Safe Table) */}
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="class-routine-caption"
                className="class-routine-wrapper rounded-2xl border border-emerald-200 dark:border-slate-700"
              >
                <table className="class-routine-table w-full text-left text-xs border-collapse min-w-[820px] print:min-w-full">
                  <caption id="class-routine-caption" className="sr-only">
                    Weekly Class Routine for {getClassDisplayName(classes, appliedFilter.classId)} Section {appliedFilter.section}
                  </caption>
                  <thead>
                    <tr className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 text-white [print-color-adjust:exact]">
                      <th scope="col" className="px-4 py-3 font-extrabold w-36 border-b border-emerald-600/40 whitespace-nowrap">
                        <span className="block font-bengali text-xs sm:text-sm">বার / দিন</span>
                        <span className="block text-[10px] font-medium text-emerald-100">Day</span>
                      </th>
                      {activePeriods.map((p, idx) => (
                        <React.Fragment key={p.period}>
                          {idx === 3 && (
                            <th
                              scope="col"
                              className="px-2.5 py-3 font-extrabold text-center border-b border-emerald-600/40 bg-emerald-900/40 min-w-[95px]"
                            >
                              <span className="block text-xs font-mono whitespace-nowrap">10:15 - 10:30</span>
                              <span className="block font-bengali text-[10px] font-medium text-emerald-100 mt-0.5">
                                টিফিন বিরতি
                              </span>
                            </th>
                          )}
                          <th scope="col" className="px-3 py-3 font-extrabold border-b border-emerald-600/40 min-w-[130px]">
                            <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-mono whitespace-nowrap">
                              <Clock className="w-3.5 h-3.5 shrink-0 print:hidden" />
                              {p.time}
                            </span>
                            <span className="block text-[10px] font-medium text-emerald-100 mt-0.5">
                              Period {p.period}
                            </span>
                          </th>
                        </React.Fragment>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-100 dark:divide-slate-800">
                    {DAYS.map((d, dayIdx) => (
                      <tr key={d.key} className="hover:bg-emerald-50/40 dark:hover:bg-slate-800/30">
                        <th
                          scope="row"
                          className="px-4 py-3 text-left align-middle bg-emerald-50 dark:bg-slate-900 border-r border-emerald-100 dark:border-slate-800 font-normal whitespace-nowrap"
                        >
                          <span className="font-bengali font-extrabold text-emerald-800 dark:text-emerald-300 block text-xs sm:text-sm">
                            {d.bn}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mt-0.5">
                            {d.en}
                          </span>
                        </th>

                        {activePeriods.map((p, idx) => {
                          const slot = getSlotDisplay(p[d.key]);
                          return (
                            <React.Fragment key={p.period}>
                              {idx === 3 && dayIdx === 0 && (
                                <td
                                  rowSpan={DAYS.length}
                                  className="tiffin-break-cell px-2 py-3 text-center align-middle bg-emerald-50/90 dark:bg-emerald-950/30 border-r border-emerald-200 dark:border-emerald-900 [print-color-adjust:exact]"
                                >
                                  <div className="flex flex-col items-center justify-center gap-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                                    <Coffee className="w-4 h-4 text-teal-600 shrink-0" />
                                    <span className="font-bengali leading-tight">টিফিন বিরতি</span>
                                    <span className="text-[10px] font-medium text-emerald-700/80 dark:text-emerald-400/80 leading-tight">
                                      Tiffin Break
                                    </span>
                                    <span className="text-[10px] font-mono whitespace-nowrap text-slate-500 dark:text-slate-400">
                                      10:15 - 10:30
                                    </span>
                                  </div>
                                </td>
                              )}
                              <td
                                data-period={`Period ${p.period} (${p.time})`}
                                className="px-3 py-2.5 align-top border-r last:border-r-0 border-emerald-100/70 dark:border-slate-800"
                              >
                                <div className="font-bold text-slate-800 dark:text-slate-100 leading-snug text-xs sm:text-[13px]">
                                  {slot.subject}
                                </div>
                                {slot.teacher && (
                                  <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-900 text-[10px] font-semibold [print-color-adjust:exact]">
                                    <User className="w-2.5 h-2.5 shrink-0 print:hidden" />
                                    <span>{slot.teacher}</span>
                                  </div>
                                )}
                              </td>
                            </React.Fragment>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Footer Instructions & Official Signatures */}
              <div className="pt-4 border-t border-emerald-100 dark:border-slate-800 text-xs text-slate-500 space-y-4">
                <p className="font-bengali text-[11px] bg-emerald-50/70 dark:bg-slate-800/50 p-3 rounded-xl border border-emerald-200/70 dark:border-slate-700 text-emerald-950 dark:text-slate-300">
                  <strong>নির্দেশাবলী:</strong> সকল শিক্ষার্থীকে সকাল ৭:৪৫ ঘটিকার মধ্যে পূর্ণ স্কুল ইউনিফর্ম পরিধান করে অ্যাসেম্বলির জন্য উপস্থিত থাকতে হবে। রুটিন অনুযায়ী নির্ধারিত বই ও খাতা সঙ্গে আনতে হবে।
                </p>
                <div className="pt-8 flex flex-col sm:flex-row print:flex-row justify-between items-center sm:items-end gap-6 sm:gap-4 text-center text-xs px-2 sm:px-4">
                  <div className="w-full sm:w-48 print:w-48 border-t border-dashed border-slate-400 pt-1.5 font-semibold text-slate-600 dark:text-slate-300">
                    Class Teacher ({classTeacherName})
                  </div>
                  <div className="w-full sm:w-48 print:w-48 border-t border-dashed border-slate-400 pt-1.5 font-bold text-emerald-900 dark:text-emerald-300">
                    Principal &bull; Bornomala Ideal School
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
