'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, Printer, Search, Calendar, Clock, MapPin,
  BookOpen, UserCheck, AlertCircle, GraduationCap
} from 'lucide-react';
import { api, INITIAL_CLASSES, INITIAL_EXAMS } from '@/lib/api';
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

const BN_WEEKDAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];

export default function ExamRoutinePage() {
  const { schoolName, bengaliName, schoolLogoUrl } = useInstitutionBranding();
  const [classes, setClasses] = useState<any[]>(INITIAL_CLASSES);
  const [exams, setExams] = useState<any[]>(INITIAL_EXAMS);

  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedExamName, setSelectedExamName] = useState<string>('');
  const [selectedSection, setSelectedSection] = useState<string>('all');

  const [appliedFilter, setAppliedFilter] = useState<{
    className: string;
    examName: string;
  } | null>(null);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const savedClasses = localStorage.getItem('bornomala_classes');
        if (savedClasses) setClasses(JSON.parse(savedClasses));

        const savedExams = localStorage.getItem('bornomala_exams');
        if (savedExams) {
          setExams(JSON.parse(savedExams));
        }
      } catch (e) {
        console.error(e);
      }
    }

    Promise.all([api.getClassesSecure(), api.getExamsSecure()]).then(([clsRes, exmRes]) => {
      if (clsRes.ok && Array.isArray(clsRes.data) && clsRes.data.length > 0) {
        setClasses(clsRes.data);
        localStorage.setItem('bornomala_classes', JSON.stringify(clsRes.data));
      }
      if (exmRes.ok && Array.isArray(exmRes.data)) {
        setExams(exmRes.data);
        localStorage.setItem('bornomala_exams', JSON.stringify(exmRes.data));
      }
    });
  }, []);

  // Available exam terms for the selected class (or across all classes if no class picked yet)
  const availableExamNames = useMemo(() => {
    const relevant = selectedClass
      ? exams.filter(e => e.className === selectedClass)
      : exams;
    const names = Array.from(new Set(relevant.map(e => e.examName).filter(Boolean)));
    // Always offer all 4 standard exam terms if none exist yet for a class
    if (names.length === 0) {
      return ['1st Class Test', 'Half-Yearly Examination', '2nd Class Test', 'Annual Examination'];
    }
    return names;
  }, [exams, selectedClass]);

  const handleClassChange = (clsName: string) => {
    setSelectedClass(clsName);
    setSelectedSection('all');
    setValidationMsg(null);
    if (selectedExamName && clsName) {
      const stillValid = exams.some(e => e.className === clsName && e.examName === selectedExamName);
      if (!stillValid) setSelectedExamName('');
    }
  };

  const handleViewRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass) {
      setValidationMsg('অনুগ্রহ করে প্রথমে একটি ক্লাস নির্বাচন করুন।');
      return;
    }
    if (!selectedExamName) {
      setValidationMsg('অনুগ্রহ করে পরীক্ষার নাম নির্বাচন করুন।');
      return;
    }
    setValidationMsg(null);
    setAppliedFilter({
      className: selectedClass,
      examName: selectedExamName,
    });
  };

  const activeClassObj = useMemo(() => {
    if (!appliedFilter) return null;
    return classes.find(c => c.name === appliedFilter.className) || null;
  }, [classes, appliedFilter]);

  const availableSections: string[] = useMemo(() => {
    return activeClassObj?.sections?.length ? activeClassObj.sections : ['A', 'B'];
  }, [activeClassObj]);

  const routineRows = useMemo(() => {
    if (!appliedFilter) return [];
    return exams
      .filter(ex => {
        const matchCls = ex.className === appliedFilter.className;
        const matchExam =
          appliedFilter.examName === '__ALL__' || ex.examName === appliedFilter.examName;
        const matchSec =
          selectedSection === 'all' || ex.section === 'All' || ex.section === selectedSection;
        return matchCls && matchExam && matchSec;
      })
      .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  }, [exams, appliedFilter, selectedSection]);

  const formatDayOfWeek = (dateStr: string) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr + 'T00:00:00');
    if (isNaN(d.getTime())) return '-';
    const enDay = d.toLocaleDateString('en-US', { weekday: 'short' });
    const bnDay = BN_WEEKDAYS[d.getDay()] || '';
    return `${bnDay} (${enDay})`;
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="relative min-h-dvh bg-gradient-to-b from-emerald-50/60 via-slate-50 to-teal-50/40 dark:from-slate-950 dark:via-slate-950 dark:to-emerald-950/20 print:!bg-white print:!text-black text-slate-800 dark:text-slate-100 flex flex-col">
      <FolkSideBorders variant="subpage" />
      {/* Top Gradient Green Bar (Hidden on Print) */}
      <header className="relative z-20 bg-gradient-to-r from-emerald-950 via-emerald-800 to-teal-700 text-white py-3.5 px-4 sm:px-6 shadow-md print:hidden">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3 group min-w-0">
            <img src={schoolLogoUrl} alt={`${schoolName} Logo`} className="w-10 h-10 object-contain bg-white rounded-full p-0.5 shadow shrink-0" />
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold font-bengali leading-tight">
                {bengaliName} &bull; পরীক্ষার রুটিন
              </h1>
              <p className="text-[11px] text-emerald-100">
                {schoolName} &bull; Public Examination Schedule Portal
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

      {/* Main Content */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Filter Bar (Gradient Green Theme) */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-emerald-200/80 dark:border-slate-800 border-b-4 border-b-emerald-600 p-4 sm:p-6 print:hidden">
          <form
            onSubmit={handleViewRoutine}
            className="flex flex-col md:flex-row md:items-end gap-4"
          >
            <div className="w-full md:flex-1 md:min-w-[200px]">
              <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5 font-bengali">
                ক্লাস নির্বাচন করুন:
              </label>
              <select
                value={selectedClass}
                onChange={e => handleClassChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-emerald-500/80 dark:border-emerald-500 bg-white dark:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-emerald-400"
              >
                <option value="">-- ক্লাস নির্বাচন করুন --</option>
                {classes.map(c => {
                  const isDefaultNumeric = !c.name || c.name === `Class ${c.classId}`;
                  return (
                    <option key={c.classId} value={c.name}>
                      {isDefaultNumeric ? (BN_CLASS_LABELS[String(c.classId)] || c.name) : c.name}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="w-full md:flex-1 md:min-w-[200px]">
              <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5 font-bengali">
                পরীক্ষা নির্বাচন করুন:
              </label>
              <select
                value={selectedExamName}
                onChange={e => {
                  setSelectedExamName(e.target.value);
                  setValidationMsg(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-teal-500/80 dark:border-teal-500 bg-white dark:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-teal-400"
              >
                <option value="">-- পরীক্ষা নির্বাচন করুন --</option>
                {availableExamNames.map(name => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
                <option value="__ALL__">সকল পরীক্ষা (All Exams)</option>
              </select>
            </div>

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
            <div className="mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-semibold flex items-center gap-2 font-bengali">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationMsg}</span>
            </div>
          )}
        </section>

        {/* Initial Empty State vs Exam Routine Output */}
        {!appliedFilter ? (
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200/80 dark:border-slate-800 border-t-4 border-t-emerald-500 shadow-sm min-h-[260px] flex flex-col items-center justify-center p-8 text-center">
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 font-medium font-bengali">
              রুটিন দেখতে উপরে থেকে ক্লাস এবং পরীক্ষা নির্বাচন করুন।
            </p>
          </section>
        ) : (
          <section className="bg-white dark:bg-slate-900 rounded-3xl border border-emerald-200 dark:border-slate-800 shadow-md overflow-hidden print:border-0 print:shadow-none print:rounded-none print:!bg-white print:!text-black">
            {/* Toolbar above Printable Sheet (Hidden on Print) */}
            <div className="px-5 sm:px-8 py-4 bg-gradient-to-r from-emerald-50 via-green-50/70 to-teal-50 dark:from-slate-800/90 dark:to-slate-800/70 border-b border-emerald-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 print:hidden">
              {availableSections.length > 1 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 mr-1 font-bengali">সেকশন ফিল্টার:</span>
                  <button
                    type="button"
                    onClick={() => setSelectedSection('all')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                      selectedSection === 'all'
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                    }`}
                  >
                    All Sections
                  </button>
                  {availableSections.map(sec => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setSelectedSection(sec)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                        selectedSection === sec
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
                onClick={handlePrint}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600 hover:from-green-700 hover:via-emerald-700 hover:to-teal-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/20 transition inline-flex items-center gap-2 font-bengali"
              >
                <Printer className="w-4 h-4" />
                <span>রুটিন প্রিন্ট করুন (Print / PDF)</span>
              </button>
            </div>

            {/* Official Printable Routine Sheet */}
            <div className="printable-area p-6 sm:p-8 space-y-6 print:!bg-white print:!text-black">
              {/* Official School & Exam Header */}
              <div className="text-center border-b-2 border-emerald-700 dark:border-slate-700 pb-5 space-y-1.5">
                <div className="flex items-center justify-center gap-3">
                  <img src={schoolLogoUrl} alt={`${schoolName} Logo`} className="w-12 h-12 rounded-full object-contain bg-white p-0.5" />
                  <div className="text-left">
                    <h2 className="text-xl sm:text-2xl font-black text-emerald-900 dark:text-white font-bengali print:text-emerald-900">
                      {bengaliName} ({schoolName})
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Mehedibag, Gonjopara Road, Khagrachari Sadar, Khagrachari - 4400 &bull; EIIN: 0 &bull; Code: 0 &bull; Office of the Controller of Examinations
                    </p>
                  </div>
                </div>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                  <span className="px-4 py-1 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-xs sm:text-sm shadow-sm print:bg-emerald-700 print:text-white [print-color-adjust:exact]">
                    {appliedFilter.examName === '__ALL__' ? 'Complete Examination Routine' : appliedFilter.examName}
                  </span>
                  <span className="px-3.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-bold text-xs sm:text-sm">
                    {appliedFilter.className}
                    {availableSections.length > 1
                      ? selectedSection !== 'all'
                        ? ` • Section ${selectedSection}`
                        : ' • All Sections'
                      : availableSections[0]
                      ? ` • Section ${availableSections[0]}`
                      : ''}
                  </span>
                </div>
              </div>

              {/* Routine Table */}
              {routineRows.length === 0 ? (
                <div className="py-12 text-center space-y-2 border border-dashed border-emerald-300 dark:border-slate-700 rounded-2xl">
                  <GraduationCap className="w-10 h-10 text-emerald-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-600 dark:text-slate-300 font-bengali">
                    {appliedFilter.className}-এর নির্বাচিত পরীক্ষার জন্য এখনও কোনো রুটিন যোগ করা হয়নি।
                  </p>
                  <p className="text-xs text-slate-400">
                    Admin পোর্টালের Exams &amp; Results থেকে রুটিন যোগ করলে এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।
                  </p>
                </div>
              ) : (
                <div tabIndex={0} role="region" aria-label="Examination Routine Schedule" className="responsive-table-wrap border border-emerald-200 dark:border-slate-700 rounded-2xl">
                  <table className="responsive-stack-table w-full text-left text-xs sm:text-sm border-collapse min-w-[700px]">
                    <thead>
                      <tr className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 text-white [print-color-adjust:exact]">
                        <th className="px-4 py-3 font-bold text-center w-12">#</th>
                        <th className="px-4 py-3 font-bold">Date &amp; Day</th>
                        <th className="px-4 py-3 font-bold">Time Slot</th>
                        <th className="px-4 py-3 font-bold">Subject</th>
                        <th className="px-4 py-3 font-bold text-center">Section</th>
                        <th className="px-4 py-3 font-bold">Exam Hall / Room</th>
                        <th className="px-4 py-3 font-bold text-center">Marks (Full/Pass)</th>
                        <th className="px-4 py-3 font-bold">Syllabus &amp; Invigilator</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-100 dark:divide-slate-700">
                      {routineRows.map((ex, idx) => (
                        <tr
                          key={ex.id || idx}
                          className="hover:bg-emerald-50/40 dark:hover:bg-slate-800/40"
                        >
                          <td data-label="#" className="px-4 py-3 text-center font-bold text-slate-500">
                            {idx + 1}
                          </td>
                          <td data-label="Date & Day" className="px-4 py-3 whitespace-nowrap">
                            <div className="font-mono font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0 print:hidden" />
                              <span>{ex.date}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 font-bengali">
                              {formatDayOfWeek(ex.date)}
                            </div>
                          </td>
                          <td data-label="Time Slot" className="px-4 py-3 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                              <Clock className="w-3.5 h-3.5 text-teal-600 shrink-0 print:hidden" />
                              <span>{ex.time}</span>
                            </div>
                          </td>
                          <td data-label="Subject" className="px-4 py-3">
                            <div className="font-extrabold text-emerald-800 dark:text-emerald-300">
                              {ex.subject}
                            </div>
                            <div className="text-[10px] text-slate-400">{ex.examName}</div>
                          </td>
                          <td data-label="Section" className="px-4 py-3 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800">
                              {ex.section === 'All' ? 'All Sections' : `Sec ${ex.section}`}
                            </span>
                          </td>
                          <td data-label="Room" className="px-4 py-3">
                            <div className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 font-medium">
                              <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0 print:hidden" />
                              <span>{ex.room}</span>
                            </div>
                          </td>
                          <td data-label="Marks" className="px-4 py-3 text-center font-mono font-bold">
                            {ex.totalMarks} / <span className="text-emerald-600">{ex.passMarks}</span>
                          </td>
                          <td data-label="Syllabus" className="px-4 py-3 text-xs stack-cell">
                            <div className="text-slate-700 dark:text-slate-200 flex items-start gap-1">
                              <BookOpen className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5 print:hidden" />
                              <span>{ex.syllabus || 'As per term syllabus'}</span>
                            </div>
                            {ex.invigilator && (
                              <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                                <UserCheck className="w-3 h-3 text-teal-600 shrink-0 print:hidden" />
                                <span>Invigilator: {ex.invigilator}</span>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Footer Instructions & Signatures */}
              <div className="pt-4 border-t border-emerald-100 dark:border-slate-800 text-xs text-slate-500 space-y-4">
                <p className="font-bengali text-[11px] bg-emerald-50/70 dark:bg-slate-800/50 p-3 rounded-xl border border-emerald-200/70 dark:border-slate-700 text-emerald-950 dark:text-slate-300">
                  <strong>নির্দেশাবলী:</strong> পরীক্ষার্থীদের পরীক্ষা শুরু হওয়ার অন্তত ২০ মিনিট পূর্বে নির্ধারিত পরীক্ষা কক্ষে আসন গ্রহণ করতে হবে এবং স্কুল ইউনিফর্ম ও অ্যাডমিট কার্ড সঙ্গে আনা বাধ্যতামূলক।
                </p>
                <div className="pt-8 flex flex-col sm:flex-row print:flex-row justify-between items-center sm:items-end gap-6 sm:gap-4 text-center text-xs px-2 sm:px-4">
                  <div className="w-full sm:w-48 print:w-48 border-t border-dashed border-slate-400 pt-1.5 font-semibold text-slate-600 dark:text-slate-300">
                    Exam Controller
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
