'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, Plus, Trash2, Edit3, Save, User, Clock, CheckCircle } from 'lucide-react';
import { api, RoutinePeriod, RoutineSlot } from '@/lib/api';
import AppDialog from '@/components/shared/AppDialog';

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

export default function RoutineTab({ routines, setRoutines, classes, teachers }: RoutineTabProps) {
  const [viewMode, setViewMode] = useState<'class' | 'teacher'>('class');
  const [selectedClassId, setSelectedClassId] = useState<string>('10');
  const activeClassObj = classes.find(c => c.classId === selectedClassId) || classes[0];
  const availableSections: string[] = activeClassObj?.sections?.length ? activeClassObj.sections : ['A'];

  const [selectedSection, setSelectedSection] = useState<string>('A');
  const effectiveSection = availableSections.includes(selectedSection) ? selectedSection : availableSections[0];
  const routineKey = `${selectedClassId}-${effectiveSection}`;

  const periods: RoutinePeriod[] = routines[routineKey] || createDefaultPeriods();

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
  } | null>(null);

  const [savedBanner, setSavedBanner] = useState<string | null>(null);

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
    setSavedBanner(`Routine saved to MongoDB for Class ${selectedClassId} (${effectiveSection})`);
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
      subject,
      teacher,
      time: p.time
    });
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;

    const nextPeriods = periods.map((p, idx) => {
      if (idx !== editingSlot.periodIndex) return p;
      return {
        ...p,
        time: editingSlot.time,
        [editingSlot.dayKey]: {
          subject: editingSlot.subject.trim() || 'Free / Study',
          teacher: editingSlot.teacher.trim()
        }
      };
    });

    persistRoutine(nextPeriods);
    setEditingSlot(null);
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
      {/* Header & View Mode Switcher */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-gray-100 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center shrink-0">
            <Calendar size={20} />
          </div>
          <div>
            <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">
              {viewMode === 'class'
                ? 'Student Class Routine Builder (With Teacher Name)'
                : `Teacher Schedule View — ${activeTeacherName || 'Select Teacher'}`}
            </h3>
            <p className="text-xs text-gray-400">
              {viewMode === 'class'
                ? 'Click any timetable cell to assign Subject & Teacher Name'
                : 'Inspect all assigned periods & classes for a specific teacher across the week'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Class vs Teacher View Mode Switcher */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setViewMode('class')}
              className={`px-3 py-1.5 rounded-lg transition ${
                viewMode === 'class'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-gray-600 dark:text-slate-300'
              }`}
            >
              By Class
            </button>
            <button
              type="button"
              onClick={() => setViewMode('teacher')}
              className={`px-3 py-1.5 rounded-lg transition ${
                viewMode === 'teacher'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-gray-600 dark:text-slate-300'
              }`}
            >
              View by Teacher
            </button>
          </div>

          {viewMode === 'class' ? (
            <>
              <select
                value={selectedClassId}
                onChange={e => setSelectedClassId(e.target.value)}
                className="border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold outline-none"
              >
                {classes.map(c => (
                  <option key={c.classId} value={c.classId}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={effectiveSection}
                onChange={e => setSelectedSection(e.target.value)}
                className="border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold outline-none"
              >
                {availableSections.map(sec => (
                  <option key={sec} value={sec}>
                    Section {sec}
                  </option>
                ))}
              </select>

              <button
                onClick={handleAddPeriod}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition"
              >
                <Plus size={14} />
                <span>Add Period</span>
              </button>
            </>
          ) : (
            <select
              value={activeTeacherName}
              onChange={e => setSelectedTeacherName(e.target.value)}
              aria-label="Select teacher schedule"
              className="border border-indigo-200 dark:border-slate-700 bg-indigo-50/50 dark:bg-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm font-bold text-indigo-700 dark:text-indigo-300 outline-none"
            >
              {teacherOptions.map(name => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          )}
        </div>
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
                  <th scope="col" className="text-left px-4 py-3 font-semibold w-28">Period &amp; Time</th>
                  {DAYS.map(d => (
                    <th scope="col" key={d.key} className="text-left px-3 py-3 font-semibold">
                      {d.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {teacherScheduleRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-gray-400">
                      No routine periods found for this teacher yet.
                    </td>
                  </tr>
                ) : (
                  teacherScheduleRows.map(row => (
                    <tr key={row.period} className="hover:bg-gray-50/30 dark:hover:bg-slate-800/20">
                      <td data-label="Period" className="px-4 py-3 align-top">
                        <span className="font-mono font-bold text-indigo-600 block">P-{row.period}</span>
                        <span className="text-[11px] font-mono text-gray-400 flex items-center gap-1 mt-0.5">
                          <Clock size={10} /> {row.time}
                        </span>
                      </td>
                      {DAYS.map(d => {
                        const cellList = row.slots[d.key] || [];
                        return (
                          <td key={d.key} data-label={d.label} className="px-2 py-2 align-top">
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
                                      Class {item.classId} - Sec {item.section} &bull; {item.room}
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
          <span className="font-bold text-indigo-700 dark:text-indigo-400">
            Active Schedule: Class {selectedClassId} - Section {effectiveSection}
          </span>
          <span className="text-gray-400">
            Room: {activeClassObj?.room || 'Assigned Room'} &bull; {periods.length} Periods
          </span>
        </div>

        <div tabIndex={0} role="region" aria-label="Weekly Routine Matrix" className="responsive-table-wrap">
          <table className="responsive-stack-table w-full text-xs min-w-[900px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                <th className="text-left px-4 py-3 font-semibold w-28">Period &amp; Time</th>
                {DAYS.map(d => (
                  <th key={d.key} className="text-left px-3 py-3 font-semibold">
                    {d.label}
                  </th>
                ))}
                <th className="text-right px-3 py-3 font-semibold w-14">Del</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {periods.map((p, idx) => (
                <tr key={p.period} className="hover:bg-gray-50/30 dark:hover:bg-slate-800/20">
                  <td data-label="Period" className="px-4 py-3 align-top">
                    <span className="font-mono font-bold text-indigo-600 block">P-{p.period}</span>
                    <span className="text-[11px] font-mono text-gray-400 flex items-center gap-1 mt-0.5">
                      <Clock size={10} /> {p.time}
                    </span>
                  </td>

                  {DAYS.map(d => {
                    const slot = getSlotDisplay(p[d.key]);
                    return (
                      <td key={d.key} data-label={d.label} className="px-2 py-2 align-top stack-cell">
                        <button
                          onClick={() => openSlotEditor(idx, d.key, d.label)}
                          className="w-full text-left p-2.5 rounded-xl border border-gray-100 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30 transition group"
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span className="font-bold text-gray-800 dark:text-slate-100 leading-tight">
                              {slot.subject}
                            </span>
                            <Edit3
                              size={11}
                              className="text-gray-300 group-hover:text-indigo-500 shrink-0 mt-0.5"
                            />
                          </div>
                          {slot.teacher ? (
                            <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold">
                              <User size={10} className="shrink-0" />
                              <span className="truncate max-w-[140px]">{slot.teacher}</span>
                            </div>
                          ) : (
                            <div className="mt-1 text-[10px] text-amber-600 dark:text-amber-400 italic">
                              + Set Teacher
                            </div>
                          )}
                        </button>
                      </td>
                    );
                  })}

                  <td data-label="Actions" className="px-3 py-3 text-right align-middle">
                    <button
                      onClick={() => handleRemovePeriod(idx)}
                      className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 text-red-500"
                      aria-label={`Remove Period ${p.period}`}
                      title="Remove Period"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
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
                <label className="text-xs text-gray-500 block mb-1">Subject Name *</label>
                <input
                  required
                  value={editingSlot.subject}
                  onChange={e => setEditingSlot({ ...editingSlot, subject: e.target.value })}
                  placeholder="e.g. Mathematics, Physics, Bangla"
                  className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 block mb-1">Assign Teacher Name *</label>
                <select
                  value={
                    teachers.some(t => t.name === editingSlot.teacher)
                      ? editingSlot.teacher
                      : '__custom__'
                  }
                  onChange={e => {
                    if (e.target.value !== '__custom__') {
                      setEditingSlot({ ...editingSlot, teacher: e.target.value });
                    } else {
                      setEditingSlot({ ...editingSlot, teacher: '' });
                    }
                  }}
                  className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none mb-2"
                >
                  <option value="__custom__">-- Select Teacher or Type Below --</option>
                  {teachers.map(t => (
                    <option key={t.id} value={t.name}>
                      {t.name} ({t.designation})
                    </option>
                  ))}
                </select>

                <input
                  value={editingSlot.teacher}
                  onChange={e => setEditingSlot({ ...editingSlot, teacher: e.target.value })}
                  placeholder="Teacher name (e.g. Farhan Hossain)"
                  className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                />
              </div>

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
