'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Printer, Save, Sliders, X } from 'lucide-react';
import { api } from '@/lib/api';
import {
  calculateNormalizedOutOf100,
  ExamMaxMarks,
  getGradeEvaluation,
  sortStudentsByRoll,
  StudentExcelMarkRow,
  TeacherProfile,
} from './teacherUtils';

interface MarksEntryViewProps {
  classId: string;
  section: string;
  defaultSubjects: string[];
  teacher: TeacherProfile;
  students: any[];
  onBack: () => void;
  onToast: (msg: string) => void;
}

const EXCEL_STORAGE_KEY = 'bornomala_teacher_excel_marks';
const LEGACY_STORAGE_KEY = 'bornomala_teacher_marks';

const ALL_SUBJECT_OPTIONS = [
  'Mathematics',
  'Higher Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'General Science',
  'Bangla',
  'English',
  'ICT',
  'Bangladesh & Global Studies',
  'Religion & Moral Ed.',
];

const MAX_MARK_PRESETS = [20, 25, 50, 100, 200];

export interface StoredExcelSubjectSheet {
  maxMarks: ExamMaxMarks;
  rows: Record<string, StudentExcelMarkRow>;
}

export default function MarksEntryView({
  classId,
  section,
  defaultSubjects,
  teacher,
  students,
  onBack,
  onToast,
}: MarksEntryViewProps) {
  const subjectOptions = useMemo(() => {
    const merged = Array.from(
      new Set([
        ...defaultSubjects.filter(s => s && s !== 'Class Teacher'),
        ...(teacher.subjects || []),
        ...ALL_SUBJECT_OPTIONS,
      ])
    );
    return merged;
  }, [defaultSubjects, teacher.subjects]);

  const [selectedSubject, setSelectedSubject] = useState<string>(
    defaultSubjects.find(s => s && s !== 'Class Teacher') || subjectOptions[0] || 'Mathematics'
  );
  const [maxMarks, setMaxMarks] = useState<ExamMaxMarks>({
    halfYearly: 100,
    annual: 100,
    ct: 20,
  });
  const [rows, setRows] = useState<Record<string, StudentExcelMarkRow>>({});
  const [savingRowId, setSavingRowId] = useState<string | null>(null);
  const [isSavingAll, setIsSavingAll] = useState(false);

  const sectionStudents = useMemo(() => {
    const filtered = students.filter(
      s =>
        String(s.class) === String(classId) &&
        String(s.section || 'A').toUpperCase() === String(section).toUpperCase()
    );
    return sortStudentsByRoll(filtered);
  }, [students, classId, section]);

  const sheetKey = `${classId}-${section}__${selectedSubject}`;

  // Load saved marks from Excel storage, legacy storage, and student.marks
  useEffect(() => {
    let parsedExcelStore: Record<string, StoredExcelSubjectSheet> = {};
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(EXCEL_STORAGE_KEY);
        if (raw) parsedExcelStore = JSON.parse(raw);
      } catch {
        parsedExcelStore = {};
      }
    }

    const savedSheet = parsedExcelStore[sheetKey];
    const resolvedMax: ExamMaxMarks = savedSheet?.maxMarks
      ? {
          halfYearly: Number(savedSheet.maxMarks.halfYearly) || 100,
          annual: Number(savedSheet.maxMarks.annual) || 100,
          ct: Number(savedSheet.maxMarks.ct) || 20,
        }
      : { halfYearly: 100, annual: 100, ct: 20 };

    const nextRows: Record<string, StudentExcelMarkRow> = {};

    for (const st of sectionStudents) {
      const savedRow = savedSheet?.rows?.[st.id];
      if (savedRow) {
        nextRows[st.id] = { ...savedRow };
        continue;
      }

      // Hydrate from student.marks if available
      const stMarks: any[] = Array.isArray(st.marks) ? st.marks : [];
      const hyMark = stMarks.find(
        m => m.subject === selectedSubject && String(m.examType).toLowerCase().includes('half')
      );
      const anMark = stMarks.find(
        m => m.subject === selectedSubject && String(m.examType).toLowerCase().includes('annual')
      );
      const ctMark = stMarks.find(
        m =>
          m.subject === selectedSubject &&
          (String(m.examType).toLowerCase().includes('class test') ||
            String(m.examType).toLowerCase() === 'ct')
      );

      if (hyMark?.total) resolvedMax.halfYearly = Number(hyMark.total) || resolvedMax.halfYearly;
      if (anMark?.total) resolvedMax.annual = Number(anMark.total) || resolvedMax.annual;
      if (ctMark?.total) resolvedMax.ct = Number(ctMark.total) || resolvedMax.ct;

      nextRows[st.id] = {
        halfYearly: hyMark?.marks !== undefined ? String(hyMark.marks) : '',
        annual: anMark?.marks !== undefined ? String(anMark.marks) : '',
        ct: ctMark?.marks !== undefined ? String(ctMark.marks) : '',
        remarks: hyMark?.remarks || anMark?.remarks || ctMark?.remarks || '',
        remarksEdited: Boolean(hyMark?.remarks || anMark?.remarks || ctMark?.remarks),
      };
    }

    setMaxMarks(resolvedMax);
    setRows(nextRows);
  }, [sheetKey, selectedSubject, sectionStudents]);

  const updateRowField = (
    studentId: string,
    field: 'halfYearly' | 'annual' | 'ct' | 'remarks',
    value: string
  ) => {
    setRows(prev => {
      const current = prev[studentId] || {
        halfYearly: '',
        annual: '',
        ct: '',
        remarks: '',
      };

      const updated: StudentExcelMarkRow = {
        ...current,
        [field]: value,
        ...(field === 'remarks' ? { remarksEdited: true } : {}),
      };

      if (field !== 'remarks' && !updated.remarksEdited) {
        const calc = calculateNormalizedOutOf100(updated, maxMarks);
        updated.remarks =
          calc.totalOutOf100 !== null
            ? getGradeEvaluation(calc.totalOutOf100).defaultRemark
            : '';
      }

      return { ...prev, [studentId]: updated };
    });
  };

  const updateMaxMark = (exam: keyof ExamMaxMarks, rawVal: number) => {
    const safeVal = Number.isFinite(rawVal) && rawVal > 0 ? rawVal : 1;
    setMaxMarks(prev => ({ ...prev, [exam]: safeVal }));
  };

  const persistRows = async (targetStudentIds: string[], singleRowMode = false) => {
    if (targetStudentIds.length === 0) return;

    if (singleRowMode) setSavingRowId(targetStudentIds[0]);
    else setIsSavingAll(true);

    const timestamp = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    // 1. Update local Excel marks store
    let excelStore: Record<string, StoredExcelSubjectSheet> = {};
    let legacyStore: Record<string, any> = {};
    if (typeof window !== 'undefined') {
      try {
        excelStore = JSON.parse(localStorage.getItem(EXCEL_STORAGE_KEY) || '{}');
      } catch {
        excelStore = {};
      }
      try {
        legacyStore = JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY) || '{}');
      } catch {
        legacyStore = {};
      }
    }

    const existingRows = { ...(excelStore[sheetKey]?.rows || {}), ...rows };
    const hyScores: Record<string, number> = {};
    const anScores: Record<string, number> = {};
    const ctScores: Record<string, number> = {};
    const remarksMap: Record<string, string> = {};

    for (const sid of targetStudentIds) {
      const r = existingRows[sid] || { halfYearly: '', annual: '', ct: '', remarks: '' };
      const calc = calculateNormalizedOutOf100(r, maxMarks);
      const autoRemark =
        calc.totalOutOf100 !== null ? getGradeEvaluation(calc.totalOutOf100).defaultRemark : '';
      const finalRemark = r.remarks?.trim() || autoRemark;

      existingRows[sid] = {
        ...r,
        remarks: finalRemark,
        savedAt: timestamp,
      };
      remarksMap[sid] = finalRemark;

      if (String(r.halfYearly).trim() !== '' && !Number.isNaN(Number(r.halfYearly))) {
        hyScores[sid] = Math.min(Math.max(0, Number(r.halfYearly)), maxMarks.halfYearly);
      }
      if (String(r.annual).trim() !== '' && !Number.isNaN(Number(r.annual))) {
        anScores[sid] = Math.min(Math.max(0, Number(r.annual)), maxMarks.annual);
      }
      if (String(r.ct).trim() !== '' && !Number.isNaN(Number(r.ct))) {
        ctScores[sid] = Math.min(Math.max(0, Number(r.ct)), maxMarks.ct);
      }
    }

    excelStore[sheetKey] = {
      maxMarks,
      rows: existingRows,
    };
    setRows(existingRows);

    // Sync legacy store keys for /results page compatibility
    const syncLegacyKey = (examType: string, maxVal: number, scores: Record<string, number>) => {
      if (Object.keys(scores).length === 0) return;
      const legacyKey = `${classId}-${section}__${selectedSubject}__${examType}`;
      legacyStore[legacyKey] = {
        maxMarks: maxVal,
        scores: { ...(legacyStore[legacyKey]?.scores || {}), ...scores },
        savedAt: timestamp,
      };
    };
    syncLegacyKey('Half-Yearly', maxMarks.halfYearly, hyScores);
    syncLegacyKey('Annual', maxMarks.annual, anScores);
    syncLegacyKey('Class Test', maxMarks.ct, ctScores);

    if (typeof window !== 'undefined') {
      localStorage.setItem(EXCEL_STORAGE_KEY, JSON.stringify(excelStore));
      localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacyStore));
    }

    // 2. Persist each populated exam component to MongoDB backend
    const requests: Promise<any>[] = [];
    if (Object.keys(hyScores).length > 0) {
      requests.push(
        api.createResultSecure({
          class: classId,
          section,
          subject: selectedSubject,
          examType: 'Half-Yearly',
          maxMarks: maxMarks.halfYearly,
          scores: hyScores,
          remarks: remarksMap,
        })
      );
    }
    if (Object.keys(anScores).length > 0) {
      requests.push(
        api.createResultSecure({
          class: classId,
          section,
          subject: selectedSubject,
          examType: 'Annual',
          maxMarks: maxMarks.annual,
          scores: anScores,
          remarks: remarksMap,
        })
      );
    }
    if (Object.keys(ctScores).length > 0) {
      requests.push(
        api.createResultSecure({
          class: classId,
          section,
          subject: selectedSubject,
          examType: 'Class Test',
          maxMarks: maxMarks.ct,
          scores: ctScores,
          remarks: remarksMap,
        })
      );
    }

    const responses = await Promise.all(requests);
    const hardError = responses.find(r => !r.ok && !r.networkError);

    setSavingRowId(null);
    setIsSavingAll(false);

    if (hardError) {
      alert(hardError.message || 'Failed to save marks to database.');
      return;
    }

    if (singleRowMode) {
      const stu = sectionStudents.find(s => s.id === targetStudentIds[0]);
      onToast(`Saved ${selectedSubject} marks for ${stu?.name || targetStudentIds[0]}!`);
    } else {
      onToast(`Saved all ${selectedSubject} marks for Class ${classId}-${section}!`);
    }
  };

  const handlePrintMarks = () => {
    const printWin = window.open('', '_blank', 'width=1024,height=740');
    if (!printWin) {
      window.print();
      return;
    }

    const todayStr = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const tableRows = sectionStudents
      .map(st => {
        const row = rows[st.id] || { halfYearly: '', annual: '', ct: '', remarks: '' };
        const calc = calculateNormalizedOutOf100(row, maxMarks);
        const evalRes = calc.totalOutOf100 !== null ? getGradeEvaluation(calc.totalOutOf100) : null;
        const remarkText = row.remarks?.trim() || evalRes?.defaultRemark || '-';
        return `
          <tr>
            <td class="mono">${st.roll}</td>
            <td><strong>${st.name}</strong></td>
            <td class="num">${row.halfYearly !== '' ? row.halfYearly : '-'}</td>
            <td class="num">${row.annual !== '' ? row.annual : '-'}</td>
            <td class="num">${row.ct !== '' ? row.ct : '-'}</td>
            <td class="num"><strong>${calc.totalOutOf100 !== null ? `${calc.totalOutOf100.toFixed(2)} / 100` : '-'}</strong></td>
            <td class="center"><strong>${evalRes ? evalRes.grade : '-'}</strong></td>
            <td class="center mono">${evalRes ? evalRes.point : '-'}</td>
            <td>${remarkText}</td>
          </tr>
        `;
      })
      .join('');

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Bornomala Ideal School — Marks Sheet (Class ${classId}-${section})</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 28px; color: #0f172a; max-width: 980px; margin: 0 auto; }
          .header { text-align: center; border-bottom: 3px solid #1e3a8a; padding-bottom: 12px; margin-bottom: 16px; }
          .header h1 { margin: 0; font-size: 20px; color: #0f2e5a; }
          .header p { margin: 4px 0 0; font-size: 12px; color: #475569; }
          .meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 14px; font-size: 12px; margin-bottom: 16px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th, td { border: 1px solid #94a3b8; padding: 7px 9px; text-align: left; }
          th { background: #e2e8f0; color: #0f172a; font-weight: 700; }
          .num { text-align: right; font-family: monospace; }
          .center { text-align: center; }
          .mono { font-family: monospace; }
          .footer { margin-top: 44px; display: flex; justify-content: space-between; font-size: 12px; color: #475569; }
          .sig { border-top: 1px solid #64748b; padding-top: 6px; width: 200px; text-align: center; }
          @media print { body { padding: 10px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Bornomala Ideal School (বর্ণমালা আইডিয়াল স্কুল)</h1>
          <p>Mehedibag, Gonjopara Road, Khagrachari Sadar &bull; EIIN: 0 &bull; Code: 0 &bull; Official Academic Marks Sheet</p>
        </div>
        <div class="meta">
          <div><strong>Class:</strong> Class ${classId} - Section ${section}</div>
          <div><strong>Subject:</strong> ${selectedSubject}</div>
          <div><strong>Max Scale:</strong> Half-Yearly (${maxMarks.halfYearly}) &bull; Annual (${maxMarks.annual}) &bull; CT (${maxMarks.ct}) &rarr; Normalized /100</div>
          <div><strong>Teacher:</strong> ${teacher.name}</div>
          <div><strong>Date:</strong> ${todayStr}</div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Roll</th>
              <th>Student Name</th>
              <th class="num">Half Yearly (/${maxMarks.halfYearly})</th>
              <th class="num">Annual (/${maxMarks.annual})</th>
              <th class="num">CT (/${maxMarks.ct})</th>
              <th class="num">Total (/100)</th>
              <th class="center">Letter Grade</th>
              <th class="center">Grade Point</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows || '<tr><td colspan="9" class="center">No students found.</td></tr>'}
          </tbody>
        </table>
        <div class="footer">
          <div class="sig">Subject Teacher (${teacher.name})</div>
          <div class="sig">Exam Controller / Principal</div>
        </div>
        <script>window.onload = function() { window.focus(); window.print(); };</script>
      </body>
      </html>
    `);
    printWin.document.close();
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Header Bar */}
      <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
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
              Marks Entry Sheet — Class {classId} (Section {section})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Excel-style gradebook • Float marks allowed • Total automatically normalized out of 100
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5">
            <label htmlFor="marks-subject-select" className="text-xs font-semibold text-slate-500">
              Subject:
            </label>
            <select
              id="marks-subject-select"
              value={selectedSubject}
              onChange={e => setSelectedSubject(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-100 outline-none"
            >
              {subjectOptions.map(sub => (
                <option key={sub} value={sub} className="bg-white dark:bg-slate-900">
                  {sub}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => persistRows(sectionStudents.map(s => s.id), false)}
            disabled={isSavingAll || sectionStudents.length === 0}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold shadow-md inline-flex items-center gap-1.5 transition"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isSavingAll ? 'Saving All...' : 'Save All Marks'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrintMarks}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm inline-flex items-center gap-1.5 transition"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Marks</span>
          </button>

          <button
            type="button"
            onClick={onBack}
            aria-label="Close Marks Entry view"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Flexible Max Marks Selector Bar (Teacher chooses out of 20 / 50 / 100 / 200 / any custom value) */}
      <div className="px-5 sm:px-6 py-4 bg-indigo-50/60 dark:bg-indigo-950/20 border-b border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-indigo-800 dark:text-indigo-300">
          <Sliders className="w-4 h-4" aria-hidden="true" />
          <span>Full Marks Configuration (Select preset or type any custom full mark — Total always converts to /100)</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              { key: 'halfYearly', label: 'Half Yearly Full Mark' },
              { key: 'annual', label: 'Annual Full Mark' },
              { key: 'ct', label: 'CT Full Mark' },
            ] as const
          ).map(item => (
            <div
              key={item.key}
              className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs"
            >
              <label htmlFor={`max-${item.key}`} className="font-bold text-slate-700 dark:text-slate-200">
                {item.label}:
              </label>
              <div className="flex items-center gap-1.5 flex-wrap">
                {MAX_MARK_PRESETS.map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => updateMaxMark(item.key, preset)}
                    className={`px-2 py-1 rounded-lg font-mono text-[11px] font-bold transition ${
                      maxMarks[item.key] === preset
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
                <input
                  id={`max-${item.key}`}
                  type="number"
                  min={1}
                  step="any"
                  value={maxMarks[item.key]}
                  onChange={e => updateMaxMark(item.key, Number(e.target.value))}
                  aria-label={`${item.label} custom value`}
                  className="w-16 px-2 py-1 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50/40 dark:bg-slate-800 font-mono font-bold text-center text-indigo-700 dark:text-indigo-300 outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Excel-Style Spreadsheet Table */}
      <div className="p-4 sm:p-6">
        <div
          tabIndex={0}
          role="region"
          aria-label={`Marks entry Excel sheet for Class ${classId} Section ${section}`}
          className="overflow-x-auto max-h-[68vh] rounded-xl border border-slate-300 dark:border-slate-700 shadow-inner"
        >
          <table className="w-full border-collapse text-xs min-w-[1040px]">
            <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
              <tr>
                <th scope="col" className="border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-center w-16 font-bold">
                  Roll
                </th>
                <th scope="col" className="border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-left min-w-[180px] font-bold">
                  Name
                </th>
                <th scope="col" className="border border-slate-300 dark:border-slate-700 px-2.5 py-2.5 text-center w-32 font-bold">
                  Half Yearly
                  <span className="block text-[10px] font-mono font-normal text-slate-500">
                    (/{maxMarks.halfYearly})
                  </span>
                </th>
                <th scope="col" className="border border-slate-300 dark:border-slate-700 px-2.5 py-2.5 text-center w-32 font-bold">
                  Annual
                  <span className="block text-[10px] font-mono font-normal text-slate-500">
                    (/{maxMarks.annual})
                  </span>
                </th>
                <th scope="col" className="border border-slate-300 dark:border-slate-700 px-2.5 py-2.5 text-center w-28 font-bold">
                  CT
                  <span className="block text-[10px] font-mono font-normal text-slate-500">
                    (/{maxMarks.ct})
                  </span>
                </th>
                <th scope="col" className="border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-center w-32 font-bold bg-indigo-50/70 dark:bg-indigo-950/40">
                  Total Mark
                  <span className="block text-[10px] font-mono font-normal text-indigo-600 dark:text-indigo-400">
                    (Out of 100)
                  </span>
                </th>
                <th scope="col" className="border border-slate-300 dark:border-slate-700 px-2.5 py-2.5 text-center w-24 font-bold">
                  Letter Grade
                </th>
                <th scope="col" className="border border-slate-300 dark:border-slate-700 px-2.5 py-2.5 text-center w-24 font-bold">
                  Grade Point
                </th>
                <th scope="col" className="border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-left min-w-[160px] font-bold">
                  Remarks
                </th>
                <th scope="col" className="border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-center w-28 font-bold">
                  Save Mark
                </th>
              </tr>
            </thead>
            <tbody>
              {sectionStudents.length === 0 ? (
                <tr>
                  <td colSpan={10} className="border border-slate-300 dark:border-slate-700 px-4 py-12 text-center text-slate-400">
                    No students enrolled in Class {classId} - Section {section}.
                  </td>
                </tr>
              ) : (
                sectionStudents.map((st, idx) => {
                  const row = rows[st.id] || {
                    halfYearly: '',
                    annual: '',
                    ct: '',
                    remarks: '',
                  };
                  const calc = calculateNormalizedOutOf100(row, maxMarks);
                  const evalRes =
                    calc.totalOutOf100 !== null ? getGradeEvaluation(calc.totalOutOf100) : null;
                  const remarkVal = row.remarksEdited
                    ? row.remarks
                    : row.remarks || evalRes?.defaultRemark || '';

                  return (
                    <tr
                      key={st.id}
                      className={`${
                        idx % 2 === 0
                          ? 'bg-white dark:bg-slate-900'
                          : 'bg-slate-50/70 dark:bg-slate-800/30'
                      } hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20`}
                    >
                      <td className="border border-slate-300 dark:border-slate-700 px-3 py-2 text-center font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {st.roll}
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 px-3 py-2">
                        <div className="font-bold text-slate-800 dark:text-slate-100">{st.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">{st.id}</div>
                      </td>

                      {/* Half Yearly float */}
                      <td className="border border-slate-300 dark:border-slate-700 p-1">
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          max={maxMarks.halfYearly}
                          placeholder="0.0"
                          aria-label={`Half Yearly marks for ${st.name}`}
                          value={row.halfYearly}
                          onChange={e => updateRowField(st.id, 'halfYearly', e.target.value)}
                          className="w-full px-2 py-2 bg-transparent hover:bg-white dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 rounded font-mono font-bold text-center outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </td>

                      {/* Annual float */}
                      <td className="border border-slate-300 dark:border-slate-700 p-1">
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          max={maxMarks.annual}
                          placeholder="0.0"
                          aria-label={`Annual marks for ${st.name}`}
                          value={row.annual}
                          onChange={e => updateRowField(st.id, 'annual', e.target.value)}
                          className="w-full px-2 py-2 bg-transparent hover:bg-white dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 rounded font-mono font-bold text-center outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </td>

                      {/* CT float */}
                      <td className="border border-slate-300 dark:border-slate-700 p-1">
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          max={maxMarks.ct}
                          placeholder="0.0"
                          aria-label={`CT marks for ${st.name}`}
                          value={row.ct}
                          onChange={e => updateRowField(st.id, 'ct', e.target.value)}
                          className="w-full px-2 py-2 bg-transparent hover:bg-white dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 rounded font-mono font-bold text-center outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </td>

                      {/* Total / 100 */}
                      <td className="border border-slate-300 dark:border-slate-700 px-3 py-2 text-center font-mono font-extrabold bg-indigo-50/40 dark:bg-indigo-950/20 text-slate-900 dark:text-slate-100">
                        {calc.totalOutOf100 !== null ? `${calc.totalOutOf100.toFixed(2)} / 100` : '—'}
                      </td>

                      {/* Letter Grade */}
                      <td className="border border-slate-300 dark:border-slate-700 px-2 py-2 text-center">
                        {evalRes ? (
                          <span className={`inline-block px-2.5 py-0.5 rounded-md border font-bold ${evalRes.badgeClass}`}>
                            {evalRes.grade}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Grade Point */}
                      <td className="border border-slate-300 dark:border-slate-700 px-2 py-2 text-center font-mono font-bold text-slate-700 dark:text-slate-200">
                        {evalRes ? evalRes.point : '—'}
                      </td>

                      {/* Remarks (editable) */}
                      <td className="border border-slate-300 dark:border-slate-700 p-1">
                        <input
                          type="text"
                          placeholder="Auto / custom remark"
                          aria-label={`Remarks for ${st.name}`}
                          value={remarkVal}
                          onChange={e => updateRowField(st.id, 'remarks', e.target.value)}
                          className="w-full px-2 py-2 bg-transparent hover:bg-white dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 rounded text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </td>

                      {/* Per-row Save Mark */}
                      <td className="border border-slate-300 dark:border-slate-700 px-2 py-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => persistRows([st.id], true)}
                          disabled={savingRowId === st.id || !calc.hasAny}
                          className={`min-h-[34px] px-3 py-1 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 transition ${
                            row.savedAt
                              ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white'
                          }`}
                        >
                          {row.savedAt ? <Check className="w-3 h-3" aria-hidden="true" /> : <Save className="w-3 h-3" aria-hidden="true" />}
                          <span>{savingRowId === st.id ? 'Saving...' : row.savedAt ? 'Saved' : 'Save'}</span>
                        </button>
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
