'use client';

import React, { useState } from 'react';
import {
  CheckCircle2, XCircle, Eye, Search, UserCheck,
  X, User, Trash2, AlertTriangle
} from 'lucide-react';
import { api, getClassDisplayName } from '@/lib/api';
import AppDialog from '@/components/shared/AppDialog';

interface AdmissionsTabProps {
  admissions: any[];
  setAdmissions: React.Dispatch<React.SetStateAction<any[]>>;
  students: any[];
  setStudents: React.Dispatch<React.SetStateAction<any[]>>;
  classes: any[];
}

export default function AdmissionsTab({
  admissions,
  setAdmissions,
  students,
  setStudents,
  classes,
}: AdmissionsTabProps) {
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [search, setSearch] = useState('');
  const [selectedApp, setSelectedApp] = useState<any | null>(null);
  const [confirmDeleteApp, setConfirmDeleteApp] = useState<any | null>(null);
  const [isDeletingApp, setIsDeletingApp] = useState(false);
  const [assignSection, setAssignSection] = useState('A');
  const [assignRoll, setAssignRoll] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const persistAdmissions = (updated: any[]) => {
    setAdmissions(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_admissions', JSON.stringify(updated));
    }
  };

  const persistStudents = (updated: any[]) => {
    setStudents(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_students', JSON.stringify(updated));
    }
  };

  const isPendingStatus = (status: string) =>
    status === 'Pending Verification' || status === 'Pending' || status === 'Under Review' || !status;

  const filtered = admissions.filter(a => {
    const statusOk =
      filter === 'all'
        ? true
        : filter === 'pending'
        ? isPendingStatus(a.status)
        : filter === 'approved'
        ? a.status === 'Approved'
        : a.status === 'Rejected';
    const q = search.toLowerCase();
    const searchOk =
      !q ||
      (a.studentName || a.name || '').toLowerCase().includes(q) ||
      (a.appId || '').toLowerCase().includes(q) ||
      (a.applyingClass || '').toLowerCase().includes(q) ||
      (a.phone || '').includes(q);
    return statusOk && searchOk;
  });

  const pendingCount = admissions.filter(a => isPendingStatus(a.status)).length;
  const approvedCount = admissions.filter(a => a.status === 'Approved').length;
  const rejectedCount = admissions.filter(a => a.status === 'Rejected').length;

  const openDetails = (app: any) => {
    const classNum = String(app.class || app.applyingClass || '6').replace(/[^0-9]/g, '') || '6';
    const cls = classes.find((c: any) => String(c.classId) === classNum);
    const defaultSec = app.section || cls?.sections?.[0] || 'A';
    const maxRoll = students
      .filter(s => String(s.class) === classNum && s.section === defaultSec)
      .reduce((m, s) => {
        const n = parseInt(String(s.roll || '0'), 10);
        return !Number.isNaN(n) && n > m ? n : m;
      }, 0);
    setAssignSection(defaultSec);
    setAssignRoll(String(maxRoll + 1).padStart(2, '0'));
    setSelectedApp(app);
  };

  const handleApprove = async (app: any, customSection?: string, customRoll?: string) => {
    setActionError(null);
    const classNum = String(app.class || app.applyingClass || '6').replace(/[^0-9]/g, '') || '6';
    const section = customSection || app.section || 'A';
    const classStudentsCount = students.filter(
      s => String(s.class) === classNum && s.section === section
    ).length;
    const roll = (customRoll || '').trim() || String(classStudentsCount + 1).padStart(2, '0');
    const studentName = app.studentName || app.name || 'New Student';
    const clsObj = classes.find((c: any) => String(c.classId) === classNum);
    const classTeacher =
      clsObj?.sectionTeachers?.[section] || clsObj?.classTeacher || 'Class Teacher';

    const newStudentPayload = {
      name: studentName,
      class: classNum,
      section,
      roll,
      gender: app.gender || 'Male',
      dob: app.dob || '2012-01-01',
      bloodGroup: app.bloodGroup || 'B+',
      religion: app.religion || 'Islam',
      nationality: app.nationality || 'Bangladeshi',
      birthRegNo: app.birthRegNo || '',
      prevSchool: app.prevSchool || '',
      photo: app.photo || '',
      email:
        app.email ||
        `${studentName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@student.bornomala.edu.bd`,
      phone: app.phone || app.fatherPhone || '',
      secondaryPhone: app.secondaryPhone || app.motherPhone || '',
      fatherName: app.fatherName || app.guardianName || '',
      fatherPhone: app.fatherPhone || app.phone || '',
      fatherOccupation: app.fatherOccupation || '',
      motherName: app.motherName || '',
      motherPhone: app.motherPhone || app.secondaryPhone || '',
      motherOccupation: app.motherOccupation || '',
      address: app.address || 'Khagrachari',
      permanentAddress: app.permanentAddress || app.address || 'Khagrachari',
      avatarColor: '#4f46e5',
      avatarInitial: studentName.slice(0, 2).toUpperCase(),
      attendance: 100,
      feeStatus: 'pending',
      classTeacher,
      guardian: {
        name: app.fatherName || app.guardianName || app.motherName || 'Parent',
        phone: app.phone || app.fatherPhone || '',
        relation: 'Father',
        email: app.email || '',
      },
      enrolledFromAdmissionId: app.appId,
    };

    const stuRes = await api.createStudentSecure(newStudentPayload);
    if (!stuRes.ok && !stuRes.networkError) {
      setActionError(stuRes.message || 'Failed to enroll student in MongoDB.');
      return;
    }
    const createdStudent = stuRes.ok && stuRes.data
      ? stuRes.data
      : { ...newStudentPayload, id: `BIS-2026-${String(students.length + 1).padStart(3, '0')}` };

    const admRes = await api.updateAdmissionStatusSecure(app.appId, {
      status: 'Approved',
      skipStudentCreate: true,
      section,
      roll
    });
    if (!admRes.ok && !admRes.networkError) {
      setActionError(admRes.message || 'Student created, but failed to update admission status.');
    }

    const updatedStudents = [...students, createdStudent];
    persistStudents(updatedStudents);

    const updatedAdmissions = admissions.map(a =>
      a.appId === app.appId ? { ...a, status: 'Approved', enrolledStudentId: createdStudent.id } : a
    );
    persistAdmissions(updatedAdmissions);
    setSelectedApp(null);
  };

  const handleReject = async (app: any) => {
    setActionError(null);
    const res = await api.updateAdmissionStatusSecure(app.appId, { status: 'Rejected' });
    if (!res.ok && !res.networkError) {
      setActionError(res.message || 'Failed to update admission status.');
      return;
    }
    const updated = admissions.map(a =>
      a.appId === app.appId ? { ...a, status: 'Rejected' } : a
    );
    persistAdmissions(updated);
    if (selectedApp?.appId === app.appId) setSelectedApp(null);
  };

  const handleDeleteAdmission = async (app: any) => {
    if (!app || isDeletingApp) return;
    setActionError(null);
    setIsDeletingApp(true);
    try {
      const res = await api.deleteAdmissionSecure(app.appId);
      if (!res.ok && !res.networkError) {
        setActionError(res.message || 'Failed to delete admission application.');
        setConfirmDeleteApp(null);
        return;
      }
      const updated = admissions.filter(a => a.appId !== app.appId);
      persistAdmissions(updated);
      if (selectedApp?.appId === app.appId) setSelectedApp(null);
      setConfirmDeleteApp(null);
    } finally {
      setIsDeletingApp(false);
    }
  };

  const statusBadge = (status: string) => {
    if (status === 'Approved') return 'bg-emerald-100 text-emerald-700';
    if (status === 'Rejected') return 'bg-red-100 text-red-700';
    if (status === 'Under Review') return 'bg-blue-100 text-blue-700';
    return 'bg-amber-100 text-amber-700';
  };

  return (
    <div className="space-y-5">
      {actionError && (
        <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-bold flex items-center justify-between">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} className="text-red-500 hover:text-red-700"><X size={14} /></button>
        </div>
      )}
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl p-1 text-xs font-bold gap-1">
            {(
              [
                { key: 'pending', label: `Pending (${pendingCount})` },
                { key: 'approved', label: `Approved (${approvedCount})` },
                { key: 'rejected', label: `Rejected (${rejectedCount})` },
                { key: 'all', label: `All (${admissions.length})` },
              ] as const
            ).map(tabItem => (
              <button
                key={tabItem.key}
                onClick={() => setFilter(tabItem.key)}
                className={`px-3 py-1.5 rounded-lg transition ${
                  filter === tabItem.key
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-gray-500 hover:text-gray-800 dark:hover:text-slate-200'
                }`}
              >
                {tabItem.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 sm:flex-initial">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search applicant name, ID, phone..."
              className="pl-9 pr-4 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl text-xs sm:text-sm w-full sm:w-64 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <div tabIndex={0} role="region" aria-label="Admission Applications" className="responsive-table-wrap">
          <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[760px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800/80 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                <th className="text-left px-4 py-3 font-semibold">Applicant</th>
                <th className="text-left px-4 py-3 font-semibold">App ID</th>
                <th className="text-left px-4 py-3 font-semibold">Class &amp; Section</th>
                <th className="text-left px-4 py-3 font-semibold">Parents</th>
                <th className="text-left px-4 py-3 font-semibold">Phones</th>
                <th className="text-left px-4 py-3 font-semibold">Date</th>
                <th className="text-left px-4 py-3 font-semibold">Status</th>
                <th className="text-right px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-gray-400 text-xs">
                    No admission applications found in this category.
                  </td>
                </tr>
              ) : (
                filtered.map((app: any) => {
                  const sName = app.studentName || app.name;
                  return (
                    <tr key={app.appId} className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40">
                      <td data-label="Applicant" className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {app.photo ? (
                            <img
                              src={app.photo}
                              alt={sName}
                              className="w-9 h-9 rounded-full object-cover border border-gray-200 dark:border-slate-700 shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 flex items-center justify-center text-xs font-bold shrink-0">
                              {(sName || 'ST').slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-gray-800 dark:text-slate-100">{sName}</p>
                            <p className="text-[11px] text-gray-400">
                              {app.gender || 'Male'} &bull; {app.bloodGroup || 'N/A'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td data-label="App ID" className="px-4 py-3 font-mono text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                        {app.appId}
                      </td>
                      <td data-label="Class & Section" className="px-4 py-3 font-semibold text-gray-700 dark:text-slate-200">
                        {app.applyingClass || getClassDisplayName(classes, app.class)}
                        {app.section ? ` - ${app.section}` : ''}
                      </td>
                      <td data-label="Parents" className="px-4 py-3 text-xs text-gray-600 dark:text-slate-300">
                        <div className="font-semibold">{app.fatherName || app.guardianName || '-'}</div>
                        {app.motherName && (
                          <div className="text-[11px] text-gray-400">M: {app.motherName}</div>
                        )}
                      </td>
                      <td data-label="Phones" className="px-4 py-3 text-xs font-mono text-gray-600 dark:text-slate-300">
                        <div>{app.phone || '-'}</div>
                        {app.secondaryPhone && (
                          <div className="text-[11px] text-gray-400">{app.secondaryPhone}</div>
                        )}
                      </td>
                      <td data-label="Date" className="px-4 py-3 text-xs text-gray-400 font-mono">{app.date}</td>
                      <td data-label="Status" className="px-4 py-3">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${statusBadge(
                            app.status
                          )}`}
                        >
                          {app.status}
                        </span>
                      </td>
                      <td data-label="Actions" className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openDetails(app)}
                            className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 text-xs font-bold inline-flex items-center gap-1"
                            title="View Full Application"
                          >
                            <Eye size={13} />
                            <span>Review</span>
                          </button>
                          {app.status !== 'Approved' && (
                            <button
                              onClick={() => handleApprove(app)}
                              className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-600"
                              aria-label="Quick Approve & Add to Students"
                              title="Quick Approve & Add to Students"
                            >
                              <CheckCircle2 size={15} />
                            </button>
                          )}
                          {app.status !== 'Rejected' && app.status !== 'Approved' && (
                            <button
                              onClick={() => handleReject(app)}
                              className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-500"
                              aria-label="Reject Application"
                              title="Reject Application"
                            >
                              <XCircle size={15} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteApp(app)}
                            className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                            aria-label="Delete Application"
                            title="Delete Application"
                          >
                            <Trash2 size={15} />
                          </button>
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

      {/* Review & Approve Modal (Protected from outside-click close) */}
      <AppDialog
        open={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        titleId="admission-review-dialog-title"
        title="Admission Application Review"
        subtitle={selectedApp ? `Tracking ID: ${selectedApp.appId}` : ''}
        maxWidthClass="max-w-2xl"
        allowBackdropClose={false}
        headerClassName="bg-indigo-700 text-white"
      >
        {selectedApp && (
          <div className="space-y-5">
            {/* Header Profile Card */}
            <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-gradient-to-r from-indigo-50 to-amber-50 dark:from-indigo-950/40 dark:to-amber-950/20 border border-indigo-100 dark:border-slate-800">
              <div className="w-20 h-24 rounded-2xl bg-white dark:bg-slate-800 border border-indigo-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0 shadow">
                {selectedApp.photo ? (
                  <img
                    src={selectedApp.photo}
                    alt={selectedApp.studentName || selectedApp.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User size={32} className="text-indigo-400" />
                )}
              </div>
              <div className="text-center sm:text-left flex-1 space-y-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h4 className="text-lg font-extrabold text-gray-900 dark:text-slate-100">
                    {selectedApp.studentName || selectedApp.name}
                  </h4>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${statusBadge(
                      selectedApp.status
                    )}`}
                  >
                    {selectedApp.status}
                  </span>
                </div>
                <p className="text-xs text-gray-600 dark:text-slate-300 font-semibold">
                  Applying for {selectedApp.applyingClass || getClassDisplayName(classes, selectedApp.class)} &bull;{' '}
                  {selectedApp.gender || 'Male'} &bull; Blood Group:{' '}
                  <span className="text-rose-600 font-bold">{selectedApp.bloodGroup || 'N/A'}</span>
                </p>
                <p className="text-[11px] text-gray-500">
                  DOB: {selectedApp.dob || 'N/A'} &bull; Applied on: {selectedApp.date}
                </p>
              </div>
            </div>

            {/* Detailed Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60">
                <span className="text-[10px] text-gray-400 uppercase font-bold block">Father Name &amp; Occupation</span>
                <p className="font-bold text-gray-800 dark:text-slate-100">
                  {selectedApp.fatherName || selectedApp.guardianName || 'N/A'}
                </p>
                {selectedApp.fatherOccupation && (
                  <p className="text-gray-500">{selectedApp.fatherOccupation}</p>
                )}
              </div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60">
                <span className="text-[10px] text-gray-400 uppercase font-bold block">Mother Name &amp; Occupation</span>
                <p className="font-bold text-gray-800 dark:text-slate-100">
                  {selectedApp.motherName || 'N/A'}
                </p>
                {selectedApp.motherOccupation && (
                  <p className="text-gray-500">{selectedApp.motherOccupation}</p>
                )}
              </div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60">
                <span className="text-[10px] text-gray-400 uppercase font-bold block">Phone 1 (Primary)</span>
                <p className="font-mono font-bold text-gray-800 dark:text-slate-100">
                  {selectedApp.phone || selectedApp.fatherPhone || 'N/A'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60">
                <span className="text-[10px] text-gray-400 uppercase font-bold block">Phone 2 (Secondary)</span>
                <p className="font-mono font-bold text-gray-800 dark:text-slate-100">
                  {selectedApp.secondaryPhone || selectedApp.motherPhone || 'N/A'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60">
                <span className="text-[10px] text-gray-400 uppercase font-bold block">Email Address</span>
                <p className="font-semibold text-gray-800 dark:text-slate-100">
                  {selectedApp.email || 'Not provided'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60">
                <span className="text-[10px] text-gray-400 uppercase font-bold block">Religion / Birth Reg.</span>
                <p className="font-semibold text-gray-800 dark:text-slate-100">
                  {selectedApp.religion || 'Islam'} {selectedApp.birthRegNo ? `• ${selectedApp.birthRegNo}` : ''}
                </p>
              </div>
              <div className="sm:col-span-2 p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60">
                <span className="text-[10px] text-gray-400 uppercase font-bold block">Present &amp; Permanent Address</span>
                <p className="font-semibold text-gray-800 dark:text-slate-100">{selectedApp.address || 'N/A'}</p>
                {selectedApp.permanentAddress && selectedApp.permanentAddress !== selectedApp.address && (
                  <p className="text-gray-500 mt-0.5">Permanent: {selectedApp.permanentAddress}</p>
                )}
              </div>
              {selectedApp.prevSchool && (
                <div className="sm:col-span-2 p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60">
                  <span className="text-[10px] text-gray-400 uppercase font-bold block">Previous School</span>
                  <p className="font-semibold text-gray-800 dark:text-slate-100">{selectedApp.prevSchool}</p>
                </div>
              )}
            </div>

            {/* Enrollment Controls */}
            {selectedApp.status !== 'Approved' ? (
              <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-3">
                <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <UserCheck size={15} />
                  <span>Enrollment Assignment (Adds Student to Admin Students List)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-[11px] text-gray-600 dark:text-slate-300 block mb-1">
                      Assign Section
                    </label>
                    <select
                      value={assignSection}
                      onChange={e => setAssignSection(e.target.value)}
                      className="w-full border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 outline-none"
                    >
                      {(
                        classes.find(
                          c =>
                            String(c.classId) ===
                            (String(selectedApp.class || selectedApp.applyingClass || '6').replace(/[^0-9]/g, '') || '6')
                        )?.sections || ['A', 'B']
                      ).map((sec: string) => (
                        <option key={sec} value={sec}>
                          Section {sec}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] text-gray-600 dark:text-slate-300 block mb-1">
                      Assign Roll No.
                    </label>
                    <input
                      value={assignRoll}
                      onChange={e => setAssignRoll(e.target.value)}
                      placeholder="Auto"
                      className="w-full border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 outline-none"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  {selectedApp.status !== 'Rejected' && (
                    <button
                      onClick={() => handleReject(selectedApp)}
                      className="px-4 py-2 rounded-xl bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold transition"
                    >
                      Reject Application
                    </button>
                  )}
                  <button
                    onClick={() => handleApprove(selectedApp, assignSection, assignRoll)}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow transition flex items-center gap-1.5"
                  >
                    <CheckCircle2 size={15} />
                    <span>Approve &amp; Add to Students</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 size={16} />
                <span>
                  This applicant has already been approved and enrolled
                  {selectedApp.enrolledStudentId ? ` (${selectedApp.enrolledStudentId})` : ''}.
                </span>
              </div>
            )}
          </div>
        )}
      </AppDialog>

      {/* Delete Confirmation Modal */}
      <AppDialog
        open={Boolean(confirmDeleteApp)}
        onClose={() => {
          if (!isDeletingApp) setConfirmDeleteApp(null);
        }}
        titleId="confirm-delete-admission-title"
        title="Confirm Admission Deletion"
        subtitle="This action cannot be undone."
        maxWidthClass="max-w-md"
        allowBackdropClose={false}
        headerClassName="bg-rose-600 text-white"
      >
        {confirmDeleteApp && (
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-3.5 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50">
              <div className="p-2 rounded-lg bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-200 space-y-1.5">
                <p className="font-semibold text-gray-900 dark:text-white">
                  Are you sure you want to delete this admission application?
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Applicant{' '}
                  <span className="font-bold">
                    {confirmDeleteApp.studentName || confirmDeleteApp.name || 'Unnamed Applicant'}
                  </span>{' '}
                  (App ID: <span className="font-mono font-semibold">{confirmDeleteApp.appId}</span>,{' '}
                  {confirmDeleteApp.applyingClass || getClassDisplayName(classes, confirmDeleteApp.class)}
                  {confirmDeleteApp.section ? ` - ${confirmDeleteApp.section}` : ''}, Status:{' '}
                  <span className="font-semibold">{confirmDeleteApp.status}</span>) will be permanently removed.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isDeletingApp}
                onClick={() => setConfirmDeleteApp(null)}
                className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingApp}
                onClick={() => handleDeleteAdmission(confirmDeleteApp)}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold flex items-center gap-2 transition-colors shadow-sm disabled:opacity-60"
              >
                <Trash2 size={15} />
                <span>{isDeletingApp ? 'Deleting...' : 'Confirm Delete'}</span>
              </button>
            </div>
          </div>
        )}
      </AppDialog>
    </div>
  );
}
