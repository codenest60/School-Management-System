'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Eye, EyeOff, Save, Trophy } from 'lucide-react';
import { api } from '@/lib/api';
import { computeMeritRanking } from '@/lib/meritRollUtils';
import TeacherDialog from './TeacherDialog';

interface ClassTeacherMeritModalProps {
  open: boolean;
  onClose: () => void;
  classId: string;
  section: string;
  students: any[];
  onStudentsUpdated: (nextStudents: any[]) => void;
  onToast: (msg: string) => void;
}

export default function ClassTeacherMeritModal({
  open,
  onClose,
  classId,
  section,
  students,
  onStudentsUpdated,
  onToast,
}: ClassTeacherMeritModalProps) {
  const [examBasis, setExamBasis] = useState<string>('Annual');
  const [showNextRoll, setShowNextRoll] = useState<boolean>(true);
  const [customNextRolls, setCustomNextRolls] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const sectionStudents = useMemo(
    () =>
      students.filter(
        s =>
          String(s.class) === String(classId) &&
          String(s.section || 'A').toUpperCase() === String(section).toUpperCase()
      ),
    [students, classId, section]
  );

  const meritList = useMemo(
    () =>
      computeMeritRanking(sectionStudents, examBasis, {
        startRoll: 1,
        preferTeacherNextRoll: false,
      }),
    [sectionStudents, examBasis]
  );

  useEffect(() => {
    if (!open) return;
    setSaveError(null);
    const anyShown = sectionStudents.some(s => Boolean(s.showNextRoll));
    setShowNextRoll(sectionStudents.some(s => s.nextRoll) ? anyShown : true);

    const initialMap: Record<string, string> = {};
    for (const item of meritList) {
      initialMap[item.studentId] =
        item.student?.nextRoll && String(item.student.nextRoll).trim()
          ? String(item.student.nextRoll).padStart(2, '0')
          : item.suggestedRoll;
    }
    setCustomNextRolls(initialMap);
  }, [open, classId, section, examBasis, meritList, sectionStudents]);

  const handleAutoFillByMarks = () => {
    const autoMap: Record<string, string> = {};
    for (const item of meritList) {
      autoMap[item.studentId] = item.suggestedRoll;
    }
    setCustomNextRolls(autoMap);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (meritList.length === 0 || isSaving) return;
    setSaveError(null);
    setIsSaving(true);

    const academicYear = String(sectionStudents[0]?.academicYear || '2026');
    const entries = meritList.map(item => ({
      studentId: item.studentId,
      totalObtained: item.totalObtained,
      rank: item.rank,
      nextRoll: (customNextRolls[item.studentId] || item.suggestedRoll).trim().padStart(2, '0'),
    }));

    const res = await api.saveMeritRollsSecure({
      class: String(classId),
      section,
      examType: examBasis === 'all' ? 'Annual' : examBasis,
      academicYear,
      showNextRoll,
      entries,
    });

    setIsSaving(false);
    if (!res.ok && !res.networkError) {
      setSaveError(res.message || 'Failed to save merit rolls.');
      return;
    }

    const entryMap = new Map(entries.map(en => [en.studentId, en]));
    const updatedStudents = students.map(stu => {
      const en = entryMap.get(stu.id);
      if (!en) return stu;
      return {
        ...stu,
        nextRoll: en.nextRoll,
        nextRollExam: examBasis === 'all' ? 'Annual' : examBasis,
        showNextRoll,
        lastResultTotalObtained: en.totalObtained,
      };
    });

    onStudentsUpdated(updatedStudents);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('bornomala_students', JSON.stringify(updatedStudents));
      } catch {
        // Ignore storage write error
      }
    }

    onToast(
      showNextRoll
        ? `Class ${classId}-${section}: Next Class Roll saved & shown on published results (active on class upgrade).`
        : `Class ${classId}-${section}: Merit roll saved in draft (hidden from public results).`
    );
    onClose();
  };

  return (
    <TeacherDialog
      open={open}
      onClose={onClose}
      titleId="class-teacher-merit-dialog-title"
      title={`Final Result Merit & Next Class Roll — Class ${classId}-${section}`}
      subtitle="Calculate new class roll numbers from total marks and optionally show them on final published results"
      maxWidthClass="max-w-3xl"
      allowBackdropClose={false}
    >
      <form onSubmit={handleSave} className="space-y-4 text-xs sm:text-sm">
        <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-800 dark:text-indigo-200 space-y-1">
          <p className="font-bold flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
            <span>Roll Activation Rule</span>
          </p>
          <p className="text-[11px] leading-relaxed">
            Saving here displays the upcoming <strong>New Class Roll</strong> on final published results when enabled. Students keep their current Class {classId} roll until <strong>Admin upgrades them to the next class</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <div>
            <label
              htmlFor="merit-exam-basis"
              className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
            >
              Total Marks Exam Basis
            </label>
            <select
              id="merit-exam-basis"
              value={examBasis}
              onChange={e => setExamBasis(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold text-xs outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="Annual">Annual Examination (Default)</option>
              <option value="Half-Yearly">Half-Yearly Examination</option>
              <option value="1st Class Test">1st Class Test</option>
              <option value="2nd Class Test">2nd Class Test</option>
              <option value="all">Combined All Exams Total</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleAutoFillByMarks}
              className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <Award className="w-4 h-4" aria-hidden="true" />
              <span>Re-rank Auto by Marks</span>
            </button>

            <button
              type="button"
              onClick={() => setShowNextRoll(v => !v)}
              aria-pressed={showNextRoll}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition ${
                showNextRoll
                  ? 'bg-indigo-600 text-white border-indigo-700'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
              }`}
            >
              {showNextRoll ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span>{showNextRoll ? 'Show on Published Result: ON' : 'Hidden on Result'}</span>
            </button>
          </div>
        </div>

        {saveError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold">
            {saveError}
          </div>
        )}

        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 max-h-80 overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] uppercase">
              <tr>
                <th scope="col" className="px-3 py-2.5">Rank</th>
                <th scope="col" className="px-3 py-2.5">Student Name</th>
                <th scope="col" className="px-3 py-2.5 text-center">Current Roll</th>
                <th scope="col" className="px-3 py-2.5 text-center">Total Marks</th>
                <th scope="col" className="px-3 py-2.5 text-center">New Class Roll</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {meritList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No students found in Class {classId}-{section}.
                  </td>
                </tr>
              ) : (
                meritList.map(entry => (
                  <tr key={entry.studentId} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2 font-extrabold text-amber-600">#{entry.rank}</td>
                    <td className="px-3 py-2">
                      <span className="font-bold text-slate-900 dark:text-slate-100 block">
                        {entry.student.name}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{entry.studentId}</span>
                    </td>
                    <td className="px-3 py-2 text-center font-mono font-semibold">
                      {entry.student.roll}
                    </td>
                    <td className="px-3 py-2 text-center font-mono font-bold text-indigo-700 dark:text-indigo-300">
                      {entry.totalObtained}
                      {entry.totalMarks > 0 ? ` / ${entry.totalMarks}` : ''}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <input
                        type="text"
                        aria-label={`New class roll for ${entry.student.name}`}
                        value={customNextRolls[entry.studentId] ?? entry.suggestedRoll}
                        onChange={e =>
                          setCustomNextRolls(prev => ({
                            ...prev,
                            [entry.studentId]: e.target.value,
                          }))
                        }
                        className="w-16 px-2 py-1.5 rounded-lg border border-emerald-300 dark:border-slate-700 bg-emerald-50/50 dark:bg-slate-900 text-center font-mono font-bold text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving || meritList.length === 0}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow transition"
          >
            {isSaving ? (
              <span>Saving...</span>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Save Next Class Roll</span>
              </>
            )}
          </button>
        </div>
      </form>
    </TeacherDialog>
  );
}
