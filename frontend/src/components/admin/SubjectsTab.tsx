'use client';

import React, { useId, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import { api } from '@/lib/api';
import AppDialog from '@/components/shared/AppDialog';

interface SubjectsTabProps {
  subjects: any[];
  setSubjects: React.Dispatch<React.SetStateAction<any[]>>;
  classes: any[];
  onToast: (msg: string) => void;
  onError: (msg: string | null) => void;
}

interface PendingRemoveTarget {
  classId: string;
  className: string;
  subject?: any;
  stagedName?: string;
}

function sortClassList(list: any[]): any[] {
  return [...list].sort((a, b) => {
    const numA = /^\d+$/.test(String(a?.classId || '')) ? Number(a.classId) : null;
    const numB = /^\d+$/.test(String(b?.classId || '')) ? Number(b.classId) : null;
    if (numA !== null && numB !== null) return numA - numB;
    const ordA = Number.isFinite(Number(a?.order))
      ? Number(a.order)
      : numA !== null
      ? numA * 10
      : 1000;
    const ordB = Number.isFinite(Number(b?.order))
      ? Number(b.order)
      : numB !== null
      ? numB * 10
      : 1000;
    if (ordA !== ordB) return ordA - ordB;
    return String(a?.name || a?.classId || '').localeCompare(
      String(b?.name || b?.classId || '')
    );
  });
}

function normalizeClassIds(raw: any): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .map(c => String(c).replace(/^Class\s+/i, '').trim())
        .filter(Boolean)
    )
  );
}

function generateSubjectCode(name: string): string {
  const prefix =
    name
      .replace(/[^A-Za-z0-9]/g, '')
      .slice(0, 4)
      .toUpperCase() || 'SUB';
  return `${prefix}-${Date.now().toString().slice(-4)}`;
}

export default function SubjectsTab({
  subjects,
  setSubjects,
  classes,
  onToast,
  onError,
}: SubjectsTabProps) {
  const uid = useId();
  const classSelectId = `${uid}-select-class`;
  const subjectInputId = `${uid}-subject-input`;
  const datalistId = `${uid}-subject-suggestions`;
  const inputRef = useRef<HTMLInputElement | null>(null);

  const orderedClasses = useMemo(() => {
    if (Array.isArray(classes) && classes.length > 0) {
      return sortClassList(classes);
    }
    return ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map(id => ({
      classId: id,
      name: `Class ${id}`,
    }));
  }, [classes]);

  const allClassIds = useMemo(
    () => orderedClasses.map(c => String(c.classId)),
    [orderedClasses]
  );

  const [selectedClassId, setSelectedClassId] = useState<string>(
    () => String(orderedClasses[0]?.classId || '1')
  );
  const activeClassId = allClassIds.includes(selectedClassId)
    ? selectedClassId
    : allClassIds[0] || '1';

  const [subjectName, setSubjectName] = useState('');
  // Staged subject additions per classId (persisted when user clicks Save)
  const [pendingAdditions, setPendingAdditions] = useState<Record<string, string[]>>({});
  const [editingCartClassId, setEditingCartClassId] = useState<string | null>(null);
  const [pendingRemove, setPendingRemove] = useState<PendingRemoveTarget | null>(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');

  const getClassLabel = (cid: string) =>
    orderedClasses.find(c => String(c.classId) === cid)?.name || `Class ${cid}`;

  const activeClassName = getClassLabel(activeClassId);

  const persistSubjects = (next: any[]) => {
    setSubjects(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_subjects', JSON.stringify(next));
    }
  };

  const suggestionNames = useMemo(() => {
    const names = Array.from(
      new Set(
        subjects
          .map(s => String(s.name || '').trim())
          .filter(Boolean)
      )
    );
    return names.sort((a, b) => a.localeCompare(b));
  }, [subjects]);

  const pendingTotalCount = useMemo(
    () =>
      Object.values(pendingAdditions).reduce(
        (sum, list) => sum + list.length,
        0
      ),
    [pendingAdditions]
  );

  const isSubjectInClass = (name: string, cid: string, extraStaged: string[] = []) => {
    const needle = name.trim().toLowerCase();
    const inSaved = subjects.some(
      s =>
        s.status !== 'Inactive' &&
        String(s.name || '').trim().toLowerCase() === needle &&
        normalizeClassIds(s.classIds).includes(cid)
    );
    const inPending = (pendingAdditions[cid] || []).some(
      n => n.trim().toLowerCase() === needle
    );
    const inExtra = extraStaged.some(n => n.trim().toLowerCase() === needle);
    return inSaved || inPending || inExtra;
  };

  // Add button: stage subject into selected class cart
  const handleAddToCart = (e: React.FormEvent) => {
    e.preventDefault();
    onError(null);
    const cleanName = subjectName.trim();
    if (!cleanName) {
      onError('Please enter a subject name.');
      inputRef.current?.focus();
      return;
    }

    if (isSubjectInClass(cleanName, activeClassId)) {
      onError(`"${cleanName}" is already in ${activeClassName}.`);
      inputRef.current?.focus();
      return;
    }

    setPendingAdditions(prev => ({
      ...prev,
      [activeClassId]: [...(prev[activeClassId] || []), cleanName],
    }));
    setSubjectName('');
    const msg = `Added "${cleanName}" to ${activeClassName}. Click Save to confirm.`;
    setLiveStatus(msg);
    onToast(msg);
    inputRef.current?.focus();
  };

  // Save button: persist staged subjects (and any typed subject in the input)
  const handleSaveAll = async () => {
    if (saving) return;
    onError(null);

    const draftMap: Record<string, string[]> = {};
    for (const [cid, list] of Object.entries(pendingAdditions)) {
      if (list.length > 0) draftMap[cid] = [...list];
    }

    const typedName = subjectName.trim();
    if (typedName) {
      const alreadyThere = isSubjectInClass(
        typedName,
        activeClassId,
        draftMap[activeClassId] || []
      );
      if (alreadyThere) {
        if (Object.keys(draftMap).length === 0) {
          onError(`"${typedName}" is already in ${activeClassName}.`);
          return;
        }
      } else {
        draftMap[activeClassId] = [...(draftMap[activeClassId] || []), typedName];
      }
    }

    // Group additions by lowercase subject name so multi-class new subjects create once
    const byName = new Map<string, { displayName: string; classIds: Set<string> }>();
    for (const [cid, names] of Object.entries(draftMap)) {
      for (const raw of names) {
        const key = raw.trim().toLowerCase();
        if (!key) continue;
        const entry = byName.get(key) || {
          displayName: raw.trim(),
          classIds: new Set<string>(),
        };
        entry.classIds.add(cid);
        byName.set(key, entry);
      }
    }

    if (byName.size === 0) {
      onToast('No new subjects to save.');
      return;
    }

    setSaving(true);
    let nextSubjects = [...subjects];
    let savedCount = 0;

    for (const [lowerKey, entry] of Array.from(byName.entries())) {
      const targetClassIds = Array.from(entry.classIds);
      const existingIdx = nextSubjects.findIndex(
        s => String(s.name || '').trim().toLowerCase() === lowerKey
      );

      if (existingIdx !== -1) {
        const existing = nextSubjects[existingIdx];
        const mergedIds = Array.from(
          new Set([...normalizeClassIds(existing.classIds), ...targetClassIds])
        );
        const payload = {
          name: String(existing.name || entry.displayName).trim(),
          code: String(existing.code || generateSubjectCode(entry.displayName))
            .trim()
            .toUpperCase(),
          type: existing.type || 'Core',
          status: 'Active',
          classIds: mergedIds,
        };
        const res = await api.updateSubjectSecure(existing.id, payload);
        if (!res.ok && !res.networkError) {
          setSaving(false);
          onError(res.message || `Failed to save "${payload.name}".`);
          return;
        }
        const updated = res.ok && res.data ? res.data : { ...existing, ...payload };
        nextSubjects[existingIdx] = updated;
        savedCount += targetClassIds.length;
      } else {
        const payload = {
          id: `SUB-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`,
          name: entry.displayName,
          code: generateSubjectCode(entry.displayName),
          type: 'Core',
          status: 'Active',
          classIds: targetClassIds,
        };
        const res = await api.createSubjectSecure(payload);
        if (!res.ok && !res.networkError) {
          setSaving(false);
          onError(res.message || `Failed to save "${payload.name}".`);
          return;
        }
        const created = res.ok && res.data ? res.data : payload;
        nextSubjects = [...nextSubjects, created];
        savedCount += targetClassIds.length;
      }
    }

    setSaving(false);
    persistSubjects(nextSubjects);
    setPendingAdditions({});
    setSubjectName('');
    const msg = `Saved ${savedCount} subject assignment${savedCount === 1 ? '' : 's'}.`;
    setLiveStatus(msg);
    onToast(msg);
  };

  // Confirm remove from popup dialog
  const handleConfirmRemove = async () => {
    if (!pendingRemove || removing) return;
    onError(null);

    const { classId, className, subject, stagedName } = pendingRemove;

    if (stagedName) {
      setPendingAdditions(prev => {
        const filtered = (prev[classId] || []).filter(
          n => n.trim().toLowerCase() !== stagedName.trim().toLowerCase()
        );
        const next = { ...prev };
        if (filtered.length > 0) next[classId] = filtered;
        else delete next[classId];
        return next;
      });
      setPendingRemove(null);
      const msg = `Removed "${stagedName}" from ${className}.`;
      setLiveStatus(msg);
      onToast(msg);
      return;
    }

    if (!subject) {
      setPendingRemove(null);
      return;
    }

    const currentIds = normalizeClassIds(subject.classIds);
    const payload = {
      name: String(subject.name || '').trim(),
      code: String(subject.code || '').trim().toUpperCase(),
      type: subject.type || 'Core',
      status: subject.status === 'Inactive' ? 'Inactive' : 'Active',
      classIds: currentIds.filter(c => c !== classId),
    };

    setRemoving(true);
    const res = await api.updateSubjectSecure(subject.id, payload);
    setRemoving(false);

    if (!res.ok && !res.networkError) {
      onError(res.message || 'Failed to remove subject.');
      setPendingRemove(null);
      return;
    }

    const saved = res.ok && res.data ? res.data : { ...subject, ...payload };
    persistSubjects(subjects.map(s => (s.id === subject.id ? saved : s)));
    setPendingRemove(null);
    const msg = `Removed "${subject.name}" from ${className}.`;
    setLiveStatus(msg);
    onToast(msg);
  };

  return (
    <div className="space-y-5">
      <div role="status" aria-live="polite" className="sr-only">
        {liveStatus}
      </div>

      {/* 1st Section: Select class | Add subject + Save */}
      <form
        onSubmit={handleAddToCart}
        noValidate
        className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-stretch md:items-end gap-3"
      >
        <div className="w-full md:w-56 shrink-0">
          <label
            htmlFor={classSelectId}
            className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1"
          >
            Select Class
          </label>
          <select
            id={classSelectId}
            name="selectedClass"
            value={activeClassId}
            onChange={e => {
              setSelectedClassId(e.target.value);
              onError(null);
            }}
            className="w-full min-h-[44px] border border-gray-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-gray-900 dark:text-slate-100 rounded-xl px-3.5 py-2 text-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {orderedClasses.map(cls => {
              const cid = String(cls.classId);
              return (
                <option key={cid} value={cid}>
                  {cls.name || `Class ${cid}`}
                </option>
              );
            })}
          </select>
        </div>

        <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5">
          <div className="flex-1">
            <label
              htmlFor={subjectInputId}
              className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1"
            >
              Add Subject ({activeClassName})
            </label>
            <input
              ref={inputRef}
              id={subjectInputId}
              name="subjectName"
              type="text"
              list={datalistId}
              value={subjectName}
              onChange={e => {
                setSubjectName(e.target.value);
                onError(null);
              }}
              placeholder="Enter subject name..."
              className="w-full min-h-[44px] border border-gray-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-gray-900 dark:text-slate-100 rounded-xl px-3.5 py-2 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            />
            <datalist id={datalistId}>
              {suggestionNames.map(name => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <Plus size={16} aria-hidden="true" />
              <span>Add</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAll}
              className={`flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                pendingTotalCount > 0
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-slate-800 hover:bg-slate-900 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white'
              }`}
            >
              <Save size={15} aria-hidden="true" />
              <span>
                {saving
                  ? 'Saving...'
                  : pendingTotalCount > 0
                  ? `Save (${pendingTotalCount})`
                  : 'Save'}
              </span>
            </button>
          </div>
        </div>
      </form>

      {/* 2nd Section: Cart cards (Class name + Subjects + small Edit button) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {orderedClasses.map(cls => {
          const cid = String(cls.classId);
          const cname = cls.name || `Class ${cid}`;
          const isSelected = cid === activeClassId;
          const isEditing = editingCartClassId === cid;

          const savedSubjects = subjects
            .filter(
              sub =>
                sub.status !== 'Inactive' &&
                normalizeClassIds(sub.classIds).includes(cid)
            )
            .sort((a, b) =>
              String(a.name || '').localeCompare(String(b.name || ''))
            );

          const stagedNames = pendingAdditions[cid] || [];
          const totalCount = savedSubjects.length + stagedNames.length;

          return (
            <article
              key={cid}
              className={`bg-white dark:bg-slate-900 rounded-2xl p-4 border shadow-sm flex flex-col gap-3 transition ${
                isSelected
                  ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                  : 'border-gray-200 dark:border-slate-800'
              }`}
            >
              {/* Card Header: Class name, count, small Edit button */}
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-slate-800">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedClassId(cid);
                      onError(null);
                    }}
                    className="text-left font-extrabold text-base text-gray-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 truncate transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                  >
                    {cname}
                  </button>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-gray-600 dark:text-slate-300 shrink-0">
                    {totalCount}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setEditingCartClassId(prev => (prev === cid ? null : cid))
                  }
                  aria-pressed={isEditing}
                  aria-label={isEditing ? `Done editing ${cname}` : `Edit ${cname} subjects`}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    isEditing
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-amber-50 hover:text-amber-700 dark:hover:bg-amber-950/50 dark:hover:text-amber-300'
                  }`}
                >
                  {isEditing ? (
                    <>
                      <Check size={12} aria-hidden="true" />
                      <span>Done</span>
                    </>
                  ) : (
                    <>
                      <Edit3 size={12} aria-hidden="true" />
                      <span>Edit</span>
                    </>
                  )}
                </button>
              </div>

              {/* Card Subjects */}
              {totalCount === 0 ? (
                <p className="text-xs text-gray-400 py-2">No subjects</p>
              ) : (
                <div className="space-y-2">
                  {isEditing && (
                    <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                      Click × on a subject to remove it
                    </p>
                  )}
                  <ul className="flex flex-wrap gap-2">
                    {savedSubjects.map(sub => (
                      <li
                        key={sub.id}
                        className={`inline-flex items-center gap-1.5 py-1 rounded-xl text-xs sm:text-sm font-semibold ${
                          isEditing
                            ? 'pl-3 pr-1.5 bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-gray-800 dark:text-slate-100'
                            : 'px-3 bg-slate-100 dark:bg-slate-800 text-gray-800 dark:text-slate-200'
                        }`}
                      >
                        <span>{sub.name}</span>
                        {isEditing && (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingRemove({
                                classId: cid,
                                className: cname,
                                subject: sub,
                              })
                            }
                            aria-label={`Remove ${sub.name} from ${cname}`}
                            className="p-1 rounded-lg text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/80 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                          >
                            <X size={13} aria-hidden="true" />
                          </button>
                        )}
                      </li>
                    ))}

                    {stagedNames.map(name => (
                      <li
                        key={`staged-${cid}-${name}`}
                        className={`inline-flex items-center gap-1.5 py-1 rounded-xl text-xs sm:text-sm font-semibold border border-dashed border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-800 dark:text-indigo-200 ${
                          isEditing ? 'pl-3 pr-1.5' : 'px-3'
                        }`}
                      >
                        <span>{name}</span>
                        <span className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-300">
                          new
                        </span>
                        {isEditing && (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingRemove({
                                classId: cid,
                                className: cname,
                                stagedName: name,
                              })
                            }
                            aria-label={`Remove ${name} from ${cname}`}
                            className="p-1 rounded-lg text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/80 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                          >
                            <X size={13} aria-hidden="true" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Confirmation Popup Dialog for Removing Subject */}
      <AppDialog
        open={Boolean(pendingRemove)}
        onClose={() => !removing && setPendingRemove(null)}
        titleId={`${uid}-confirm-remove-title`}
        title="Confirm Remove Subject"
        subtitle={
          pendingRemove
            ? `Remove subject from ${pendingRemove.className}`
            : undefined
        }
        maxWidthClass="max-w-md"
        allowBackdropClose={false}
        headerClassName="bg-rose-600 text-white"
      >
        {pendingRemove && (
          <div className="space-y-4 text-xs sm:text-sm">
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50">
              <AlertTriangle
                size={18}
                className="text-rose-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-gray-700 dark:text-slate-200">
                Are you sure you want to remove{' '}
                <strong>
                  {pendingRemove.stagedName || pendingRemove.subject?.name}
                </strong>{' '}
                from <strong>{pendingRemove.className}</strong>?
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={removing}
                onClick={() => setPendingRemove(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-gray-200 dark:border-slate-700 font-semibold hover:bg-gray-50 dark:hover:bg-slate-800 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={removing}
                onClick={handleConfirmRemove}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-bold inline-flex items-center gap-1.5 transition"
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>{removing ? 'Removing...' : 'Confirm Remove'}</span>
              </button>
            </div>
          </div>
        )}
      </AppDialog>
    </div>
  );
}
