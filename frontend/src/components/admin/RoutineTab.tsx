'use client';

import React, { useState } from 'react';
import { Calendar, Plus, Trash2, Edit3, Save, User, Clock, X, CheckCircle } from 'lucide-react';
import { api, RoutinePeriod, RoutineSlot } from '@/lib/api';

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
  const [selectedClassId, setSelectedClassId] = useState<string>('10');
  const activeClassObj = classes.find(c => c.classId === selectedClassId) || classes[0];
  const availableSections: string[] = activeClassObj?.sections?.length ? activeClassObj.sections : ['A'];

  const [selectedSection, setSelectedSection] = useState<string>('A');
  const effectiveSection = availableSections.includes(selectedSection) ? selectedSection : availableSections[0];
  const routineKey = `${selectedClassId}-${effectiveSection}`;

  const periods: RoutinePeriod[] = routines[routineKey] || createDefaultPeriods();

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
      {/* Header & Class-Section Selector */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-gray-100 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center shrink-0">
            <Calendar size={20} />
          </div>
          <div>
            <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">
              Student Class Routine Builder (With Teacher Name)
            </h3>
            <p className="text-xs text-gray-400">
              Click any timetable cell to assign Subject &amp; Teacher Name for students
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
        </div>
      </div>

      {savedBanner && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle size={15} />
          <span>{savedBanner}</span>
        </div>
      )}

      {/* Interactive Routine Matrix */}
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

      {/* Slot Editor Modal */}
      {editingSlot && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setEditingSlot(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md shadow-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-bold text-gray-800 dark:text-slate-100">
                  Set Routine Slot — {editingSlot.dayLabel}
                </h2>
                <p className="text-xs text-indigo-600 font-semibold">
                  Class {selectedClassId} ({effectiveSection}) &bull; Period {editingSlot.periodIndex + 1}
                </p>
              </div>
              <button
                onClick={() => setEditingSlot(null)}
                className="p-1 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg text-gray-400"
              >
                <X size={20} />
              </button>
            </div>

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
          </div>
        </div>
      )}
    </div>
  );
}
