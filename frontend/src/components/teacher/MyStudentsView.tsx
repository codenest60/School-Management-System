'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Award, Eye, Search, ShieldAlert, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { DEFAULT_EXAM_MAX_MARKS, normalizeExamKey } from '@/lib/examGrading';
import TeacherDialog from './TeacherDialog';
import {
  calculateNormalizedOutOf100,
  computeStudentAttendanceStats,
  getClassTeacherSectionsForTeacher,
  getGradeEvaluation,
  sortStudentsByRoll,
  TeacherProfile,
} from './teacherUtils';
import { StoredExcelSubjectSheet } from './MarksEntryView';

interface MyStudentsViewProps {
  teacher: TeacherProfile;
  classes: any[];
  students: any[];
  savedAttendanceSheets: Record<string, Record<string, 'P' | 'A' | 'L' | 'E'>>;
}

interface ConsolidatedSubjectMark {
  subject: string;
  ct1: string;
  halfYearly: string;
  ct2: string;
  annual: string;
  totalOutOf100: number | null;
  grade: string;
  point: string;
  remarks: string;
}

export default function MyStudentsView({
  teacher,
  classes,
  students,
  savedAttendanceSheets,
}: MyStudentsViewProps) {
  const classTeacherSections = useMemo(
    () => getClassTeacherSectionsForTeacher(teacher, classes),
    [teacher, classes]
  );

  const [selectedSectionKey, setSelectedSectionKey] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [infoModalStudent, setInfoModalStudent] = useState<any | null>(null);
  const [marksModalStudent, setMarksModalStudent] = useState<any | null>(null);
  const [studentRemoteResults, setStudentRemoteResults] = useState<any[]>([]);
  const [loadingMarks, setLoadingMarks] = useState(false);

  const classTeacherStudents = useMemo(() => {
    const allowedKeys = new Set(classTeacherSections.map(s => `${s.classId}-${s.section}`));
    const q = searchQuery.trim().toLowerCase();

    const filtered = students.filter(st => {
      const stKey = `${String(st.class)}-${String(st.section || 'A').toUpperCase()}`;
      if (!allowedKeys.has(stKey)) return false;
      if (selectedSectionKey !== 'all' && stKey !== selectedSectionKey) return false;
      if (!q) return true;
      return (
        String(st.name || '').toLowerCase().includes(q) ||
        String(st.roll || '').toLowerCase().includes(q) ||
        String(st.id || '').toLowerCase().includes(q)
      );
    });

    return sortStudentsByRoll(filtered);
  }, [students, classTeacherSections, selectedSectionKey, searchQuery]);

  // Fetch remote results when opening All Marks popup
  useEffect(() => {
    if (!marksModalStudent) {
      setStudentRemoteResults([]);
      return;
    }
    let active = true;
    setLoadingMarks(true);
    api
      .getResultsSecure(`studentId=${encodeURIComponent(marksModalStudent.id)}`)
      .then((res: any) => {
        if (!active) return;
        if (res?.ok && Array.isArray(res.data)) {
          setStudentRemoteResults(res.data);
        }
        setLoadingMarks(false);
      })
      .catch(() => {
        if (active) setLoadingMarks(false);
      });

    return () => {
      active = false;
    };
  }, [marksModalStudent]);

  const consolidatedMarksForModal = useMemo<ConsolidatedSubjectMark[]>(() => {
    if (!marksModalStudent) return [];
    const st = marksModalStudent;
    const clsSecPrefix = `${st.class}-${String(st.section || 'A').toUpperCase()}__`;
    const subjectMap = new Map<
      string,
      {
        ct1: string;
        halfYearly: string;
        ct2: string;
        annual: string;
        maxMarks: { ct1: number; halfYearly: number; ct2: number; annual: number };
        remarks: string;
      }
    >();

    const ensureSubject = (subject: string) => {
      if (!subjectMap.has(subject)) {
        subjectMap.set(subject, {
          ct1: '',
          halfYearly: '',
          ct2: '',
          annual: '',
          maxMarks: { ...DEFAULT_EXAM_MAX_MARKS },
          remarks: '',
        });
      }
      return subjectMap.get(subject)!;
    };

    const assignExamEntry = (
      subject: string,
      examType: string | undefined,
      marksVal: unknown,
      totalVal: unknown,
      remarksVal?: string
    ) => {
      const entry = ensureSubject(subject);
      const key = normalizeExamKey(examType);
      if (key) {
        entry[key] = String(marksVal ?? '');
        if (totalVal) {
          entry.maxMarks[key] = Number(totalVal) || DEFAULT_EXAM_MAX_MARKS[key];
        }
      }
      if (remarksVal) entry.remarks = remarksVal;
    };

    // 1. Seed marks from student.marks array
    if (Array.isArray(st.marks)) {
      for (const m of st.marks) {
        if (!m?.subject) continue;
        assignExamEntry(m.subject, m.examType, m.marks, m.total, m.remarks);
      }
    }

    // 2. Merge remote ExamResult docs from MongoDB
    for (const doc of studentRemoteResults) {
      for (const sub of doc.subjects || []) {
        if (!sub?.name) continue;
        assignExamEntry(sub.name, doc.examType, sub.marks, sub.total, sub.remarks);
      }
    }

    // 3. Merge live teacher Excel localStorage marks (highest priority for instant feedback)
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('bornomala_teacher_excel_marks');
        if (raw) {
          const store: Record<string, StoredExcelSubjectSheet & { rows?: Record<string, any> }> = JSON.parse(raw);
          for (const [key, sheet] of Object.entries(store)) {
            if (!key.startsWith(clsSecPrefix)) continue;
            const subject = key.slice(clsSecPrefix.length);
            const row = sheet?.rows?.[st.id];
            if (!row) continue;
            const entry = ensureSubject(subject);
            const ct1Val = row.ct1 ?? row.ct ?? '';
            if (ct1Val !== '') entry.ct1 = String(ct1Val);
            if (row.halfYearly !== undefined && row.halfYearly !== '') entry.halfYearly = String(row.halfYearly);
            if (row.ct2 !== undefined && row.ct2 !== '') entry.ct2 = String(row.ct2);
            if (row.annual !== undefined && row.annual !== '') entry.annual = String(row.annual);
            if (sheet.maxMarks) {
              const rawMax = sheet.maxMarks as any;
              entry.maxMarks = {
                ct1: Number(rawMax.ct1 ?? rawMax.ct) || 20,
                halfYearly: Number(rawMax.halfYearly) || 100,
                ct2: Number(rawMax.ct2) || 20,
                annual: Number(rawMax.annual) || 100,
              };
            }
            if (row.remarks) entry.remarks = row.remarks;
          }
        }
      } catch {
        // ignore parse errors
      }
    }

    return Array.from(subjectMap.entries()).map(([subject, data]) => {
      const calc = calculateNormalizedOutOf100(
        {
          ct1: data.ct1,
          halfYearly: data.halfYearly,
          ct2: data.ct2,
          annual: data.annual,
        },
        data.maxMarks
      );
      const evalRes =
        calc.totalOutOf100 !== null ? getGradeEvaluation(calc.totalOutOf100) : null;
      return {
        subject,
        ct1: data.ct1 !== '' ? `${data.ct1} / ${data.maxMarks.ct1}` : '—',
        halfYearly: data.halfYearly !== '' ? `${data.halfYearly} / ${data.maxMarks.halfYearly}` : '—',
        ct2: data.ct2 !== '' ? `${data.ct2} / ${data.maxMarks.ct2}` : '—',
        annual: data.annual !== '' ? `${data.annual} / ${data.maxMarks.annual}` : '—',
        totalOutOf100: calc.totalOutOf100,
        grade: evalRes?.grade || '—',
        point: evalRes?.point || '—',
        remarks: data.remarks || evalRes?.defaultRemark || '—',
      };
    });
  }, [marksModalStudent, studentRemoteResults]);

  if (classTeacherSections.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm text-center space-y-3">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" aria-hidden="true" />
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          No Class Teacher Assignment Found
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          The &ldquo;My Students&rdquo; directory displays homeroom students only for Class Teachers.
          Please contact the school administrator if you should be assigned as a Class Teacher.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600" aria-hidden="true" />
              <span>My Students (Class Teacher Roster)</span>
            </h2>
            {classTeacherSections.map(sec => (
              <span
                key={`${sec.classId}-${sec.section}`}
                className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
              >
                Class {sec.classId} - Section {sec.section}
              </span>
            ))}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Showing only students in your Class Teacher section{classTeacherSections.length > 1 ? 's' : ''} ({classTeacherStudents.length} students)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {classTeacherSections.length > 1 && (
            <select
              aria-label="Filter by Class Teacher section"
              value={selectedSectionKey}
              onChange={e => setSelectedSectionKey(e.target.value)}
              className="px-3 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold outline-none"
            >
              <option value="all">All My Sections</option>
              {classTeacherSections.map(sec => (
                <option key={`${sec.classId}-${sec.section}`} value={`${sec.classId}-${sec.section}`}>
                  Class {sec.classId} - Section {sec.section}
                </option>
              ))}
            </select>
          )}

          <div className="relative w-full sm:w-64">
            <label htmlFor="my-students-search" className="sr-only">
              Search my students by roll, name, or ID
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="my-students-search"
              type="search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search roll, name, or ID..."
              className="w-full pl-9 pr-3 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* User-Friendly Excel-Sheet Style Student Table */}
      <div className="p-4 sm:p-6">
        <div
          tabIndex={0}
          role="region"
          aria-label="Class teacher student spreadsheet"
          className="responsive-table-wrap rounded-2xl border border-slate-300 dark:border-slate-700 shadow-sm"
        >
          <table className="responsive-stack-table w-full border-collapse text-left text-xs min-w-[700px]">
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
              <tr>
                <th scope="col" className="border-b border-r border-slate-300 dark:border-slate-700 px-4 py-3.5 w-24">
                  Roll
                </th>
                <th scope="col" className="border-b border-r border-slate-300 dark:border-slate-700 px-4 py-3.5">
                  Name
                </th>
                <th scope="col" className="border-b border-r border-slate-300 dark:border-slate-700 px-4 py-3.5 text-center w-36">
                  All Info
                </th>
                <th scope="col" className="border-b border-r border-slate-300 dark:border-slate-700 px-4 py-3.5 text-center w-36">
                  All Marks
                </th>
                <th scope="col" className="border-b border-slate-300 dark:border-slate-700 px-4 py-3.5 w-52">
                  Attendance Percentage
                </th>
              </tr>
            </thead>
            <tbody>
              {classTeacherStudents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-400">
                    No students matched your search in your Class Teacher roster.
                  </td>
                </tr>
              ) : (
                classTeacherStudents.map((st, idx) => {
                  const att = computeStudentAttendanceStats(st, savedAttendanceSheets);
                  const barColor =
                    att.percentage >= 90
                      ? 'bg-emerald-500'
                      : att.percentage >= 75
                      ? 'bg-amber-500'
                      : 'bg-rose-500';
                  const textColor =
                    att.percentage >= 90
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : att.percentage >= 75
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-rose-700 dark:text-rose-300';

                  return (
                    <tr
                      key={st.id}
                      className={`${
                        idx % 2 === 0
                          ? 'bg-white dark:bg-slate-900'
                          : 'bg-slate-50/70 dark:bg-slate-800/30'
                      } hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 transition`}
                    >
                      <td
                        data-label="Roll"
                        className="sm:border-b sm:border-r border-slate-200 dark:border-slate-700/80 px-4 py-3 font-mono font-extrabold text-indigo-600 dark:text-indigo-400"
                      >
                        {st.roll}
                      </td>
                      <td
                        data-label="Name"
                        className="sm:border-b sm:border-r border-slate-200 dark:border-slate-700/80 px-4 py-3"
                      >
                        <div className="flex items-center justify-end sm:justify-start gap-2.5">
                          <div
                            className="w-8 h-8 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0"
                            style={{ backgroundColor: st.avatarColor || '#4f46e5' }}
                          >
                            {st.avatarInitial || String(st.name || 'ST').slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-800 dark:text-slate-100">{st.name}</div>
                            <div className="text-[11px] font-mono text-slate-400">
                              {st.id} &bull; Class {st.class}-{st.section}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td
                        data-label="All Info"
                        className="sm:border-b sm:border-r border-slate-200 dark:border-slate-700/80 px-4 py-3 text-center"
                      >
                        <button
                          type="button"
                          onClick={() => setInfoModalStudent(st)}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-indigo-950/60 text-slate-700 dark:text-slate-200 hover:text-indigo-700 dark:hover:text-indigo-300 font-bold text-xs inline-flex items-center gap-1.5 transition"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>All Info</span>
                        </button>
                      </td>
                      <td
                        data-label="All Marks"
                        className="sm:border-b sm:border-r border-slate-200 dark:border-slate-700/80 px-4 py-3 text-center"
                      >
                        <button
                          type="button"
                          onClick={() => setMarksModalStudent(st)}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-600 dark:bg-indigo-950/50 dark:hover:bg-indigo-600 text-indigo-700 dark:text-indigo-300 hover:text-white font-bold text-xs inline-flex items-center gap-1.5 border border-indigo-200 dark:border-indigo-800 transition"
                        >
                          <Award className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>All Marks</span>
                        </button>
                      </td>
                      <td
                        data-label="Attendance Percentage"
                        className="sm:border-b border-slate-200 dark:border-slate-700/80 px-4 py-3"
                      >
                        <div className="flex items-center gap-2.5 justify-end sm:justify-start">
                          <div className="w-24 h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${barColor}`}
                              style={{ width: `${Math.min(100, Math.max(0, att.percentage))}%` }}
                            />
                          </div>
                          <span className={`font-mono font-extrabold ${textColor}`}>
                            {att.percentage}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* POPUP: ALL INFO */}
      <TeacherDialog
        open={Boolean(infoModalStudent)}
        onClose={() => setInfoModalStudent(null)}
        titleId="student-all-info-title"
        title={infoModalStudent ? `${infoModalStudent.name} — Complete Profile` : 'Student Info'}
        subtitle={
          infoModalStudent
            ? `Class ${infoModalStudent.class}-${infoModalStudent.section} • Roll ${infoModalStudent.roll} • ID: ${infoModalStudent.id}`
            : ''
        }
        maxWidthClass="max-w-2xl"
      >
        {infoModalStudent && (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap items-center gap-4 p-4 rounded-2xl bg-gradient-to-r from-indigo-50 to-slate-50 dark:from-indigo-950/40 dark:to-slate-800/60 border border-indigo-100 dark:border-slate-700">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-extrabold text-xl shadow shrink-0"
                style={{ backgroundColor: infoModalStudent.avatarColor || '#4f46e5' }}
              >
                {infoModalStudent.avatarInitial || String(infoModalStudent.name || 'ST').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  {infoModalStudent.name}
                </div>
                <div className="text-slate-500 dark:text-slate-400">
                  Class {infoModalStudent.class} - Section {infoModalStudent.section} &bull; Roll #{infoModalStudent.roll}
                </div>
                <div className="mt-1 flex flex-wrap gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-mono font-bold">
                    {infoModalStudent.id}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold">
                    Blood: {infoModalStudent.bloodGroup || 'N/A'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold capitalize">
                    Fee: {infoModalStudent.feeStatus || 'pending'}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <h3 className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-[11px]">
                  Personal &amp; Contact
                </h3>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Gender:</span>
                  <span className="font-semibold">{infoModalStudent.gender || 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Date of Birth:</span>
                  <span className="font-semibold">{infoModalStudent.dob || 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Religion:</span>
                  <span className="font-semibold">{infoModalStudent.religion || 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Phone:</span>
                  <span className="font-semibold">{infoModalStudent.phone || 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Email:</span>
                  <span className="font-semibold break-all text-right">{infoModalStudent.email || 'N/A'}</span>
                </div>
                <div className="pt-1 border-t border-slate-200 dark:border-slate-700">
                  <span className="text-slate-400 block mb-0.5">Address:</span>
                  <span className="font-semibold">{infoModalStudent.address || 'N/A'}</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <h3 className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-[11px]">
                  Guardian &amp; Family Info
                </h3>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Guardian Name:</span>
                  <span className="font-semibold text-right">{infoModalStudent.guardian?.name || infoModalStudent.fatherName || 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Relation:</span>
                  <span className="font-semibold">{infoModalStudent.guardian?.relation || 'Parent'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Guardian Phone:</span>
                  <span className="font-semibold">{infoModalStudent.guardian?.phone || infoModalStudent.fatherPhone || 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Guardian Email:</span>
                  <span className="font-semibold break-all text-right">{infoModalStudent.guardian?.email || 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Occupation:</span>
                  <span className="font-semibold text-right">{infoModalStudent.guardian?.occupation || infoModalStudent.fatherOccupation || 'N/A'}</span>
                </div>
                {infoModalStudent.motherName && (
                  <div className="flex justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-700">
                    <span className="text-slate-400">Mother:</span>
                    <span className="font-semibold text-right">{infoModalStudent.motherName}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </TeacherDialog>

      {/* POPUP: ALL MARKS */}
      <TeacherDialog
        open={Boolean(marksModalStudent)}
        onClose={() => setMarksModalStudent(null)}
        titleId="student-all-marks-title"
        title={marksModalStudent ? `${marksModalStudent.name} — All Subject Marks` : 'All Marks'}
        subtitle={
          marksModalStudent
            ? `Class ${marksModalStudent.class}-${marksModalStudent.section} • Roll ${marksModalStudent.roll} • ID: ${marksModalStudent.id}`
            : ''
        }
        maxWidthClass="max-w-4xl"
      >
        {marksModalStudent && (
          <div className="space-y-4">
            {loadingMarks && (
              <p className="text-xs text-indigo-600 font-semibold">Syncing latest exam marks...</p>
            )}

            <div
              tabIndex={0}
              role="region"
              aria-label={`All marks for ${marksModalStudent.name}`}
              className="responsive-table-wrap rounded-2xl border border-slate-200 dark:border-slate-700"
            >
              <table className="responsive-stack-table w-full text-left text-xs min-w-[780px]">
                <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th scope="col" className="px-3.5 py-3">Subject</th>
                    <th scope="col" className="px-3 py-3 text-center">1st CT</th>
                    <th scope="col" className="px-3 py-3 text-center">Half Yearly</th>
                    <th scope="col" className="px-3 py-3 text-center">2nd CT</th>
                    <th scope="col" className="px-3 py-3 text-center">Annual</th>
                    <th scope="col" className="px-3 py-3 text-center">Final (/100)</th>
                    <th scope="col" className="px-3 py-3 text-center">Grade</th>
                    <th scope="col" className="px-3 py-3 text-center">GPA</th>
                    <th scope="col" className="px-3.5 py-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {consolidatedMarksForModal.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                        No marks recorded yet for {marksModalStudent.name}.
                      </td>
                    </tr>
                  ) : (
                    consolidatedMarksForModal.map(item => (
                      <tr key={item.subject} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td data-label="Subject" className="px-3.5 py-3 font-bold text-slate-800 dark:text-slate-100">
                          {item.subject}
                        </td>
                        <td data-label="1st CT" className="px-3 py-3 text-center font-mono">
                          {item.ct1}
                        </td>
                        <td data-label="Half Yearly" className="px-3 py-3 text-center font-mono">
                          {item.halfYearly}
                        </td>
                        <td data-label="2nd CT" className="px-3 py-3 text-center font-mono">
                          {item.ct2}
                        </td>
                        <td data-label="Annual" className="px-3 py-3 text-center font-mono">
                          {item.annual}
                        </td>
                        <td data-label="Final (/100)" className="px-3 py-3 text-center font-mono font-extrabold text-indigo-700 dark:text-indigo-300">
                          {item.totalOutOf100 !== null ? `${item.totalOutOf100.toFixed(2)} / 100` : '—'}
                        </td>
                        <td data-label="Grade" className="px-3 py-3 text-center font-bold">
                          {item.grade}
                        </td>
                        <td data-label="GPA" className="px-3 py-3 text-center font-mono font-bold">
                          {item.point}
                        </td>
                        <td data-label="Remarks" className="px-3.5 py-3 text-slate-600 dark:text-slate-300">
                          {item.remarks}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </TeacherDialog>
    </div>
  );
}
