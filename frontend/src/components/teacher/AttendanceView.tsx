'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Calendar, CheckCircle2, Save, UserCheck, UserX, X } from 'lucide-react';
import { api } from '@/lib/api';
import { sortStudentsByRoll } from './teacherUtils';

export type BinaryAttendance = 'P' | 'A';

interface AttendanceViewProps {
  classId: string;
  section: string;
  students: any[];
  savedAttendanceSheets: Record<string, Record<string, 'P' | 'A' | 'L' | 'E'>>;
  setSavedAttendanceSheets: React.Dispatch<
    React.SetStateAction<Record<string, Record<string, 'P' | 'A' | 'L' | 'E'>>>
  >;
  onBack: () => void;
  onToast: (msg: string) => void;
}

export default function AttendanceView({
  classId,
  section,
  students,
  savedAttendanceSheets,
  setSavedAttendanceSheets,
  onBack,
  onToast,
}: AttendanceViewProps) {
  const [attendanceDate, setAttendanceDate] = useState(() =>
    new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' })
  );
  const [draftSheet, setDraftSheet] = useState<Record<string, BinaryAttendance>>({});
  const [isSaving, setIsSaving] = useState(false);

  const sectionStudents = useMemo(() => {
    const filtered = students.filter(
      s =>
        String(s.class) === String(classId) &&
        String(s.section || 'A').toUpperCase() === String(section).toUpperCase()
    );
    return sortStudentsByRoll(filtered);
  }, [students, classId, section]);

  const sheetKey = `${attendanceDate}__${classId}__${section}`;

  // Load saved sheet (localStorage state first, then MongoDB if available)
  useEffect(() => {
    let active = true;
    const existingLocal = savedAttendanceSheets[sheetKey] || {};
    const initialDraft: Record<string, BinaryAttendance> = {};
    for (const st of sectionStudents) {
      const prev = existingLocal[st.id];
      initialDraft[st.id] = prev === 'A' ? 'A' : 'P';
    }
    setDraftSheet(initialDraft);

    api
      .getAttendanceSecure(`date=${encodeURIComponent(attendanceDate)}&class=${encodeURIComponent(classId)}&section=${encodeURIComponent(section)}`)
      .then((res: any) => {
        if (!active || !res?.ok || !Array.isArray(res.data) || res.data.length === 0) return;
        const dbMap: Record<string, BinaryAttendance> = { ...initialDraft };
        for (const rec of res.data) {
          if (rec.studentId) {
            dbMap[rec.studentId] = rec.status === 'Absent' ? 'A' : 'P';
          }
        }
        setDraftSheet(dbMap);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [sheetKey, attendanceDate, classId, section, sectionStudents, savedAttendanceSheets]);

  const setStudentStatus = (studentId: string, status: BinaryAttendance) => {
    setDraftSheet(prev => ({ ...prev, [studentId]: status }));
  };

  const markAll = (status: BinaryAttendance) => {
    const next: Record<string, BinaryAttendance> = {};
    for (const st of sectionStudents) {
      next[st.id] = status;
    }
    setDraftSheet(next);
    onToast(`All ${sectionStudents.length} students marked ${status === 'P' ? 'Present' : 'Absent'}.`);
  };

  const handleSave = async () => {
    if (sectionStudents.length === 0) {
      onToast('No students found in this class/section.');
      return;
    }
    setIsSaving(true);

    const sheetToSave: Record<string, 'P' | 'A'> = {};
    for (const st of sectionStudents) {
      sheetToSave[st.id] = draftSheet[st.id] === 'A' ? 'A' : 'P';
    }

    const nextSheets = { ...savedAttendanceSheets, [sheetKey]: sheetToSave };
    setSavedAttendanceSheets(nextSheets);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_attendance_sheets', JSON.stringify(nextSheets));
    }

    const res = await api.createAttendanceSecure({
      date: attendanceDate,
      class: classId,
      section,
      records: sectionStudents.map(st => ({
        studentId: st.id,
        studentName: st.name,
        class: classId,
        section,
        date: attendanceDate,
        status: sheetToSave[st.id] === 'A' ? 'Absent' : 'Present',
      })),
    });

    setIsSaving(false);
    if (!res.ok && !res.networkError) {
      alert(res.message || 'Failed to save attendance to database.');
      return;
    }
    onToast(`Attendance saved for Class ${classId}-${section} (${attendanceDate})!`);
  };

  const summary = useMemo(() => {
    let present = 0;
    let absent = 0;
    for (const st of sectionStudents) {
      if (draftSheet[st.id] === 'A') absent += 1;
      else present += 1;
    }
    return { total: sectionStudents.length, present, absent };
  }, [sectionStudents, draftSheet]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Sticky Page Header with Back & X */}
      <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 truncate">
              Attendance Sheet — Class {classId} (Section {section})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select Present or Absent dot for each student and save
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5">
            <Calendar className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
            <label htmlFor="attendance-date-input" className="text-xs font-semibold text-slate-500">
              Date:
            </label>
            <input
              id="attendance-date-input"
              type="date"
              value={attendanceDate}
              onChange={e => setAttendanceDate(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-100 outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => markAll('P')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>All Present</span>
          </button>

          <button
            type="button"
            onClick={() => markAll('A')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <UserX className="w-3.5 h-3.5" aria-hidden="true" />
            <span>All Absent</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold shadow-md inline-flex items-center gap-1.5 transition"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isSaving ? 'Saving...' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={onBack}
            aria-label="Close Attendance view"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Live Summary Strip */}
      <div className="px-5 sm:px-6 py-3 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-200">
            Total Students: {summary.total}
          </span>
          <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
            Present: {summary.present}
          </span>
          <span className="px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-950/50 font-bold text-rose-700 dark:text-rose-300 inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-500" aria-hidden="true" />
            Absent: {summary.absent}
          </span>
        </div>

        {savedAttendanceSheets[sheetKey] && (
          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Saved record loaded for {attendanceDate}</span>
          </span>
        )}
      </div>

      {/* Attendance Table with Dot Selector */}
      <div className="p-4 sm:p-6">
        <div
          tabIndex={0}
          role="region"
          aria-label={`Attendance table for Class ${classId} Section ${section}`}
          className="responsive-table-wrap rounded-2xl border border-slate-200 dark:border-slate-700"
        >
          <table className="responsive-stack-table w-full text-left text-xs min-w-[540px]">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th scope="col" className="px-4 py-3.5 w-24">Roll</th>
                <th scope="col" className="px-4 py-3.5">Student Name</th>
                <th scope="col" className="px-4 py-3.5 text-center w-64">Present / Absent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sectionStudents.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-12 text-center text-slate-400">
                    No students enrolled in Class {classId} - Section {section}.
                  </td>
                </tr>
              ) : (
                sectionStudents.map((st, idx) => {
                  const status = draftSheet[st.id] === 'A' ? 'A' : 'P';
                  const radioName = `att-${st.id}`;
                  return (
                    <tr
                      key={st.id}
                      className={`transition ${
                        idx % 2 === 0
                          ? 'bg-white dark:bg-slate-900'
                          : 'bg-slate-50/50 dark:bg-slate-800/20'
                      } hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20`}
                    >
                      <td data-label="Roll" className="px-4 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {st.roll}
                      </td>
                      <td data-label="Student Name" className="px-4 py-3">
                        <div className="font-bold text-slate-800 dark:text-slate-100">{st.name}</div>
                        <div className="text-[11px] font-mono text-slate-400">{st.id}</div>
                      </td>
                      <td data-label="Present / Absent" className="px-4 py-3">
                        <div
                          role="radiogroup"
                          aria-label={`Attendance status for ${st.name}`}
                          className="flex items-center justify-end sm:justify-center gap-3"
                        >
                          <label
                            className={`cursor-pointer min-h-[38px] px-3 py-1.5 rounded-full border text-xs font-bold inline-flex items-center gap-2 transition select-none ${
                              status === 'P'
                                ? 'bg-emerald-50 border-emerald-500 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-500 dark:text-emerald-300 shadow-sm'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-emerald-300'
                            }`}
                          >
                            <input
                              type="radio"
                              name={radioName}
                              value="P"
                              checked={status === 'P'}
                              onChange={() => setStudentStatus(st.id, 'P')}
                              className="sr-only"
                            />
                            <span
                              className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${
                                status === 'P' ? 'border-emerald-600' : 'border-slate-300 dark:border-slate-600'
                              }`}
                              aria-hidden="true"
                            >
                              {status === 'P' && <span className="w-2 h-2 rounded-full bg-emerald-600" />}
                            </span>
                            <span>Present</span>
                          </label>

                          <label
                            className={`cursor-pointer min-h-[38px] px-3 py-1.5 rounded-full border text-xs font-bold inline-flex items-center gap-2 transition select-none ${
                              status === 'A'
                                ? 'bg-rose-50 border-rose-500 text-rose-700 dark:bg-rose-950/60 dark:border-rose-500 dark:text-rose-300 shadow-sm'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-rose-300'
                            }`}
                          >
                            <input
                              type="radio"
                              name={radioName}
                              value="A"
                              checked={status === 'A'}
                              onChange={() => setStudentStatus(st.id, 'A')}
                              className="sr-only"
                            />
                            <span
                              className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${
                                status === 'A' ? 'border-rose-600' : 'border-slate-300 dark:border-slate-600'
                              }`}
                              aria-hidden="true"
                            >
                              {status === 'A' && <span className="w-2 h-2 rounded-full bg-rose-600" />}
                            </span>
                            <span>Absent</span>
                          </label>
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
    </div>
  );
}
