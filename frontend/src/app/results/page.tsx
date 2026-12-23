'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Search, Printer, ArrowLeft, Award, AlertCircle, CheckCircle2,
  XCircle, FileText, GraduationCap
} from 'lucide-react';
import { api, getClassDisplayName, INITIAL_CLASSES } from '@/lib/api';
import { useInstitutionBranding } from '@/lib/useInstitutionBranding';
import {
  evaluateSubjectGrade,
  matchesExamName,
  SCHOOL_EXAMS,
} from '@/lib/examGrading';
import FolkSideBorders from '@/components/shared/FolkSideBorders';

function normalizeRoll(val: string | number | undefined): string {
  const s = String(val || '').trim().replace(/^0+/, '');
  return s || '0';
}

const DEFAULT_EXAM_OPTIONS = SCHOOL_EXAMS.map(e => e.examType);

export default function PublicResultsPage() {
  const { schoolName, bengaliName, schoolLogoUrl } = useInstitutionBranding();
  const [classes, setClasses] = useState<any[]>(INITIAL_CLASSES);
  const [students, setStudents] = useState<any[]>([]);
  const [teacherMarksStore, setTeacherMarksStore] = useState<Record<string, any>>({});
  const [examsList, setExamsList] = useState<any[]>([]);

  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedExam, setSelectedExam] = useState('');
  const [rollNumber, setRollNumber] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchedOnce, setSearchedOnce] = useState(false);
  const [foundTranscript, setFoundTranscript] = useState<{
    studentName: string;
    studentId: string;
    class: string;
    section: string;
    roll: string;
    examType: string;
    subjects: {
      subject: string;
      marks: number;
      total: number;
      passMark: number;
      passed: boolean;
      percentage: number;
      grade: string;
      point: number;
    }[];
    totalObtained: number;
    totalMarks: number;
    percentage: number;
    gpa: number;
    overallGrade: string;
    passed: boolean;
    nextRoll?: string | null;
    nextRollExam?: string | null;
    showNextRoll?: boolean;
  } | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const savedClasses = localStorage.getItem('bornomala_classes');
        if (savedClasses) setClasses(JSON.parse(savedClasses));

        const savedStudents = localStorage.getItem('bornomala_students');
        if (savedStudents) setStudents(JSON.parse(savedStudents));

        const savedMarks = localStorage.getItem('bornomala_teacher_marks');
        if (savedMarks) setTeacherMarksStore(JSON.parse(savedMarks));

        const savedExams = localStorage.getItem('bornomala_exams');
        if (savedExams) setExamsList(JSON.parse(savedExams));
      } catch (e) {
        console.error(e);
      }
    }

    api.getClassesSecure().then(res => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setClasses(res.data);
        localStorage.setItem('bornomala_classes', JSON.stringify(res.data));
      }
    });
    api.getExamsSecure().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setExamsList(res.data);
        localStorage.setItem('bornomala_exams', JSON.stringify(res.data));
      }
    });
  }, []);

  const availableSections = useMemo(() => {
    if (!selectedClass) return ['A', 'B'];
    const cls = classes.find(c => String(c.classId) === String(selectedClass));
    return cls?.sections?.length ? cls.sections : ['A', 'B'];
  }, [classes, selectedClass]);

  const examOptions = useMemo(() => {
    const adminNames = examsList.map(e => e.examName).filter(Boolean);
    const merged = [...DEFAULT_EXAM_OPTIONS];
    for (const name of adminNames) {
      if (!merged.some(existing => matchesExamName(existing, name))) {
        merged.push(name);
      }
    }
    return merged;
  }, [examsList]);

  const executeLookup = async (cls: string, sec: string, exam: string, roll: string) => {
    setFormError(null);
    if (!cls || !sec || !exam || !roll.trim()) {
      setFormError('Please select Class, Section, Exam, and enter Roll Number.');
      return;
    }

    setIsSearching(true);
    setSearchedOnce(true);

    const targetRoll = normalizeRoll(roll);

    // 1. Find student in local/seed roster
    const matchedStudent = students.find(
      s =>
        String(s.class) === String(cls) &&
        String(s.section).toUpperCase() === String(sec).toUpperCase() &&
        normalizeRoll(s.roll) === targetRoll
    );

    const subjectMap = new Map<
      string,
      { subject: string; marks: number; total: number }
    >();

    // 2. Gather from student's own marks array matching exam type
    if (matchedStudent && Array.isArray(matchedStudent.marks)) {
      for (const m of matchedStudent.marks) {
        if (matchesExamName(m.examType || 'Half-Yearly', exam)) {
          subjectMap.set(m.subject, {
            subject: m.subject,
            marks: Number(m.marks) || 0,
            total: Number(m.total) || 100
          });
        }
      }
    }

    // 3. Merge Teacher Portal savedMarksStore entries (Key: `${class}-${section}__${subject}__${examType}`)
    if (matchedStudent) {
      const prefix = `${cls}-${sec}__`;
      for (const [key, entry] of Object.entries(teacherMarksStore || {})) {
        if (!key.startsWith(prefix)) continue;
        const parts = key.split('__');
        if (parts.length < 3) continue;
        const subj = parts[1];
        const keyExam = parts[2];
        if (matchesExamName(keyExam, exam) && entry?.scores && entry.scores[matchedStudent.id] !== undefined) {
          subjectMap.set(subj, {
            subject: subj,
            marks: Number(entry.scores[matchedStudent.id]) || 0,
            total: Number(entry.maxMarks) || 100
          });
        }
      }
    }

    // 4. Check Backend Public Result Lookup as additional source
    const backendRes = await api.lookupPublicResult({
      class: cls,
      section: sec,
      exam,
      roll: roll.trim()
    });
    if (backendRes && Array.isArray(backendRes.subjects)) {
      for (const sub of backendRes.subjects) {
        const subName = sub.subject || sub.name;
        if (subName && !subjectMap.has(subName)) {
          subjectMap.set(subName, {
            subject: subName,
            marks: Number(sub.marks) || 0,
            total: Number(sub.total) || 100
          });
        }
      }
    }

    setIsSearching(false);

    if (subjectMap.size === 0) {
      setFoundTranscript(null);
      return;
    }

    const subjects = Array.from(subjectMap.values()).map(item => {
      const gInfo = evaluateSubjectGrade({
        marks: item.marks,
        total: item.total,
        examType: exam,
      });
      return {
        subject: item.subject,
        marks: item.marks,
        total: item.total,
        passMark: gInfo.passMark,
        passed: gInfo.passed,
        percentage: gInfo.percentage,
        grade: gInfo.grade,
        point: gInfo.point
      };
    });

    const totalMarks = subjects.reduce((acc, s) => acc + s.total, 0);
    const totalObtained = subjects.reduce((acc, s) => acc + s.marks, 0);
    const overallPct = totalMarks > 0 ? parseFloat(((totalObtained / totalMarks) * 100).toFixed(1)) : 0;
    const anyFailed = subjects.some(s => !s.passed || s.grade === 'F');
    const avgGpa = anyFailed
      ? 0.0
      : parseFloat((subjects.reduce((acc, s) => acc + s.point, 0) / subjects.length).toFixed(2));
    const overallGrade = anyFailed
      ? 'F'
      : evaluateSubjectGrade({ marks: overallPct, total: 100, examType: exam }).grade;

    const showNextRoll = Boolean(
      backendRes?.student?.showNextRoll || matchedStudent?.showNextRoll
    );
    const resolvedNextRoll = showNextRoll
      ? (backendRes?.student?.nextRoll || matchedStudent?.nextRoll || null)
      : null;

    setFoundTranscript({
      studentName: matchedStudent?.name || backendRes?.student?.name || backendRes?.studentName || `Student Roll ${roll}`,
      studentId: matchedStudent?.id || backendRes?.student?.id || backendRes?.studentId || `BIS-${cls}-${sec}-${roll}`,
      class: cls,
      section: sec,
      roll: matchedStudent?.roll || roll.trim().padStart(2, '0'),
      examType: exam,
      subjects,
      totalObtained,
      totalMarks,
      percentage: overallPct,
      gpa: avgGpa,
      overallGrade,
      passed: !anyFailed,
      nextRoll: resolvedNextRoll,
      nextRollExam: backendRes?.student?.nextRollExam || matchedStudent?.nextRollExam || exam,
      showNextRoll,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveSection =
      availableSections.length <= 1 ? availableSections[0] || '' : selectedSection;
    executeLookup(selectedClass, effectiveSection, selectedExam, rollNumber);
  };


  return (
    <div className="relative min-h-dvh bg-gradient-to-b from-emerald-50/60 via-slate-50 to-teal-50/40 dark:from-slate-950 dark:via-slate-950 dark:to-emerald-950/20 print:!bg-white print:!text-black text-slate-800 dark:text-slate-100 flex flex-col">
      <FolkSideBorders variant="subpage" />
      {/* Top Gradient Green Header (Hidden on Print) */}
      <header className="relative z-20 bg-gradient-to-r from-emerald-950 via-emerald-800 to-teal-700 text-white py-3.5 px-4 sm:px-6 shadow-md print:hidden">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3">
            <img src={schoolLogoUrl} alt={`${schoolName} Logo`} className="w-10 h-10 object-contain bg-white rounded-full p-0.5 shadow" />
            <div>
              <h1 className="text-base sm:text-lg font-extrabold font-bengali leading-tight">
                {bengaliName} &bull; পরীক্ষার ফলাফল
              </h1>
              <p className="text-[11px] text-emerald-100">
                {schoolName} &bull; Online Result &amp; Marksheet Portal
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold transition font-bengali"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>হোম পেজে ফিরে যান</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Search Student Result Box (Gradient Green Theme) */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-emerald-200/80 dark:border-slate-800 border-b-4 border-b-emerald-600 p-6 sm:p-8 space-y-6 print:hidden">
          <h2 className="text-xl sm:text-2xl font-extrabold text-center text-emerald-950 dark:text-slate-100 flex items-center justify-center gap-2.5">
            <Search className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <span>Search Student Result</span>
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Class <span className="text-rose-600">*</span>
                </label>
                <select
                  value={selectedClass}
                  onChange={e => {
                    const cls = e.target.value;
                    setSelectedClass(cls);
                    const secs = classes.find(c => String(c.classId) === cls)?.sections || ['A', 'B'];
                    if (secs.length <= 1) {
                      setSelectedSection(secs[0] || '');
                    } else if (selectedSection && !secs.includes(selectedSection)) {
                      setSelectedSection('');
                    }
                    setFormError(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-emerald-500/80 dark:border-emerald-500 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-100 outline-none focus:ring-2 focus:ring-emerald-400"
                >
                  <option value="">Select Class</option>
                  {classes.map(c => (
                    <option key={c.classId} value={String(c.classId)}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {availableSections.length > 1 && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Section <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={selectedSection}
                    onChange={e => {
                      setSelectedSection(e.target.value);
                      setFormError(null);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-teal-500/80 dark:border-teal-500 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-100 outline-none focus:ring-2 focus:ring-teal-400"
                  >
                    <option value="">Select Section</option>
                    {availableSections.map((sec: string) => (
                      <option key={sec} value={sec}>
                        Section {sec}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Exam <span className="text-rose-600">*</span>
                </label>
                <select
                  value={selectedExam}
                  onChange={e => {
                    setSelectedExam(e.target.value);
                    setFormError(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-emerald-500/80 dark:border-emerald-500 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-100 outline-none focus:ring-2 focus:ring-emerald-400"
                >
                  <option value="">Select Exam</option>
                  {examOptions.map(ex => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Roll Number <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  value={rollNumber}
                  onChange={e => {
                    setRollNumber(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="Enter Roll (e.g. 01)"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-teal-500/80 dark:border-teal-500 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-teal-400"
                />
              </div>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="flex justify-center">
              <button
                type="submit"
                disabled={isSearching}
                className="bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 hover:from-emerald-700 hover:via-green-700 hover:to-teal-700 disabled:opacity-60 text-white font-bold text-sm px-7 py-2.5 rounded-xl shadow-md shadow-emerald-600/20 transition inline-flex items-center gap-2"
              >
                <Search className="w-4 h-4" />
                <span>{isSearching ? 'Searching...' : 'Search Result'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Search Output Section */}
        {searchedOnce && !foundTranscript && (
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200/80 dark:border-slate-800 border-t-4 border-t-emerald-500 p-10 text-center space-y-2 shadow-sm print:hidden">
            <GraduationCap className="w-10 h-10 text-emerald-500 mx-auto" />
            <h3 className="font-bold text-slate-700 dark:text-slate-200 text-base">
              No Published Result Found
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No marksheet record matched {getClassDisplayName(classes, selectedClass)}-{selectedSection}, {selectedExam}, Roll {rollNumber}. Please verify details or check after Teacher publishes marks.
            </p>
          </section>
        )}

        {foundTranscript && (
          <section className="bg-white dark:bg-slate-900 rounded-3xl border border-emerald-200 dark:border-slate-800 shadow-md overflow-hidden print:border-0 print:shadow-none print:rounded-none print:!bg-white print:!text-black">
            {/* Top Action Toolbar (Hidden on Print) */}
            <div className="px-6 py-4 bg-gradient-to-r from-emerald-50 via-green-50/70 to-teal-50 dark:from-slate-800/90 dark:to-slate-800/70 border-b border-emerald-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 print:hidden">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <FileText className="w-4 h-4 text-emerald-600" />
                <span>Marksheet Ready for {foundTranscript.studentName}</span>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600 hover:from-green-700 hover:via-emerald-700 hover:to-teal-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/20 transition inline-flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print Marksheet / Save PDF</span>
              </button>
            </div>

            {/* Official Printable Academic Transcript */}
            <div className="printable-area p-6 sm:p-8 space-y-6 print:!bg-white print:!text-black">
              {/* School Header */}
              <div className="text-center border-b-2 border-emerald-700 dark:border-slate-700 pb-5 space-y-1.5">
                <div className="flex items-center justify-center gap-3">
                  <img src={schoolLogoUrl} alt={`${schoolName} Logo`} className="w-12 h-12 rounded-full object-contain bg-white p-0.5" />
                  <div className="text-left">
                    <h3 className="text-xl sm:text-2xl font-black text-emerald-900 dark:text-white font-bengali print:text-emerald-900">
                      {bengaliName} ({schoolName})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Mehedibag, Gonjopara Road, Khagrachari Sadar, Khagrachari - 4400 &bull; EIIN: 0 &bull; Code: 0
                    </p>
                  </div>
                </div>
                <div className="pt-2">
                  <span className="inline-block px-4 py-1 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-extrabold uppercase tracking-wider shadow-sm print:bg-emerald-700 print:text-white [print-color-adjust:exact]">
                    Official Academic Transcript &bull; {foundTranscript.examType} 2026
                  </span>
                </div>
              </div>

              {/* Student Meta Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-emerald-50/60 dark:bg-slate-800/60 p-4 rounded-2xl border border-emerald-200/80 dark:border-slate-700 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Student Name</span>
                  <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100">{foundTranscript.studentName}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Student ID</span>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{foundTranscript.studentId}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Class &amp; Section</span>
                  <span className="font-bold">{getClassDisplayName(classes, foundTranscript.class)} - Section {foundTranscript.section}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Roll Number</span>
                  <span className="font-mono font-bold">{foundTranscript.roll}</span>
                  {foundTranscript.showNextRoll && foundTranscript.nextRoll && (
                    <span className="mt-1 inline-block px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                      New Class Roll: {foundTranscript.nextRoll} (Active on Upgrade)
                    </span>
                  )}
                </div>
              </div>

              {/* GPA Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
                  <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">Total Marks</div>
                  <div className="text-lg font-black text-slate-900 dark:text-slate-100">
                    {foundTranscript.totalObtained} / {foundTranscript.totalMarks}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-900">
                  <div className="text-[10px] font-bold uppercase text-teal-700 dark:text-teal-400">Percentage</div>
                  <div className="text-lg font-black text-slate-900 dark:text-slate-100">{foundTranscript.percentage}%</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 border border-emerald-300/80 dark:border-emerald-800">
                  <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">GPA (Out of 5.00)</div>
                  <div className="text-lg font-black text-emerald-700 dark:text-emerald-300">
                    {foundTranscript.gpa.toFixed(2)} ({foundTranscript.overallGrade})
                  </div>
                </div>
                <div className={`p-3.5 rounded-2xl border ${
                  foundTranscript.passed
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900'
                    : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900'
                }`}>
                  <div className="text-[10px] font-bold uppercase text-slate-500">Result Status</div>
                  <div className={`text-lg font-black flex items-center justify-center gap-1 ${
                    foundTranscript.passed ? 'text-emerald-600' : 'text-rose-600'
                  }`}>
                    {foundTranscript.passed ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                    <span>{foundTranscript.passed ? 'PASSED' : 'FAILED'}</span>
                  </div>
                </div>
              </div>

              {/* Subject-wise Marks Table */}
              <div tabIndex={0} role="region" aria-label="Academic Transcript Subject Marks" className="responsive-table-wrap border border-emerald-200 dark:border-slate-700 rounded-2xl">
                <table className="responsive-stack-table w-full text-left text-xs sm:text-sm border-collapse min-w-[540px]">
                  <thead>
                    <tr className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 text-white [print-color-adjust:exact]">
                      <th className="px-4 py-3 text-center w-12">Sl</th>
                      <th className="px-4 py-3">Subject Name</th>
                      <th className="px-4 py-3 text-center">Full Marks</th>
                      <th className="px-4 py-3 text-center">Obtained Marks</th>
                      <th className="px-4 py-3 text-center">Percentage</th>
                      <th className="px-4 py-3 text-center">Grade</th>
                      <th className="px-4 py-3 text-center">Grade Point</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-100 dark:divide-slate-700">
                    {foundTranscript.subjects.map((sub, i) => (
                      <tr key={sub.subject} className="hover:bg-emerald-50/40 dark:hover:bg-slate-800/40">
                        <td data-label="Sl" className="px-4 py-3 text-center font-semibold text-slate-500">{i + 1}</td>
                        <td data-label="Subject Name" className="px-4 py-3 font-bold text-slate-800 dark:text-slate-100">{sub.subject}</td>
                        <td data-label="Full Marks" className="px-4 py-3 text-center font-mono text-slate-500">
                          <div>{sub.total}</div>
                          <div className="text-[10px] text-slate-400">Pass: {sub.passMark}</div>
                        </td>
                        <td data-label="Obtained Marks" className="px-4 py-3 text-center font-mono font-bold text-slate-900 dark:text-slate-100">{sub.marks}</td>
                        <td data-label="Percentage" className="px-4 py-3 text-center font-mono">{sub.percentage}%</td>
                        <td data-label="Grade" className="px-4 py-3 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            sub.grade === 'F' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {sub.grade}
                          </span>
                        </td>
                        <td data-label="Grade Point" className="px-4 py-3 text-center font-mono font-bold">{sub.point.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-emerald-50/90 dark:bg-slate-800 font-extrabold border-t-2 border-emerald-300 dark:border-slate-600">
                      <td colSpan={2} className="px-4 py-3 text-right">Grand Total / Summary:</td>
                      <td data-label="Full Marks" className="px-4 py-3 text-center font-mono">{foundTranscript.totalMarks}</td>
                      <td data-label="Total Obtained" className="px-4 py-3 text-center font-mono text-emerald-700 dark:text-emerald-300">{foundTranscript.totalObtained}</td>
                      <td data-label="Percentage" className="px-4 py-3 text-center font-mono">{foundTranscript.percentage}%</td>
                      <td data-label="Overall Grade" className="px-4 py-3 text-center">{foundTranscript.overallGrade}</td>
                      <td data-label="Result GPA" className="px-4 py-3 text-center font-mono text-emerald-700 dark:text-emerald-400">GPA {foundTranscript.gpa.toFixed(2)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Signatures */}
              <div className="pt-8 sm:pt-10 grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-6 text-center text-xs">
                <div className="border-t border-dashed border-slate-400 pt-1.5 text-slate-500 font-semibold">
                  Class Teacher
                </div>
                <div className="border-t border-dashed border-slate-400 pt-1.5 text-slate-500 font-semibold">
                  Controller of Examinations
                </div>
                <div className="border-t border-dashed border-slate-400 pt-1.5 text-emerald-900 dark:text-emerald-300 font-bold">
                  Principal &bull; Bornomala Ideal School
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
