'use client';

import React, { useState } from 'react';
import {
  UserPlus, Trash2, Search, School, Mail, Phone, Briefcase,
  DollarSign, Users, X, Check, Edit3
} from 'lucide-react';
import { api, getSubjectsForClass } from '@/lib/api';
import AppDialog from '@/components/shared/AppDialog';

const STAFF_ROLE_PRESETS = [
  'Block Teacher',
  'Instructor',
  'Account Assistant',
  'Office Assistant',
  'Peon',
  'Office Attendant',
  'Security Guard',
  'Cleaner',
  'Head Librarian',
  'Science & ICT Lab Assistant'
];

interface TeachersStaffTabProps {
  teachers: any[];
  setTeachers: React.Dispatch<React.SetStateAction<any[]>>;
  staff: any[];
  setStaff: React.Dispatch<React.SetStateAction<any[]>>;
  subjects?: any[];
}

export default function TeachersStaffTab({
  teachers,
  setTeachers,
  staff,
  setStaff,
  subjects = [],
}: TeachersStaffTabProps) {
  const [filterType, setFilterType] = useState<'all' | 'teacher' | 'staff'>('all');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTarget, setEditingTarget] = useState<{ id: string; category: 'Teacher' | 'Staff' } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [newMember, setNewMember] = useState({
    memberType: 'Teacher' as 'Teacher' | 'Staff',
    name: '',
    designation: '',
    classOrDept: '',
    email: '',
    phone: '',
    experience: '3 Years',
    qualification: '',
    salary: '40000',
    status: 'Active',
    subjects: [] as string[],
  });

  const allSchoolSubjectNames = getSubjectsForClass(subjects);

  const resetMemberForm = () => {
    setEditingTarget(null);
    setNewMember({
      memberType: 'Teacher',
      name: '',
      designation: '',
      classOrDept: '',
      email: '',
      phone: '',
      experience: '3 Years',
      qualification: '',
      salary: '40000',
      status: 'Active',
      subjects: [],
    });
  };

  const openAddModal = () => {
    setActionError(null);
    resetMemberForm();
    setShowAddModal(true);
  };

  const openEditModal = (member: any) => {
    setActionError(null);
    const category: 'Teacher' | 'Staff' = member._category === 'Staff' ? 'Staff' : 'Teacher';
    setEditingTarget({ id: member.id, category });
    setNewMember({
      memberType: category,
      name: member.name || '',
      designation: member.designation || '',
      classOrDept: category === 'Teacher' ? (member.classTeacher || '') : (member.department || ''),
      email: member.email || '',
      phone: member.phone || '',
      experience: member.experience || '3 Years',
      qualification: member.qualification || '',
      salary: String(member.salary ?? (category === 'Teacher' ? '40000' : '30000')),
      status: member.status || 'Active',
      subjects: Array.isArray(member.subjects) ? member.subjects : [],
    });
    setShowAddModal(true);
  };

  const combined = [
    ...teachers.map(t => ({ ...t, _category: 'Teacher' as const })),
    ...staff.map(s => ({ ...s, _category: 'Staff' as const }))
  ];

  const filtered = combined.filter(m => {
    const matchCategory =
      filterType === 'all' ||
      (filterType === 'teacher' && m._category === 'Teacher') ||
      (filterType === 'staff' && m._category === 'Staff');
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      m.name?.toLowerCase().includes(q) ||
      m.designation?.toLowerCase().includes(q) ||
      m.email?.toLowerCase().includes(q) ||
      m.id?.toLowerCase().includes(q);
    return matchCategory && matchSearch;
  });

  const handleDelete = async (id: string, category: 'Teacher' | 'Staff') => {
    setActionError(null);
    if (category === 'Teacher') {
      const res = await api.deleteTeacherSecure(id);
      if (!res.ok && !res.networkError) {
        setActionError(res.message || 'Failed to delete teacher from database.');
        setConfirmDeleteId(null);
        return;
      }
      const updated = teachers.filter(t => t.id !== id);
      setTeachers(updated);
      if (typeof window !== 'undefined') {
        localStorage.setItem('bornomala_teachers', JSON.stringify(updated));
      }
    } else {
      const res = await api.deleteStaffSecure(id);
      if (!res.ok && !res.networkError) {
        setActionError(res.message || 'Failed to delete staff member from database.');
        setConfirmDeleteId(null);
        return;
      }
      const updated = staff.filter(s => s.id !== id);
      setStaff(updated);
      if (typeof window !== 'undefined') {
        localStorage.setItem('bornomala_staff', JSON.stringify(updated));
      }
    }
    setConfirmDeleteId(null);
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setIsSaving(true);
    const isTeacher = newMember.memberType === 'Teacher';

    if (editingTarget) {
      if (isTeacher) {
        const updatePayload = {
          name: newMember.name.trim(),
          designation: newMember.designation.trim() || 'Assistant Teacher',
          classTeacher: newMember.classOrDept.trim() || 'Subject Faculty',
          email: newMember.email.trim(),
          phone: newMember.phone.trim() || '+880 1700-000000',
          experience: newMember.experience.trim() || '2 Years',
          qualification: newMember.qualification.trim() || 'Masters',
          salary: Number(newMember.salary) || 40000,
          status: newMember.status || 'Active',
          subjects: newMember.subjects,
        };
        const res = await api.updateTeacherSecure(editingTarget.id, updatePayload);
        setIsSaving(false);
        if (!res.ok && !res.networkError) {
          setActionError(res.message || 'Failed to update teacher in database.');
          return;
        }
        const savedDoc = res.ok && res.data ? res.data : updatePayload;
        const updated = teachers.map(t => (t.id === editingTarget.id ? { ...t, ...savedDoc } : t));
        setTeachers(updated);
        if (typeof window !== 'undefined') {
          localStorage.setItem('bornomala_teachers', JSON.stringify(updated));
        }
      } else {
        const updatePayload = {
          name: newMember.name.trim(),
          designation: newMember.designation.trim() || 'Administrative Staff',
          department: newMember.classOrDept.trim() || 'Administration',
          email: newMember.email.trim(),
          phone: newMember.phone.trim() || '+880 1700-000000',
          experience: newMember.experience.trim() || '2 Years',
          qualification: newMember.qualification.trim() || 'Graduate',
          salary: Number(newMember.salary) || 30000,
          status: newMember.status || 'Active'
        };
        const res = await api.updateStaffSecure(editingTarget.id, updatePayload);
        setIsSaving(false);
        if (!res.ok && !res.networkError) {
          setActionError(res.message || 'Failed to update staff member in database.');
          return;
        }
        const savedDoc = res.ok && res.data ? res.data : updatePayload;
        const updated = staff.map(s => (s.id === editingTarget.id ? { ...s, ...savedDoc } : s));
        setStaff(updated);
        if (typeof window !== 'undefined') {
          localStorage.setItem('bornomala_staff', JSON.stringify(updated));
        }
      }
      resetMemberForm();
      setShowAddModal(false);
      return;
    }

    const colors = ['#4f46e5', '#0d9488', '#ec4899', '#10b981', '#f97316', '#0284c7', '#8b5cf6'];
    const avatarBg = colors[Math.floor(Math.random() * colors.length)];

    if (isTeacher) {
      const id = `T-${String(teachers.length + 1).padStart(2, '0')}-${Date.now().toString().slice(-3)}`;
      const payload = {
        id,
        name: newMember.name.trim(),
        designation: newMember.designation.trim() || 'Assistant Teacher',
        classTeacher: newMember.classOrDept.trim() || 'Subject Faculty',
        email: newMember.email.trim(),
        phone: newMember.phone.trim() || '+880 1700-000000',
        experience: newMember.experience.trim() || '2 Years',
        qualification: newMember.qualification.trim() || 'Masters',
        status: 'Active',
        avatarBg,
        salary: Number(newMember.salary) || 40000,
        joiningDate: new Date().toISOString().split('T')[0],
        subjects: newMember.subjects
      };
      const res = await api.createTeacherSecure(payload);
      setIsSaving(false);
      if (!res.ok && !res.networkError) {
        setActionError(res.message || 'Failed to save teacher to database.');
        return;
      }
      const created = res.ok && res.data ? res.data : payload;
      const updated = [created, ...teachers];
      setTeachers(updated);
      if (typeof window !== 'undefined') {
        localStorage.setItem('bornomala_teachers', JSON.stringify(updated));
      }
    } else {
      const id = `S-${String(staff.length + 1).padStart(2, '0')}-${Date.now().toString().slice(-3)}`;
      const payload = {
        id,
        type: 'Staff',
        name: newMember.name.trim(),
        designation: newMember.designation.trim() || 'Administrative Staff',
        department: newMember.classOrDept.trim() || 'Administration',
        email: newMember.email.trim(),
        phone: newMember.phone.trim() || '+880 1700-000000',
        experience: newMember.experience.trim() || '2 Years',
        qualification: newMember.qualification.trim() || 'Graduate',
        status: 'Active',
        avatarBg,
        salary: Number(newMember.salary) || 30000,
        joiningDate: new Date().toISOString().split('T')[0]
      };
      const res = await api.createStaffSecure(payload);
      setIsSaving(false);
      if (!res.ok && !res.networkError) {
        setActionError(res.message || 'Failed to save staff member to database.');
        return;
      }
      const created = res.ok && res.data ? res.data : payload;
      const updated = [created, ...staff];
      setStaff(updated);
      if (typeof window !== 'undefined') {
        localStorage.setItem('bornomala_staff', JSON.stringify(updated));
      }
    }

    resetMemberForm();
    setShowAddModal(false);
  };

  return (
    <div className="space-y-5">
      {actionError && (
        <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-bold flex items-center justify-between">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} className="text-red-500 hover:text-red-700"><X size={14} /></button>
        </div>
      )}
      {/* Top Action & Filter Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2">
          <div className="flex flex-wrap items-center bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl p-1 text-xs font-bold gap-1">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg transition ${filterType === 'all' ? 'bg-indigo-600 text-white shadow' : 'text-gray-500 hover:text-gray-800 dark:hover:text-slate-200'}`}
            >
              All ({teachers.length + staff.length})
            </button>
            <button
              onClick={() => setFilterType('teacher')}
              className={`px-3 py-1.5 rounded-lg transition ${filterType === 'teacher' ? 'bg-indigo-600 text-white shadow' : 'text-gray-500 hover:text-gray-800 dark:hover:text-slate-200'}`}
            >
              Teachers ({teachers.length})
            </button>
            <button
              onClick={() => setFilterType('staff')}
              className={`px-3 py-1.5 rounded-lg transition ${filterType === 'staff' ? 'bg-teal-600 text-white shadow' : 'text-gray-500 hover:text-gray-800 dark:hover:text-slate-200'}`}
            >
              Staff ({staff.length})
            </button>
          </div>

          <div className="relative flex-1 sm:flex-initial">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search teacher or staff..."
              className="pl-9 pr-4 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl text-xs sm:text-sm w-full sm:w-56 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <button
          onClick={openAddModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow transition"
        >
          <UserPlus size={16} />
          <span>Add Teacher / Staff</span>
        </button>
      </div>

      {/* Member Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 text-center border border-gray-100 dark:border-slate-800 text-gray-400 text-sm">
          No matching teachers or staff members found.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m: any) => {
            const isConfirming = confirmDeleteId === m.id;
            return (
              <div
                key={m.id}
                className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-gray-100 dark:border-slate-800 shadow-sm space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div
                      className="w-12 h-12 rounded-2xl overflow-hidden flex items-center justify-center text-white font-bold shrink-0"
                      style={!m.photoUrl ? { background: m.avatarBg || '#4f46e5' } : undefined}
                    >
                      {m.photoUrl ? (
                        <img
                          src={m.photoUrl}
                          alt={m.name}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        m.name?.replace(/^(Mr\.|Ms\.|Md\.)\s*/i, '').slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-gray-800 dark:text-slate-100 truncate text-sm">{m.name}</p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            m._category === 'Teacher'
                              ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                              : 'bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300'
                          }`}
                        >
                          {m._category}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 truncate">{m.designation}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700">
                          {m.status || 'Active'}
                        </span>
                        <span className="text-[10px] font-mono text-gray-400">{m.id}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-gray-600 dark:text-slate-300 pt-2 border-t border-gray-100 dark:border-slate-800">
                    <p className="flex items-center gap-2 truncate">
                      <School size={13} className="text-indigo-600 shrink-0" />
                      <span>{m._category === 'Teacher' ? m.classTeacher : m.department}</span>
                    </p>
                    <p className="flex items-center gap-2 truncate">
                      <Mail size={13} className="text-indigo-600 shrink-0" />
                      <span>{m.email}</span>
                    </p>
                    <p className="flex items-center gap-2 truncate">
                      <Phone size={13} className="text-indigo-600 shrink-0" />
                      <span>{m.phone}</span>
                    </p>
                    <p className="flex items-center gap-2 truncate">
                      <Briefcase size={13} className="text-indigo-600 shrink-0" />
                      <span>{m.experience} &bull; {m.qualification?.split(',')[0]}</span>
                    </p>
                    {m.salary && (
                      <p className="flex items-center gap-2 font-bold text-indigo-600 dark:text-indigo-400">
                        <DollarSign size={13} className="shrink-0" />
                        <span>৳{Number(m.salary).toLocaleString()}/month</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Edit & Delete Footer */}
                <div className="pt-2 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  {isConfirming ? (
                    <div className="flex items-center gap-1.5 w-full justify-between bg-red-50 dark:bg-red-950/40 px-3 py-1.5 rounded-xl border border-red-200 dark:border-red-900">
                      <span className="text-[11px] font-bold text-red-700 dark:text-red-300">
                        Delete {m._category}?
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleDelete(m.id, m._category)}
                          className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1"
                        >
                          <Check size={12} /> Yes
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-slate-200 rounded-lg text-[11px] font-bold"
                        >
                          No
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(m)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-transparent hover:border-indigo-200 transition"
                      >
                        <Edit3 size={14} />
                        <span>Edit {m._category}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(m.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 border border-transparent hover:border-red-200 transition"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Teacher / Staff Modal (Close via X/Cancel only) */}
      <AppDialog
        open={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          resetMemberForm();
        }}
        titleId="add-member-dialog-title"
        title={
          editingTarget
            ? `Edit ${editingTarget.category} Information`
            : 'Add Teacher or Staff Member'
        }
        subtitle={
          editingTarget
            ? `Update details for ${editingTarget.id}`
            : 'Select Staff role from presets or write a custom role'
        }
        maxWidthClass="max-w-lg"
        allowBackdropClose={false}
        headerClassName="bg-indigo-700 text-white"
      >
        <form onSubmit={handleSaveMember} className="space-y-4 text-xs sm:text-sm">
          {!editingTarget && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              {(['Teacher', 'Staff'] as const).map(type => (
                <button
                  type="button"
                  key={type}
                  onClick={() => setNewMember({ ...newMember, memberType: type, designation: '' })}
                  className={`py-2 rounded-lg font-bold transition ${
                    newMember.memberType === type
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-gray-600 dark:text-slate-300'
                  }`}
                >
                  {type === 'Teacher' ? '👨‍🏫 Teacher (Faculty)' : '💼 Staff (Support / Role)'}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="text-xs text-gray-500 block mb-1">Full Name *</label>
              <input
                required
                value={newMember.name}
                onChange={e => setNewMember({ ...newMember, name: e.target.value })}
                placeholder="e.g. Dr. Kamrul Hasan"
                className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
              />
            </div>

            {newMember.memberType === 'Staff' ? (
              <div className="sm:col-span-2 space-y-2">
                <label className="text-xs font-bold text-gray-600 dark:text-slate-300 block">
                  Staff Role / Designation (Select Preset or Write Custom) *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={
                      STAFF_ROLE_PRESETS.includes(newMember.designation)
                        ? newMember.designation
                        : '__custom__'
                    }
                    onChange={e => {
                      const val = e.target.value;
                      setNewMember({
                        ...newMember,
                        designation: val === '__custom__' ? '' : val
                      });
                    }}
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none font-semibold"
                  >
                    <option value="__custom__">-- Custom Role (Write Manually) --</option>
                    {STAFF_ROLE_PRESETS.map(roleName => (
                      <option key={roleName} value={roleName}>
                        {roleName}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    value={newMember.designation}
                    onChange={e => setNewMember({ ...newMember, designation: e.target.value })}
                    placeholder="Write role (e.g. Peon, Block Teacher)"
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="text-xs text-gray-500 block mb-1">Designation *</label>
                <input
                  required
                  value={newMember.designation}
                  onChange={e => setNewMember({ ...newMember, designation: e.target.value })}
                  placeholder="Senior Teacher (Biology)"
                  className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                />
              </div>
            )}

            <div>
              <label className="text-xs text-gray-500 block mb-1">
                {newMember.memberType === 'Teacher' ? 'Assigned Class / Subject' : 'Department'}
              </label>
              <input
                value={newMember.classOrDept}
                onChange={e => setNewMember({ ...newMember, classOrDept: e.target.value })}
                placeholder={newMember.memberType === 'Teacher' ? 'Class 9 - Section A' : 'Administration'}
                className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={newMember.email}
                onChange={e => setNewMember({ ...newMember, email: e.target.value })}
                placeholder="name@bornomala.edu.bd"
                className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Phone Number</label>
              <input
                value={newMember.phone}
                onChange={e => setNewMember({ ...newMember, phone: e.target.value })}
                placeholder="+880 1711-000000"
                className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Monthly Salary (৳)</label>
              <input
                type="number"
                value={newMember.salary}
                onChange={e => setNewMember({ ...newMember, salary: e.target.value })}
                className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Experience</label>
              <input
                value={newMember.experience}
                onChange={e => setNewMember({ ...newMember, experience: e.target.value })}
                placeholder="5 Years"
                className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Qualification</label>
              <input
                value={newMember.qualification}
                onChange={e => setNewMember({ ...newMember, qualification: e.target.value })}
                placeholder="M.Sc, DU"
                className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
              />
            </div>
            {editingTarget && (
              <div>
                <label className="text-xs text-gray-500 block mb-1">Status</label>
                <select
                  value={newMember.status}
                  onChange={e => setNewMember({ ...newMember, status: e.target.value })}
                  className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none font-semibold"
                >
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                </select>
              </div>
            )}
          </div>

          {newMember.memberType === 'Teacher' && allSchoolSubjectNames.length > 0 && (
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <label className="text-xs font-bold text-gray-600 dark:text-slate-300 block">
                Teaching Subjects (Select from School Subjects)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {allSchoolSubjectNames.map(subName => {
                  const selected = newMember.subjects.includes(subName);
                  return (
                    <button
                      key={subName}
                      type="button"
                      onClick={() =>
                        setNewMember(prev => ({
                          ...prev,
                          subjects: selected
                            ? prev.subjects.filter(s => s !== subName)
                            : [...prev.subjects, subName],
                        }))
                      }
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition ${
                        selected
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700'
                      }`}
                    >
                      {selected && <Check size={11} />}
                      <span>{subName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowAddModal(false);
                resetMemberForm();
              }}
              className="px-4 py-2 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl font-bold shadow transition"
            >
              {isSaving
                ? 'Saving to MongoDB...'
                : editingTarget
                ? `Save ${newMember.memberType} Changes`
                : `Confirm & Save ${newMember.memberType}`}
            </button>
          </div>
        </form>
      </AppDialog>
    </div>
  );
}
