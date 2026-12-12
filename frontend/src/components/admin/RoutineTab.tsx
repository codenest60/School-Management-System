'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar, Plus, Trash2, Edit3, Save, User, Clock, CheckCircle,
  AlertTriangle, Printer, Users
} from 'lucide-react';
import {
  api, getClassDisplayName, INITIAL_SUBJECTS, RoutinePeriod, RoutineSlot, getSubjectsForClass
} from '@/lib/api';
import AppDialog from '@/components/shared/AppDialog';
import { useHistoryBackClose } from '@/lib/useUrlTab';

function normalizeTeacherKey(raw?: string | null): string {
  return String(raw || '')
    .trim()
    .replace(/^(mr\.|mrs\.|ms\.|md\.|dr\.|prof\.)\s+/i, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

interface RoutineTabProps {
  routines: Record<string, RoutinePeriod[]>;
  setRoutines: React.Dispatch<React.SetStateAction<Record<string, RoutinePeriod[]>>>;
  classes: any[];
  teachers: any[];
  subjects?: any[];
}

const DAYS: { key: keyof Omit<RoutinePeriod, 'period' | 'time'>; label: string }[] = [
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' }
];

const DEFAULT_SLOT: RoutineSlot = { subject: 'Free / Study', teacher: '' };

const createDefaultPeriods = (): RoutinePeriod[] => [
  { period: 1, time: '8:00 - 8:45', sat: { ...DEFAULT_SLOT }, sun: { ...DEFAULT_SLOT }, mon: { ...DEFAULT_SLOT }, tue: { ...DEFAULT_SLOT }, wed: { ...DEFAULT_SLOT }, thu: { ...DEFAULT_SLOT } },
  { period: 2, time: '8:45 - 9:30', sat: { ...DEFAULT_SLOT }, sun: { ...DEFAULT_SLOT }, mon: { ...DEFAULT_SLOT }, tue: { ...DEFAULT_SLOT }, wed: { ...DEFAULT_SLOT }, thu: { ...DEFAULT_SLOT } },
  { period: 3, time: '9:30 - 10:15', sat: { ...DEFAULT_SLOT }, sun: { ...DEFAULT_SLOT }, mon: { ...DEFAULT_SLOT }, tue: { ...DEFAULT_SLOT }, wed: { ...DEFAULT_SLOT }, thu: { ...DEFAULT_SLOT } },
  { period: 4, time: '10:30 - 11:15', sat: { ...DEFAULT_SLOT }, sun: { ...DEFAULT_SLOT }, mon: { ...DEFAULT_SLOT }, tue: { ...DEFAULT_SLOT }, wed: { ...DEFAULT_SLOT }, thu: { ...DEFAULT_SLOT } },
  { period: 5, time: '11:15 - 12:00', sat: { ...DEFAULT_SLOT }, sun: { ...DEFAULT_SLOT }, mon: { ...DEFAULT_SLOT }, tue: { ...DEFAULT_SLOT }, wed: { ...DEFAULT_SLOT }, thu: { ...DEFAULT_SLOT } }
];

export default function RoutineTab({
  routines,
  setRoutines,
  classes,
  teachers,
  subjects = INITIAL_SUBJECTS,
}: RoutineTabProps) {
  const [viewMode, setViewMode] = useState<'class' | 'teacher'>('class');
  const [selectedClassId, setSelectedClassId] = useState<string>(() =>
    String(classes[0]?.classId || '10')
  );
  const activeClassObj =
    classes.find(c => String(c.classId) === String(selectedClassId)) || classes[0];
  const activeClassId = String(activeClassObj?.classId ?? selectedClassId);
  const activeClassName = activeClassObj?.name || getClassDisplayName(classes, activeClassId);
  const availableSections: string[] = activeClassObj?.sections?.length ? activeClassObj.sections : ['A'];

  const [selectedSection, setSelectedSection] = useState<string>('A');
  const effectiveSection = availableSections.includes(selectedSection) ? selectedSection : availableSections[0];
  const routineKey = `${activeClassId}-${effectiveSection}`;

  const periods: RoutinePeriod[] = routines[routineKey] || createDefaultPeriods();

  const formatRoutineKeyLabel = (rKey: string) => {
    const [cId, sec] = rKey.split('-');
    const cName = getClassDisplayName(classes, cId);
    return sec ? `${cName} (${sec})` : cName;
  };

  // Configured subjects for the active class
  const classSubjectOptions = useMemo(() => {
    const configured = getSubjectsForClass(subjects, activeClassId);
    const seen = new Set(configured.map(s => s.toLowerCase()));
    const extras: string[] = [];
    for (const p of periods) {
      for (const d of DAYS) {
        const slot = p[d.key] as any;
        const subj = (typeof slot === 'string' ? slot : slot?.subject || '').trim();
        if (subj && subj !== 'Free / Study' && subj !== '-' && !seen.has(subj.toLowerCase())) {
          seen.add(subj.toLowerCase());
          extras.push(subj);
        }
      }
    }
    return [...configured, ...extras];
  }, [subjects, activeClassId, periods]);

  const [editingTimeIdx, setEditingTimeIdx] = useState<number | null>(null);
  const [editingTimeVal, setEditingTimeVal] = useState<string>('');

  // Available teacher options (directory teachers + any additional names used in routines)
  const teacherOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of teachers) {
      if (t?.name) map.set(normalizeTeacherKey(t.name), t.name);
    }
    for (const pList of Object.values(routines || {})) {
      if (!Array.isArray(pList)) continue;
      for (const p of pList) {
        for (const d of DAYS) {
          const slot = p[d.key] as any;
          const tName = typeof slot === 'string' ? '' : slot?.teacher;
          if (tName && !map.has(normalizeTeacherKey(tName))) {
            map.set(normalizeTeacherKey(tName), tName);
          }
        }
      }
    }
    return Array.from(map.values());
  }, [teachers, routines]);

  const [selectedTeacherName, setSelectedTeacherName] = useState<string>('');
  const activeTeacherName = selectedTeacherName || teacherOptions[0] || '';

  const teacherScheduleRows = useMemo(() => {
    if (!activeTeacherName) return [];
    const targetNorm = normalizeTeacherKey(activeTeacherName);
    const periodMap = new Map<
      number,
      {
        period: number;
        time: string;
        slots: Record<string, { subject: string; classId: string; section: string; room: string }[]>;
      }
    >();

    for (const [rKey, periodList] of Object.entries(routines || {})) {
      if (!Array.isArray(periodList)) continue;
      const [cId, sec = 'A'] = rKey.split('-');
      const clsObj = classes.find(c => String(c.classId) === String(cId));
      const room = clsObj?.room || `Room ${cId}01`;

      for (const p of periodList) {
        if (!periodMap.has(p.period)) {
          periodMap.set(p.period, {
            period: p.period,
            time: p.time,
            slots: { sat: [], sun: [], mon: [], tue: [], wed: [], thu: [] },
          });
        }
        const entry = periodMap.get(p.period)!;
        for (const d of DAYS) {
          const slot = p[d.key] as any;
          const slotTeacher = typeof slot === 'string' ? '' : slot?.teacher || '';
          const slotSubject = typeof slot === 'string' ? slot : slot?.subject || '';
          if (
            slotTeacher &&
            normalizeTeacherKey(slotTeacher) === targetNorm &&
            slotSubject &&
            slotSubject !== 'Free / Study'
          ) {
            entry.slots[d.key].push({
              subject: slotSubject,
              classId: String(cId),
              section: String(sec),
              room,
            });
          }
        }
      }
    }

    return Array.from(periodMap.values()).sort((a, b) => a.period - b.period);
  }, [activeTeacherName, routines, classes]);

  const teacherTotalWeeklyClasses = useMemo(() => {
    let total = 0;
    for (const row of teacherScheduleRows) {
      for (const d of DAYS) total += row.slots[d.key].length;
    }
    return total;
  }, [teacherScheduleRows]);

  const [editingSlot, setEditingSlot] = useState<{
    periodIndex: number;
    dayKey: keyof Omit<RoutinePeriod, 'period' | 'time'>;
    dayLabel: string;
    subject: string;
    teacher: string;
    time: string;
    applyAllDays?: boolean;
  } | null>(null);

  useHistoryBackClose(Boolean(editingSlot), () => setEditingSlot(null), 'routine-slot-editor');

  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // Lookup helper: find if a teacher is busy in another class/section on given period number & dayKey
  const getTeacherConflicts = (teacherName: string, periodNumber: number, dayKey: keyof Omit<RoutinePeriod, 'period' | 'time'>) => {
    const targetNorm = normalizeTeacherKey(teacherName);
    if (!targetNorm) return [];
    const conflicts: { key: string; subject: string }[] = [];
    for (const [rKey, periodList] of Object.entries(routines || {})) {
      if (rKey === routineKey || !Array.isArray(periodList)) continue;
      const matchPeriod = periodList.find(p => Number(p.period) === Number(periodNumber));
      if (!matchPeriod) continue;
      const slot = matchPeriod[dayKey] as any;
      const tName = typeof slot === 'string' ? '' : slot?.teacher || '';
      const subj = typeof slot === 'string' ? slot : slot?.subject || '';
      if (tName && normalizeTeacherKey(tName) === targetNorm && subj && subj !== 'Free / Study') {
        conflicts.push({ key: rKey, subject: subj });
      }
    }
    return conflicts;
  };

  // Teachers matching the currently edited subject first
  const sortedTeachersForModal = useMemo(() => {
    if (!editingSlot) return { matched: [], others: teachers };
    const subjLower = editingSlot.subject.trim().toLowerCase();
    if (!subjLower || subjLower === 'free / study') {
      return { matched: [], others: teachers };
    }
    const matched: any[] = [];
    const others: any[] = [];
    for (const t of teachers) {
      const tSubjs = Array.isArray(t.subjects)
        ? t.subjects.map((s: any) => String(s).toLowerCase())
        : String(t.subject || '')
            .split(/[,;&/]+/)
            .map(s => s.trim().toLowerCase())
            .filter(Boolean);
      const isMatch = tSubjs.some(
        (ts: string) => ts === subjLower || ts.includes(subjLower) || subjLower.includes(ts)
      );
      if (isMatch) matched.push(t);
      else others.push(t);
    }
    return { matched, others };
  }, [editingSlot, teachers]);

  const activeSlotConflicts = useMemo(() => {
    if (!editingSlot || !editingSlot.teacher.trim() || editingSlot.subject === 'Free / Study') return [];
    const periodNumber = periods[editingSlot.periodIndex]?.period ?? editingSlot.periodIndex + 1;
    if (editingSlot.applyAllDays) {
      const all: string[] = [];
      for (const d of DAYS) {
        const c = getTeacherConflicts(editingSlot.teacher, periodNumber, d.key);
        c.forEach(item => all.push(`${d.label}: ${formatRoutineKeyLabel(item.key)} (${item.subject})`));
      }
      return all;
    }
    return getTeacherConflicts(editingSlot.teacher, periodNumber, editingSlot.dayKey).map(
      item => `${formatRoutineKeyLabel(item.key)} (${item.subject})`
    );
  }, [editingSlot, periods, routines, routineKey, classes]);

  const persistRoutine = async (nextPeriods: RoutinePeriod[]) => {
    const res = await api.saveRoutineSecure(routineKey, nextPeriods);
    if (!res.ok && !res.networkError) {
      alert(res.message || 'Failed to save routine to MongoDB.');
      return;
    }
    const savedPeriods = res.ok && Array.isArray(res.data) ? res.data : nextPeriods;
    const nextRoutines = { ...routines, [routineKey]: savedPeriods };
    setRoutines(nextRoutines);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_routines', JSON.stringify(nextRoutines));
    }
    setSavedBanner(`Routine saved to MongoDB for ${activeClassName} (Section ${effectiveSection})`);
    setTimeout(() => setSavedBanner(null), 2500);
  };

  const openSlotEditor = (
    periodIndex: number,
    dayKey: keyof Omit<RoutinePeriod, 'period' | 'time'>,
    dayLabel: string
  ) => {
    const p = periods[periodIndex];
    const currentVal = p[dayKey] as any;
    const subject = typeof currentVal === 'string' ? currentVal : currentVal?.subject || '';
    const teacher = typeof currentVal === 'string' ? '' : currentVal?.teacher || '';
    setEditingSlot({
      periodIndex,
      dayKey,
      dayLabel,
      subject: subject || classSubjectOptions[0] || 'Free / Study',
      teacher,
      time: p.time,
      applyAllDays: false,
    });
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;

    const cleanSlot: RoutineSlot = {
      subject: editingSlot.subject.trim() || 'Free / Study',
      teacher: editingSlot.subject.trim() === 'Free / Study' ? '' : editingSlot.teacher.trim(),
    };

    const nextPeriods = periods.map((p, idx) => {
      if (idx !== editingSlot.periodIndex) return p;
      if (editingSlot.applyAllDays) {
        return {
          ...p,
          time: editingSlot.time,
          sat: { ...cleanSlot },
          sun: { ...cleanSlot },
          mon: { ...cleanSlot },
          tue: { ...cleanSlot },
          wed: { ...cleanSlot },
          thu: { ...cleanSlot },
        };
      }
      return {
        ...p,
        time: editingSlot.time,
        [editingSlot.dayKey]: cleanSlot,
      };
    });

    persistRoutine(nextPeriods);
    setEditingSlot(null);
  };

  const saveInlineTime = (idx: number) => {
    const trimmed = editingTimeVal.trim();
    setEditingTimeIdx(null);
    if (!trimmed || trimmed === periods[idx]?.time) return;
    const nextPeriods = periods.map((p, i) => (i === idx ? { ...p, time: trimmed } : p));
    persistRoutine(nextPeriods);
  };

  const handleAddPeriod = () => {
    const nextNum = periods.length + 1;
    const newPeriod: RoutinePeriod = {
      period: nextNum,
      time: '1:30 - 2:15',
      sat: { ...DEFAULT_SLOT },
      sun: { ...DEFAULT_SLOT },
      mon: { ...DEFAULT_SLOT },
      tue: { ...DEFAULT_SLOT },
      wed: { ...DEFAULT_SLOT },
      thu: { ...DEFAULT_SLOT }
    };
    persistRoutine([...periods, newPeriod]);
  };

  const handleRemovePeriod = (index: number) => {
    const filtered = periods
      .filter((_, idx) => idx !== index)
      .map((p, idx) => ({ ...p, period: idx + 1 }));
    persistRoutine(filtered);
  };

  const getSlotDisplay = (slot: any): RoutineSlot => {
    if (!slot) return { subject: '-', teacher: '' };
    if (typeof slot === 'string') return { subject: slot, teacher: '' };
    return { subject: slot.subject || '-', teacher: slot.teacher || '' };
  };

  return (
    <div className="space-y-4">
      {/* Header & Colored Action Boxes */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center shrink-0">
              <Calendar size={20} />
            </div>
            <div>
              <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">
                {viewMode === 'class'
                  ? 'Student Class Routine Builder'
                  : `Teacher Schedule View — ${activeTeacherName || 'Select Teacher'}`}
              </h3>
              <p className="text-xs text-gray-400">
                {viewMode === 'class'
                  ? 'Select any class box below and click a cell to assign Subject & Teacher'
                  : 'Inspect all assigned periods & classes for a specific teacher across the week'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {viewMode === 'class' ? (
              <>
                <button
                  type="button"
                  onClick={handleAddPeriod}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus size={15} />
                  <span>Add Period</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode('teacher')}
                  className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm transition"
                >
                  <Users size={15} />
                  <span>View by Teacher</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm transition"
                  title="Print Routine"
                >
                  <Printer size={15} />
                  <span>Print</span>
                </button>
              </>
            ) : (
              <>
                <select
                  value={activeTeacherName}
                  onChange={e => setSelectedTeacherName(e.target.value)}
                  aria-label="Select teacher schedule"
                  className="border border-amber-300 dark:border-slate-700 bg-amber-50/70 dark:bg-slate-800 rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-amber-800 dark:text-amber-300 outline-none"
                >
                  {teacherOptions.map(name => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setViewMode('class')}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm transition"
                >
                  <Calendar size={15} />
                  <span>By Class</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm transition"
                  title="Print Routine"
                >
                  <Printer size={15} />
                  <span>Print</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Simple Class Boxes Selector */}
        {viewMode === 'class' && (
          <div className="pt-3 border-t border-gray-100 dark:border-slate-800 space-y-2.5">
            <div className="flex flex-wrap gap-2">
              {classes.map(c => {
                const isSelected = String(c.classId) === activeClassId;
                const secCount = Array.isArray(c.sections) && c.sections.length > 0 ? c.sections.length : 1;
                return (
                  <button
                    key={c.classId}
                    type="button"
                    onClick={() => setSelectedClassId(String(c.classId))}
                    className={`px-3.5 py-2 rounded-2xl border text-left transition min-w-[92px] ${
                      isSelected
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-600/20'
                        : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-300 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/30'
                    }`}
                  >
                    <span className="block text-xs sm:text-sm font-extrabold leading-tight">
                      {c.name}
                    </span>
                    <span
                      className={`block text-[10px] mt-0.5 ${
                        isSelected ? 'text-indigo-100' : 'text-slate-400'
                      }`}
                    >
                      {c.room || `${secCount} Sec`}
                    </span>
                  </button>
                );
              })}
            </div>

            {availableSections.length > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Section:</span>
                {availableSections.map(sec => {
                  const isActiveSec = sec === effectiveSection;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setSelectedSection(sec)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold border transition ${
                        isActiveSec
                          ? 'bg-teal-600 border-teal-600 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-400'
                      }`}
                    >
                      Section {sec}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {savedBanner && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle size={15} />
          <span>{savedBanner}</span>
        </div>
      )}

      {viewMode === 'teacher' ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 bg-indigo-50/60 dark:bg-indigo-950/20 border-b border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-indigo-700 dark:text-indigo-300">
              Weekly Teaching Schedule: {activeTeacherName}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 font-bold text-slate-600 dark:text-slate-300 shadow-xs">
              {teacherTotalWeeklyClasses} Classes / Week
            </span>
          </div>

          <div tabIndex={0} role="region" aria-label="Teacher Weekly Routine" className="responsive-table-wrap">
            <table className="responsive-stack-table w-full text-xs min-w-[900px]">
              <thead>
                <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                  <th scope="col" className="text-left px-4 py-3 font-semibold w-28">Day</th>
                  {teacherScheduleRows.map(row => (
                    <th scope="col" key={row.period} className="text-left px-3 py-3 font-semibold min-w-[140px]">
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1 whitespace-nowrap">
                        <Clock size={11} /> {row.time}
                      </span>
                      <span className="block text-[10px] font-semibold text-gray-400 mt-0.5">
                        Period {row.period}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {teacherScheduleRows.length === 0 ? (
                  <tr>
                    <td colSpan={teacherScheduleRows.length + 1} className="py-10 text-center text-gray-400">
                      No routine periods found for this teacher yet.
                    </td>
                  </tr>
                ) : (
                  DAYS.map(d => (
                    <tr key={d.key} className="hover:bg-gray-50/30 dark:hover:bg-slate-800/20">
                      <td data-label="Day" className="px-4 py-3 align-middle font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        {d.label}
                      </td>
                      {teacherScheduleRows.map(row => {
                        const cellList = row.slots[d.key] || [];
                        return (
                          <td
                            key={row.period}
                            data-label={`P-${row.period} (${row.time})`}
                            className="stack-cell px-2 py-2 align-top"
                          >
                            {cellList.length === 0 ? (
                              <div className="p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 text-[11px] text-slate-400 italic">
                                Free Period
                              </div>
                            ) : (
                              <div className="space-y-1.5">
                                {cellList.map((item, idx) => (
                                  <div
                                    key={`${item.classId}-${item.section}-${idx}`}
                                    className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800"
                                  >
                                    <div className="font-bold text-indigo-900 dark:text-indigo-200">
                                      {item.subject}
                                    </div>
                                    <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">
                                      {getClassDisplayName(classes, item.classId)} - Sec {item.section} &bull; {item.room}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Interactive Class Routine Matrix */
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50 dark:bg-slate-800/60 border-b border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-indigo-700 dark:text-indigo-400">
              Active Schedule: {activeClassName} - Section {effectiveSection}
            </span>
            <span className="text-gray-400">
              &bull; Room: {activeClassObj?.room || 'Assigned Room'} &bull; {periods.length} Periods
            </span>
          </div>
        </div>

        <div tabIndex={0} role="region" aria-label="Weekly Routine Matrix" className="responsive-table-wrap">
          <table className="responsive-stack-table w-full text-xs min-w-[900px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                <th className="text-left px-4 py-3 font-semibold w-28">Day</th>
                {periods.map((p, idx) => (
                  <th key={p.period} className="text-left px-3 py-2.5 font-semibold min-w-[140px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">P-{p.period}</span>
                      <button
                        type="button"
                        onClick={() => handleRemovePeriod(idx)}
                        className="p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 text-red-500 transition"
                        aria-label={`Remove Period ${p.period}`}
                        title="Remove Period"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    {editingTimeIdx === idx ? (
                      <input
                        autoFocus
                        value={editingTimeVal}
                        onChange={e => setEditingTimeVal(e.target.value)}
                        onBlur={() => saveInlineTime(idx)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') saveInlineTime(idx);
                          if (e.key === 'Escape') setEditingTimeIdx(null);
                        }}
                        className="mt-1 w-28 px-1.5 py-0.5 rounded border border-indigo-400 text-[11px] font-mono bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTimeIdx(idx);
                          setEditingTimeVal(p.time);
                        }}
                        title="Click to edit period time"
                        className="text-[11px] font-mono text-gray-500 dark:text-slate-400 hover:text-indigo-600 flex items-center gap-1 mt-0.5 group/time whitespace-nowrap"
                      >
                        <Clock size={10} />
                        <span>{p.time}</span>
                        <Edit3 size={9} className="opacity-0 group-hover/time:opacity-100" />
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {DAYS.map(d => (
                <tr key={d.key} className="hover:bg-gray-50/30 dark:hover:bg-slate-800/20">
                  <td data-label="Day" className="px-4 py-3 align-middle font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                    {d.label}
                  </td>

                  {periods.map((p, idx) => {
                    const slot = getSlotDisplay(p[d.key]);
                    const isFree = !slot.subject || slot.subject === 'Free / Study' || slot.subject === '-';
                    const conflicts = !isFree && slot.teacher ? getTeacherConflicts(slot.teacher, p.period, d.key) : [];
                    return (
                      <td key={p.period} data-label={`P-${p.period} (${p.time})`} className="px-2 py-2 align-top stack-cell">
                        <button
                          onClick={() => openSlotEditor(idx, d.key, d.label)}
                          className={`w-full text-left p-2.5 rounded-xl border transition group ${
                            conflicts.length > 0
                              ? 'border-red-300 bg-red-50/50 dark:border-red-800 dark:bg-red-950/30 hover:border-red-400'
                              : isFree
                              ? 'border-dashed border-gray-200 dark:border-slate-700 bg-slate-50/40 dark:bg-slate-800/30 hover:border-indigo-300'
                              : 'border-gray-100 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span className={`font-bold leading-tight ${isFree ? 'text-gray-400 italic font-medium' : 'text-gray-800 dark:text-slate-100'}`}>
                              {slot.subject}
                            </span>
                            <Edit3
                              size={11}
                              className="text-gray-300 group-hover:text-indigo-500 shrink-0 mt-0.5"
                            />
                          </div>
                          {!isFree && slot.teacher ? (
                            <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold">
                              <User size={10} className="shrink-0" />
                              <span className="truncate max-w-[140px]">{slot.teacher}</span>
                            </div>
                          ) : !isFree ? (
                            <div className="mt-1 text-[10px] text-amber-600 dark:text-amber-400 italic">
                              + Set Teacher
                            </div>
                          ) : null}
                          {conflicts.length > 0 && (
                            <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-red-600 dark:text-red-400">
                              <AlertTriangle size={10} className="shrink-0" />
                              <span className="truncate">Busy: {formatRoutineKeyLabel(conflicts[0].key)}</span>
                            </div>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>
      )}

      {/* Slot Editor Modal (Close via X/Cancel only) */}
      <AppDialog
        open={Boolean(editingSlot)}
        onClose={() => setEditingSlot(null)}
        titleId="routine-slot-editor-title"
        title={editingSlot ? `Set Routine Slot — ${editingSlot.dayLabel}` : 'Set Routine Slot'}
        subtitle={
          editingSlot
            ? `Class ${selectedClassId} (${effectiveSection}) • Period ${editingSlot.periodIndex + 1}`
            : ''
        }
        maxWidthClass="max-w-md"
        allowBackdropClose={false}
        headerClassName="bg-indigo-700 text-white"
      >
        {editingSlot && (
          <form onSubmit={handleSaveSlot} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="text-xs text-gray-500 block mb-1">Period Time</label>
                <input
                  required
                  value={editingSlot.time}
                  onChange={e => setEditingSlot({ ...editingSlot, time: e.target.value })}
                  className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none font-mono"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 block mb-1">Subject (Class {selectedClassId}) *</label>
                <select
                  required
                  value={editingSlot.subject}
                  onChange={e => setEditingSlot({ ...editingSlot, subject: e.target.value })}
                  className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2.5 outline-none font-semibold"
                >
                  <option value="Free / Study">Free / Study (Break / Library)</option>
                  {classSubjectOptions.map(subj => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-gray-400 mt-1">
                  Subjects come from <strong>Class Subjects</strong> tab for Class {selectedClassId}.
                </p>
              </div>

              {editingSlot.subject !== 'Free / Study' && (
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Assign Teacher *</label>
                  <select
                    value={
                      teachers.some(t => t.name === editingSlot.teacher)
                        ? editingSlot.teacher
                        : ''
                    }
                    onChange={e => setEditingSlot({ ...editingSlot, teacher: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2.5 outline-none"
                  >
                    <option value="">-- Select Teacher --</option>
                    {sortedTeachersForModal.matched.length > 0 && (
                      <optgroup label={`Recommended for ${editingSlot.subject}`}>
                        {sortedTeachersForModal.matched.map(t => {
                          const pNum = periods[editingSlot.periodIndex]?.period ?? editingSlot.periodIndex + 1;
                          const busy = getTeacherConflicts(t.name, pNum, editingSlot.dayKey);
                          return (
                            <option key={t.id} value={t.name}>
                              {t.name} ({t.designation}){busy.length > 0 ? ` — Busy in Cls ${busy[0].key}` : ''}
                            </option>
                          );
                        })}
                      </optgroup>
                    )}
                    <optgroup label={sortedTeachersForModal.matched.length > 0 ? 'Other Teachers' : 'All Teachers'}>
                      {sortedTeachersForModal.others.map(t => {
                        const pNum = periods[editingSlot.periodIndex]?.period ?? editingSlot.periodIndex + 1;
                        const busy = getTeacherConflicts(t.name, pNum, editingSlot.dayKey);
                        return (
                          <option key={t.id} value={t.name}>
                            {t.name} ({t.designation}){busy.length > 0 ? ` — Busy in Cls ${busy[0].key}` : ''}
                          </option>
                        );
                      })}
                    </optgroup>
                  </select>
                </div>
              )}

              {activeSlotConflicts.length > 0 && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Teacher Time Clash Warning!</p>
                    <p className="text-[11px] mt-0.5">
                      {editingSlot.teacher} already has class in: {activeSlotConflicts.slice(0, 3).join(', ')}
                    </p>
                  </div>
                </div>
              )}

              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 rounded-xl px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingSlot.applyAllDays)}
                  onChange={e => setEditingSlot({ ...editingSlot, applyAllDays: e.target.checked })}
                  className="rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="font-semibold">
                  Apply this same subject &amp; teacher to <strong>all 6 weekdays (Sat–Thu)</strong> for Period {editingSlot.periodIndex + 1}
                </span>
              </label>

              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setEditingSlot({ ...editingSlot, subject: 'Free / Study', teacher: '' })
                  }
                  className="text-xs font-bold text-amber-600 hover:underline"
                >
                  Clear to Free Period
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingSlot(null)}
                    className="px-4 py-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-xl font-bold shadow flex items-center gap-1.5"
                  >
                    <Save size={14} />
                    <span>Save Slot</span>
                  </button>
                </div>
              </div>
            </form>
        )}
      </AppDialog>
    </div>
  );
}
