'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert, Users, UserPlus, GraduationCap, Briefcase, KeyRound,
  Eye, EyeOff, Save, Trash2, CheckCircle2, AlertCircle, Lock, Unlock,
  LogOut, Sun, Moon, ExternalLink, Search, History, Phone, Mail,
  Award, Calendar, Building2, BookOpen, RefreshCw, Smartphone, Check, XCircle
} from 'lucide-react';
import { api } from '@/lib/api';
import AppDialog from '@/components/shared/AppDialog';
import { clearStoredSession } from '@/components/shared/AutoLogoutBanner';
import { getAuthSessionRaw, getAuthToken, setAuthSession, setAuthToken } from '@/lib/authSession';
import { useHistoryBackClose, useUrlTab } from '@/lib/useUrlTab';

type UserDraft = {
  userId: string;
  password: string;
  role: string;
  name: string;
  department: string;
};

type ConfirmDeleteState = {
  open: boolean;
  user: any | null;
};

function getRowKey(u: any): string {
  return String(u._id || u.id || u.userId || '');
}

function normalizePersonName(name?: string): string {
  if (!name) return '';
  return name
    .toLowerCase()
    .replace(/^(mr\.?|ms\.?|mrs\.?|dr\.?|md\.?)\s+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchTeacherProfile(user: any, teacher: any): boolean {
  if (!user || !teacher) return false;
  if (user.teacherId && teacher.id && user.teacherId === teacher.id) return true;
  if (user.email && teacher.email && user.email.toLowerCase() === teacher.email.toLowerCase()) return true;
  const uNorm = normalizePersonName(user.name);
  const tNorm = normalizePersonName(teacher.name);
  return Boolean(uNorm && tNorm && uNorm === tNorm);
}

function matchStaffProfile(user: any, member: any): boolean {
  if (!user || !member) return false;
  if (user.staffId && member.id && user.staffId === member.id) return true;
  if (user.email && member.email && user.email.toLowerCase() === member.email.toLowerCase()) return true;
  const uNorm = normalizePersonName(user.name);
  const sNorm = normalizePersonName(member.name);
  return Boolean(uNorm && sNorm && uNorm === sNorm);
}

function isAccountAssistantRole(member: any): boolean {
  const desig = String(member?.designation || '').trim();
  return /account\s*assistant/i.test(desig);
}

const SUPER_ADMIN_VIEWS = ['all', 'teachers', 'accountants', 'admins', 'root', 'audit'] as const;
type SuperAdminView = (typeof SUPER_ADMIN_VIEWS)[number];

export default function SuperAdminPortalPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [activeView, setActiveView] = useUrlTab<SuperAdminView>('all', SUPER_ADMIN_VIEWS, 'view');

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [schoolSettings, setSchoolSettings] = useState<any>(null);
  const [processingBkash, setProcessingBkash] = useState(false);

  const [drafts, setDrafts] = useState<Record<string, UserDraft>>({});
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Dialog states
  const [teacherInfoPopup, setTeacherInfoPopup] = useState<{ user: any; profile: any | null } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ConfirmDeleteState>({ open: false, user: null });
  const [isDeleting, setIsDeleting] = useState(false);

  const [isAddTeacherOpen, setIsAddTeacherOpen] = useState(false);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [selectedUnassignedTeacher, setSelectedUnassignedTeacher] = useState<any | null>(null);
  const [newTeacherId, setNewTeacherId] = useState('');
  const [newTeacherPassword, setNewTeacherPassword] = useState('');
  const [showNewTeacherPass, setShowNewTeacherPass] = useState(false);

  const [isAddAccountantOpen, setIsAddAccountantOpen] = useState(false);
  const [accountantSearch, setAccountantSearch] = useState('');
  const [selectedUnassignedAccountant, setSelectedUnassignedAccountant] = useState<any | null>(null);
  const [newAccountantId, setNewAccountantId] = useState('');
  const [newAccountantPassword, setNewAccountantPassword] = useState('');
  const [showNewAccountantPass, setShowNewAccountantPass] = useState(false);

  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);
  const [newStaffForm, setNewStaffForm] = useState({
    name: '',
    role: 'Admin' as 'Admin',
    department: '',
    userId: '',
    password: ''
  });
  const [showNewStaffPass, setShowNewStaffPass] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [confirmRootSave, setConfirmRootSave] = useState<{ open: boolean; targetUser: any | null }>({
    open: false,
    targetUser: null
  });

  const showToast = (type: 'success' | 'error', text: string) => {
    setBannerMsg({ type, text });
  };

  const syncDraftsFromUsers = useCallback((list: any[]) => {
    const next: Record<string, UserDraft> = {};
    for (const u of list) {
      const k = getRowKey(u);
      next[k] = {
        userId: u.userId || u.email || u.phone || '',
        password: u.visiblePassword || '',
        role: u.role || 'Teacher',
        name: u.name || '',
        department: u.department || ''
      };
    }
    setDrafts(next);
  }, []);

  const loadPortalData = useCallback(async () => {
    const [usersRes, teachersRes, staffRes, logsRes, settingsRes] = await Promise.all([
      api.getUsersSecure(),
      api.getTeachersSecure(),
      api.getStaffSecure(),
      api.getUserAuditLogsSecure(),
      api.getSettingsSecure()
    ]);

    if (!usersRes.ok && (usersRes.status === 401 || usersRes.status === 403)) {
      clearStoredSession();
      router.replace('/login');
      return;
    }

    if (usersRes.ok && Array.isArray(usersRes.data)) {
      setUsers(usersRes.data);
      syncDraftsFromUsers(usersRes.data);
    }
    if (teachersRes.ok && Array.isArray(teachersRes.data)) {
      setTeachers(teachersRes.data);
    }
    if (staffRes.ok && Array.isArray(staffRes.data)) {
      setStaff(staffRes.data);
    }
    if (logsRes.ok && Array.isArray(logsRes.data)) {
      setAuditLogs(logsRes.data);
    }
    if (settingsRes.ok && settingsRes.data) {
      setSchoolSettings(settingsRes.data);
    }
  }, [router, syncDraftsFromUsers]);

  const handleApproveBkash = async () => {
    if (processingBkash) return;
    setProcessingBkash(true);
    const res = await api.approveBkashChangeSecure();
    setProcessingBkash(false);
    if (!res.ok) {
      showToast('error', res.message || 'Failed to approve bKash number change in MongoDB.');
      return;
    }
    if (res.data) {
      setSchoolSettings(res.data);
      if (typeof window !== 'undefined') {
        localStorage.setItem('bornomala_settings', JSON.stringify(res.data));
      }
    }
    showToast('success', `Approved in MongoDB! Public Fee Payment bKash number is now ${res.data?.bkashNumber || ''}.`);
    await loadPortalData();
  };

  const handleRejectBkash = async () => {
    if (processingBkash) return;
    setProcessingBkash(true);
    const res = await api.rejectBkashChangeSecure();
    setProcessingBkash(false);
    if (!res.ok) {
      showToast('error', res.message || 'Failed to reject bKash number change in MongoDB.');
      return;
    }
    if (res.data) {
      setSchoolSettings(res.data);
      if (typeof window !== 'undefined') {
        localStorage.setItem('bornomala_settings', JSON.stringify(res.data));
      }
    }
    showToast('success', 'Rejected bKash change request in MongoDB. Previous number remains active.');
    await loadPortalData();
  };

  useEffect(() => {
    let active = true;
    async function verifyAndBoot() {
      if (typeof window === 'undefined') return;
      const savedTheme = localStorage.getItem('theme');
      if (savedTheme === 'dark') {
        setDarkMode(true);
        document.documentElement.classList.add('dark');
      }

      const token = getAuthToken();
      const sessionRaw = getAuthSessionRaw();
      if (!token || !sessionRaw) {
        clearStoredSession();
        router.replace('/login');
        return;
      }

      try {
        const parsed = JSON.parse(sessionRaw);
        if (!parsed?.isLoggedIn || parsed.role !== 'SuperAdmin') {
          router.replace('/login');
          return;
        }
      } catch {
        clearStoredSession();
        router.replace('/login');
        return;
      }

      const meRes = await api.getMeSecure();
      const verifiedUser = meRes.data?.user || meRes.data;
      if (!active) return;

      if (!meRes.ok || verifiedUser?.role !== 'SuperAdmin') {
        clearStoredSession();
        router.replace('/login');
        return;
      }

      setCurrentUser(verifiedUser);
      setAuthorized(true);
      await loadPortalData();
      if (active) setLoading(false);
    }
    verifyAndBoot();
    return () => {
      active = false;
    };
  }, [router, loadPortalData]);

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };

  const handleLogout = () => {
    clearStoredSession();
    router.push('/');
  };

  const teacherUsers = useMemo(() => users.filter(u => u.role === 'Teacher'), [users]);
  const accountantUsers = useMemo(() => users.filter(u => u.role === 'Accountant'), [users]);
  const adminUsers = useMemo(() => users.filter(u => u.role === 'Admin'), [users]);
  const superAdminUsers = useMemo(() => users.filter(u => u.role === 'SuperAdmin'), [users]);

  const unassignedTeachers = useMemo(() => {
    return teachers.filter(t => !teacherUsers.some(u => matchTeacherProfile(u, t)));
  }, [teachers, teacherUsers]);

  const filteredUnassignedTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    if (!q) return unassignedTeachers;
    return unassignedTeachers.filter(
      t =>
        t.name?.toLowerCase().includes(q) ||
        t.designation?.toLowerCase().includes(q) ||
        t.id?.toLowerCase().includes(q)
    );
  }, [unassignedTeachers, teacherSearch]);

  const accountAssistantStaff = useMemo(
    () => staff.filter(isAccountAssistantRole),
    [staff]
  );

  const unassignedAccountAssistants = useMemo(() => {
    return accountAssistantStaff.filter(m => !accountantUsers.some(u => matchStaffProfile(u, m)));
  }, [accountAssistantStaff, accountantUsers]);

  const filteredUnassignedAccountants = useMemo(() => {
    const q = accountantSearch.trim().toLowerCase();
    if (!q) return unassignedAccountAssistants;
    return unassignedAccountAssistants.filter(
      m =>
        m.name?.toLowerCase().includes(q) ||
        m.designation?.toLowerCase().includes(q) ||
        m.id?.toLowerCase().includes(q)
    );
  }, [unassignedAccountAssistants, accountantSearch]);

  const updateDraft = (key: string, field: keyof UserDraft, value: string) => {
    setDrafts(prev => ({
      ...prev,
      [key]: {
        ...(prev[key] || { userId: '', password: '', role: 'Teacher', name: '', department: '' }),
        [field]: value
      }
    }));
  };

  const togglePasswordVisibility = (key: string) => {
    setVisiblePasswords(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveCredentials = async (userObj: any) => {
    const key = getRowKey(userObj);
    const draft = drafts[key];
    if (!draft) return;

    const cleanId = draft.userId.trim();
    if (!cleanId) {
      showToast('error', 'Login ID cannot be empty.');
      return;
    }

    const passwordChanged = draft.password !== (userObj.visiblePassword || '');
    if (passwordChanged && draft.password.length < 4) {
      showToast('error', 'New password must be at least 4 characters long.');
      return;
    }

    const payload: Record<string, any> = {
      userId: cleanId
    };
    if (passwordChanged && draft.password) {
      payload.password = draft.password;
    }
    if (userObj.role !== 'Teacher' && userObj.role !== 'SuperAdmin' && draft.role) {
      payload.role = draft.role;
    }
    if (draft.name && draft.name.trim() !== userObj.name) {
      payload.name = draft.name.trim();
    }

    setSavingKey(key);
    try {
      const res = await api.updateUserCredentialsSecure(key, payload);
      if (!res.ok) {
        showToast('error', res.message || 'Failed to update credentials.');
        return;
      }

      if (res.refreshedToken && typeof window !== 'undefined') {
        setAuthToken(res.refreshedToken);
        const raw = getAuthSessionRaw();
        if (raw) {
          const parsed = JSON.parse(raw);
          setAuthSession({
            ...parsed,
            userId: res.data?.userId || cleanId,
            email: res.data?.email || res.data?.userId || cleanId,
            name: res.data?.name || parsed.name
          });
        }
        if (res.data) setCurrentUser(res.data);
      }

      await loadPortalData();
      showToast('success', `Credentials updated securely for ${res.data?.name || userObj.name} (${cleanId}).`);
    } finally {
      setSavingKey(null);
      setConfirmRootSave({ open: false, targetUser: null });
    }
  };

  const handleToggleStatus = async (userObj: any) => {
    const key = getRowKey(userObj);
    const nextStatus = userObj.status === 'Suspended' ? 'Active' : 'Suspended';
    const res = await api.updateUserStatusSecure(key, nextStatus);
    if (!res.ok) {
      showToast('error', res.message || 'Unable to change status.');
      return;
    }
    await loadPortalData();
    showToast('success', `${userObj.name} is now ${nextStatus}.`);
  };

  const handleConfirmDeleteUser = async () => {
    const target = confirmDelete.user;
    if (!target) return;
    setIsDeleting(true);
    try {
      const key = getRowKey(target);
      const res = await api.deleteUserSecure(key);
      if (!res.ok) {
        showToast('error', res.message || 'Failed to delete user credentials.');
        return;
      }
      setConfirmDelete({ open: false, user: null });
      await loadPortalData();
      showToast(
        'success',
        target.role === 'Teacher'
          ? `Removed login credentials for ${target.name}. Teacher profile remains in Admin directory and can be re-added anytime.`
          : `Removed login account for ${target.name}.`
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAssignTeacherCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!selectedUnassignedTeacher) {
      setModalError('Please select a teacher first.');
      return;
    }
    const cleanId = newTeacherId.trim();
    if (!cleanId || newTeacherPassword.length < 4) {
      setModalError('Please enter a valid Login ID and a password (min 4 characters).');
      return;
    }

    setIsCreating(true);
    try {
      const res = await api.createUserSecure({
        teacherId: selectedUnassignedTeacher.id,
        name: selectedUnassignedTeacher.name,
        userId: cleanId,
        email: cleanId.includes('@') ? cleanId.toLowerCase() : undefined,
        password: newTeacherPassword,
        role: 'Teacher',
        department: selectedUnassignedTeacher.designation
      });

      if (!res.ok) {
        const msg =
          res.status === 401
            ? 'Session expired or unauthorized. Please log out and sign in as Super Admin again.'
            : res.message || 'Could not assign credentials.';
        setModalError(msg);
        showToast('error', msg);
        return;
      }

      setModalError(null);
      setIsAddTeacherOpen(false);
      setSelectedUnassignedTeacher(null);
      setNewTeacherId('');
      setNewTeacherPassword('');
      await loadPortalData();
      showToast('success', `Login credentials created for ${selectedUnassignedTeacher.name} (ID: ${cleanId}).`);
    } finally {
      setIsCreating(false);
    }
  };

  const handleAssignAccountantCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!selectedUnassignedAccountant) {
      setModalError('Please select an Account Assistant first.');
      return;
    }
    const cleanId = newAccountantId.trim();
    if (!cleanId || newAccountantPassword.length < 4) {
      setModalError('Please enter a valid Login ID and a password (min 4 characters).');
      return;
    }

    setIsCreating(true);
    try {
      const res = await api.createUserSecure({
        staffId: selectedUnassignedAccountant.id,
        name: selectedUnassignedAccountant.name,
        userId: cleanId,
        email: cleanId.includes('@') ? cleanId.toLowerCase() : undefined,
        password: newAccountantPassword,
        role: 'Accountant',
        department: selectedUnassignedAccountant.designation || 'Finance & Accounts'
      });

      if (!res.ok) {
        const msg =
          res.status === 401
            ? 'Session expired or unauthorized. Please log out and sign in as Super Admin again.'
            : res.message || 'Could not assign Accountant credentials.';
        setModalError(msg);
        showToast('error', msg);
        return;
      }

      setModalError(null);
      setIsAddAccountantOpen(false);
      setSelectedUnassignedAccountant(null);
      setNewAccountantId('');
      setNewAccountantPassword('');
      await loadPortalData();
      showToast('success', `Accountant login created for ${selectedUnassignedAccountant.name} (ID: ${cleanId}).`);
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreateAdminStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    const cleanName = newStaffForm.name.trim();
    const cleanId = newStaffForm.userId.trim();
    if (!cleanName || !cleanId || newStaffForm.password.length < 4) {
      setModalError('Name, Login ID (email/phone/any), and password (min 4 characters) are required.');
      return;
    }

    setIsCreating(true);
    try {
      const res = await api.createUserSecure({
        name: cleanName,
        role: 'Admin',
        department: newStaffForm.department.trim() || 'Administration',
        userId: cleanId,
        email: cleanId.includes('@') ? cleanId.toLowerCase() : undefined,
        password: newStaffForm.password
      });

      if (!res.ok) {
        const msg =
          res.status === 401
            ? 'Session expired or unauthorized. Please log out and sign in as Super Admin again.'
            : res.message || 'Failed to create Admin account.';
        setModalError(msg);
        showToast('error', msg);
        return;
      }

      setModalError(null);
      setIsAddStaffOpen(false);
      setNewStaffForm({ name: '', role: 'Admin', department: '', userId: '', password: '' });
      await loadPortalData();
      showToast('success', `Created Admin account for ${cleanName} (ID: ${cleanId}).`);
    } finally {
      setIsCreating(false);
    }
  };

  if (!authorized || loading) {
    return (
      <div className="min-h-dvh bg-slate-950 text-white flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 rounded-2xl bg-rose-600/20 border border-rose-500/40 flex items-center justify-center mb-4">
          <ShieldAlert className="w-6 h-6 text-rose-400 animate-pulse" />
        </div>
        <p className="text-sm font-bold tracking-wide text-slate-300">
          Verifying Super Admin Cryptographic Session...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100">
      {/* Sticky Security Header */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md text-white border-b border-rose-500/30 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-600 to-indigo-700 flex items-center justify-center shadow-md shrink-0">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
                  Super Admin Control Portal
                </h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-400/30">
                  AES-256-GCM + Bcrypt
                </span>
              </div>
              <p className="text-[11px] text-slate-300 truncate">
                Exclusive Identity &amp; Credential Authority • Logged in as {currentUser?.name || 'Super Admin'} ({currentUser?.userId || 'Root'})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadPortalData}
              title="Refresh Data"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle dark mode"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Website</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white transition shadow"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Navigation Filter Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-2.5 flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All User Management', icon: Users },
            { id: 'teachers', label: `i. Teachers (${teacherUsers.length})`, icon: GraduationCap },
            { id: 'accountants', label: `ii. Accountants (${accountantUsers.length})`, icon: Briefcase },
            { id: 'admins', label: `iii. Admins (${adminUsers.length})`, icon: ShieldAlert },
            { id: 'root', label: 'iv. Super Admin', icon: KeyRound },
            { id: 'audit', label: `Audit Logs (${auditLogs.length})`, icon: History }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tab.id as any)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Global Status Banner */}
        {bannerMsg && (
          <div
            role="status"
            className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold shadow-sm ${
              bannerMsg.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {bannerMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{bannerMsg.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerMsg(null)}
              className="text-xs font-bold underline opacity-80 hover:opacity-100 shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* bKash Number Approval Messages from Admin */}
        {schoolSettings?.bkashRequestStatus === 'pending' && schoolSettings?.bkashPendingNumber ? (
          <section className="bg-gradient-to-r from-pink-50 via-amber-50/70 to-white dark:from-pink-950/40 dark:via-amber-950/20 dark:to-slate-900 border-2 border-pink-300 dark:border-pink-800 rounded-2xl p-4 sm:p-5 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#E2136E] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-[10px] font-extrabold uppercase tracking-wider">
                    Approval Request Message
                  </span>
                  {schoolSettings.bkashRequestedAt && (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {schoolSettings.bkashRequestedAt}
                    </span>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  {schoolSettings.bkashRequestedBy || 'Admin'} requested to change Fee Payment bKash Number
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Current Active:{' '}
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {schoolSettings.bkashNumber || '01819-876543'}
                  </span>{' '}
                  &rarr; Requested New Number:{' '}
                  <span className="font-mono font-black text-[#E2136E] dark:text-pink-400 text-sm">
                    {schoolSettings.bkashPendingNumber}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={processingBkash}
                onClick={handleApproveBkash}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow-sm transition"
              >
                <Check className="w-4 h-4" />
                <span>{processingBkash ? 'Processing...' : 'Approve New Number'}</span>
              </button>
              <button
                type="button"
                disabled={processingBkash}
                onClick={handleRejectBkash}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow-sm transition"
              >
                <XCircle className="w-4 h-4" />
                <span>Reject</span>
              </button>
            </div>
          </section>
        ) : (
          <section className="bg-white dark:bg-slate-900 border border-pink-200/80 dark:border-pink-900/50 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-pink-100 dark:bg-pink-950/60 text-[#E2136E] dark:text-pink-400 flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                  Fee Payment bKash Approval Messages
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  No pending bKash number change requests from Admin right now.
                </p>
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-pink-50 dark:bg-pink-950/40 border border-pink-200 dark:border-pink-900 text-xs">
              <span className="text-slate-500 dark:text-slate-400 mr-1.5">Active Number:</span>
              <span className="font-mono font-black text-[#E2136E] dark:text-pink-300">
                {schoolSettings?.bkashNumber || '01819-876543'}
              </span>
            </div>
          </section>
        )}

        {/* Quick KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
            <p className="text-xs font-bold text-slate-500 uppercase">Teacher Credentials</p>
            <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">{teacherUsers.length}</p>
            <p className="text-[11px] text-slate-500 mt-1">{unassignedTeachers.length} awaiting setup</p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
            <p className="text-xs font-bold text-slate-500 uppercase">Accountant Credentials</p>
            <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{accountantUsers.length}</p>
            <p className="text-[11px] text-slate-500 mt-1">{unassignedAccountAssistants.length} Account Assistants waiting</p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
            <p className="text-xs font-bold text-slate-500 uppercase">Admin Accounts</p>
            <p className="text-2xl font-black text-teal-600 dark:text-teal-400 mt-1">{adminUsers.length}</p>
            <p className="text-[11px] text-slate-500 mt-1">{superAdminUsers.length} Root &bull; {auditLogs.length} audits</p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
            <p className="text-xs font-bold text-slate-500 uppercase">Root Accounts</p>
            <p className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">{superAdminUsers.length}</p>
            <p className="text-[11px] text-slate-500 mt-1">Protected from deletion</p>
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════════════
            i. TEACHER SECTION
        ════════════════════════════════════════════════════════════════════ */}
        {(activeView === 'all' || activeView === 'teachers') && (
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-indigo-50/50 dark:bg-indigo-950/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                    i. Teacher Credential Management
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Click any teacher&apos;s name to inspect full profile details. Set or edit Login ID &amp; Password inline.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setSelectedUnassignedTeacher(null);
                  setNewTeacherId('');
                  setNewTeacherPassword('');
                  setTeacherSearch('');
                  setIsAddTeacherOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition"
              >
                <UserPlus className="w-4 h-4" />
                <span>Add Teacher</span>
                <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[11px] font-black">
                  {unassignedTeachers.length}
                </span>
              </button>
            </div>

            <div className="responsive-table-wrap">
              <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[780px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider">
                    <th scope="col" className="py-3 px-4 font-bold">Teacher Name (Click for Info)</th>
                    <th scope="col" className="py-3 px-4 font-bold">Status</th>
                    <th scope="col" className="py-3 px-4 font-bold">Login ID (Set Box)</th>
                    <th scope="col" className="py-3 px-4 font-bold">Password (Set Box)</th>
                    <th scope="col" className="py-3 px-4 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {teacherUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        No teachers have login credentials assigned yet. Click <strong>Add Teacher</strong> above to assign ID &amp; Password.
                      </td>
                    </tr>
                  ) : (
                    teacherUsers.map(u => {
                      const key = getRowKey(u);
                      const draft = drafts[key] || { userId: '', password: '', role: u.role, name: u.name, department: '' };
                      const isVis = Boolean(visiblePasswords[key]);
                      const linkedProfile = teachers.find(t => matchTeacherProfile(u, t)) || null;
                      const isSuspended = u.status === 'Suspended';

                      return (
                        <tr key={key} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => setTeacherInfoPopup({ user: u, profile: linkedProfile })}
                              className="text-left group flex items-center gap-2.5"
                            >
                              <span className="w-9 h-9 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-black text-xs flex items-center justify-center shrink-0">
                                {u.avatar || u.name?.slice(0, 2).toUpperCase()}
                              </span>
                              <div>
                                <div className="font-bold text-indigo-700 dark:text-indigo-300 group-hover:underline">
                                  {u.name}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {linkedProfile?.designation || u.department || 'Faculty Member'}
                                </div>
                              </div>
                            </button>
                          </td>

                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(u)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                                isSuspended
                                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                                  : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              }`}
                            >
                              {isSuspended ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                              <span>{u.status || 'Active'}</span>
                            </button>
                          </td>

                          <td className="py-3.5 px-4">
                            <input
                              type="text"
                              value={draft.userId}
                              onChange={e => updateDraft(key, 'userId', e.target.value)}
                              aria-label={`Login ID for ${u.name}`}
                              placeholder="Set ID / Email / Phone"
                              className="w-full min-w-[180px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                            {u.email && u.email !== draft.userId && (
                              <p className="text-[10px] text-slate-400 mt-1 truncate">
                                Current email alias: {u.email}
                              </p>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1.5 min-w-[190px]">
                              <div className="relative flex-1">
                                <input
                                  type={isVis ? 'text' : 'password'}
                                  value={draft.password}
                                  onChange={e => updateDraft(key, 'password', e.target.value)}
                                  aria-label={`Password for ${u.name}`}
                                  placeholder="Set password"
                                  className="w-full pl-3 pr-9 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                                <button
                                  type="button"
                                  onClick={() => togglePasswordVisibility(key)}
                                  aria-label={isVis ? 'Hide password' : 'Show password'}
                                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                                >
                                  {isVis ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={savingKey === key}
                                onClick={() => handleSaveCredentials(u)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold transition shadow-sm"
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>{savingKey === key ? 'Saving...' : 'Save'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDelete({ open: true, user: u })}
                                aria-label={`Delete login for ${u.name}`}
                                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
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
          </section>
        )}

        {/* ════════════════════════════════════════════════════════════════════
            ii. ACCOUNTANT CREDENTIAL MANAGEMENT (Picked from Account Assistants)
        ════════════════════════════════════════════════════════════════════ */}
        {(activeView === 'all' || activeView === 'accountants') && (
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-emerald-50/70 dark:bg-emerald-950/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                    ii. Accountant Credential Management
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Assign Accountant login credentials to staff marked as <strong>Account Assistant</strong> by Admin.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setSelectedUnassignedAccountant(null);
                  setAccountantSearch('');
                  setNewAccountantId('');
                  setNewAccountantPassword('');
                  setShowNewAccountantPass(false);
                  setIsAddAccountantOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
              >
                <UserPlus className="w-4 h-4" />
                <span>Add Accountant</span>
                <span className="px-1.5 py-0.5 rounded-full bg-white/25 text-[10px] font-black">
                  {unassignedAccountAssistants.length}
                </span>
              </button>
            </div>

            <div className="responsive-table-wrap">
              <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[780px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider">
                    <th scope="col" className="py-3 px-4 font-bold">Accountant Name (Click for Info)</th>
                    <th scope="col" className="py-3 px-4 font-bold">Status</th>
                    <th scope="col" className="py-3 px-4 font-bold">Login ID (Set Box)</th>
                    <th scope="col" className="py-3 px-4 font-bold">Password (Set Box)</th>
                    <th scope="col" className="py-3 px-4 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {accountantUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-xs text-slate-500">
                        No accountants have login credentials assigned yet. Click <strong>Add Accountant</strong> above to select an Account Assistant.
                      </td>
                    </tr>
                  ) : (
                    accountantUsers.map(u => {
                      const key = getRowKey(u);
                      const draft = drafts[key] || { userId: '', password: '', role: 'Accountant', name: u.name, department: '' };
                      const isVis = Boolean(visiblePasswords[key]);
                      const isSuspended = u.status === 'Suspended';
                      const matchedStaff = staff.find(m => matchStaffProfile(u, m)) || null;
                      const initials = String(u.name || 'AC')
                        .replace(/^(mr\.|mrs\.|ms\.|md\.|dr\.)\s+/i, '')
                        .split(/\s+/)
                        .filter(Boolean)
                        .slice(0, 2)
                        .map(w => w[0]?.toUpperCase())
                        .join('') || 'AC';

                      return (
                        <tr key={key} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => setTeacherInfoPopup({ user: u, profile: matchedStaff })}
                              className="flex items-center gap-3 text-left group"
                            >
                              <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0">
                                {initials}
                              </div>
                              <div>
                                <p className="font-bold text-emerald-700 dark:text-emerald-300 group-hover:underline">
                                  {u.name}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {matchedStaff?.designation || u.department || 'Finance & Accounts'}
                                </p>
                              </div>
                            </button>
                          </td>

                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(u)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                                isSuspended
                                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                                  : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              }`}
                            >
                              {isSuspended ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                              <span>{isSuspended ? 'Suspended' : 'Active'}</span>
                            </button>
                          </td>

                          <td className="py-3.5 px-4">
                            <input
                              type="text"
                              value={draft.userId}
                              onChange={e => updateDraft(key, 'userId', e.target.value)}
                              aria-label={`ID for ${u.name}`}
                              placeholder="Email, Phone, or Any ID"
                              className="w-full min-w-[180px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="relative min-w-[180px]">
                              <input
                                type={isVis ? 'text' : 'password'}
                                value={draft.password}
                                onChange={e => updateDraft(key, 'password', e.target.value)}
                                aria-label={`Password for ${u.name}`}
                                className="w-full pl-3 pr-9 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                              />
                              <button
                                type="button"
                                onClick={() => togglePasswordVisibility(key)}
                                aria-label={isVis ? 'Hide password' : 'Show password'}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1"
                              >
                                {isVis ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={savingKey === key}
                                onClick={() => handleSaveCredentials(u)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold transition shadow-sm"
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>{savingKey === key ? 'Saving...' : 'Save'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDelete({ open: true, user: u })}
                                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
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
          </section>
        )}

        {/* ════════════════════════════════════════════════════════════════════
            iii. ADMIN ACCOUNTS SECTION (Created directly by Super Admin)
        ════════════════════════════════════════════════════════════════════ */}
        {(activeView === 'all' || activeView === 'admins') && (
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-teal-50/60 dark:bg-teal-950/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                    iii. Admin Accounts
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Admin accounts are created and managed directly by Super Admin.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setNewStaffForm({ name: '', role: 'Admin', department: '', userId: '', password: '' });
                  setShowNewStaffPass(false);
                  setIsAddStaffOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm transition"
              >
                <UserPlus className="w-4 h-4" />
                <span>Add Admin</span>
              </button>
            </div>

            <div className="responsive-table-wrap">
              <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[820px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider">
                    <th scope="col" className="py-3 px-4 font-bold">Name &amp; Department</th>
                    <th scope="col" className="py-3 px-4 font-bold">Status</th>
                    <th scope="col" className="py-3 px-4 font-bold">ID (Email, Phone or Any)</th>
                    <th scope="col" className="py-3 px-4 font-bold">Password (Visible Button)</th>
                    <th scope="col" className="py-3 px-4 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {adminUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-xs text-slate-500">
                        No Admin accounts yet. Click <strong>Add Admin</strong> above to create one.
                      </td>
                    </tr>
                  ) : (
                    adminUsers.map(u => {
                      const key = getRowKey(u);
                      const draft = drafts[key] || { userId: '', password: '', role: 'Admin', name: u.name, department: '' };
                      const isVis = Boolean(visiblePasswords[key]);
                      const isSuspended = u.status === 'Suspended';

                      return (
                        <tr key={key} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="py-3.5 px-4">
                            <input
                              type="text"
                              value={draft.name}
                              onChange={e => updateDraft(key, 'name', e.target.value)}
                              aria-label={`Name for ${u.name}`}
                              className="w-full min-w-[180px] px-2.5 py-1.5 rounded-lg border border-transparent hover:border-slate-200 focus:border-teal-500 bg-transparent focus:bg-white dark:focus:bg-slate-800 font-bold text-slate-900 dark:text-white focus:outline-none"
                            />
                            <p className="text-[11px] text-slate-500 px-2.5">{u.department || 'Administration'}</p>
                          </td>

                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(u)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                                isSuspended
                                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                                  : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              }`}
                            >
                              {isSuspended ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                              <span>{isSuspended ? 'Suspended' : 'Active'}</span>
                            </button>
                          </td>

                          <td className="py-3.5 px-4">
                            <input
                              type="text"
                              value={draft.userId}
                              onChange={e => updateDraft(key, 'userId', e.target.value)}
                              aria-label={`ID for ${u.name}`}
                              placeholder="Email, Phone, or Any ID"
                              className="w-full min-w-[190px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                            />
                            {u.email && u.email !== draft.userId && (
                              <p className="text-[10px] text-slate-400 mt-1 truncate">
                                Alias: {u.email}
                              </p>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1.5 min-w-[190px]">
                              <div className="relative flex-1">
                                <input
                                  type={isVis ? 'text' : 'password'}
                                  value={draft.password}
                                  onChange={e => updateDraft(key, 'password', e.target.value)}
                                  aria-label={`Password for ${u.name}`}
                                  className="w-full pl-3 pr-9 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                                />
                                <button
                                  type="button"
                                  onClick={() => togglePasswordVisibility(key)}
                                  aria-label={isVis ? 'Hide password' : 'Show password'}
                                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1"
                                >
                                  {isVis ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={savingKey === key}
                                onClick={() => handleSaveCredentials(u)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold transition shadow-sm"
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>{savingKey === key ? 'Saving...' : 'Save'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDelete({ open: true, user: u })}
                                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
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
          </section>
        )}

        {/* ════════════════════════════════════════════════════════════════════
            iv. SUPER ADMIN ROOT SECTION
        ════════════════════════════════════════════════════════════════════ */}
        {(activeView === 'all' || activeView === 'root') && (
          <section className="bg-gradient-to-br from-slate-900 via-[#1b1631] to-rose-950 text-white rounded-2xl border border-rose-500/40 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold">
                    iv. Super Admin Root Credentials
                  </h2>
                  <p className="text-xs text-rose-200/80">
                    High-security root access. Updating these rotates your active session JWT immediately and invalidates prior tokens.
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-xs font-bold text-rose-200">
                Changeable Here Only
              </span>
            </div>

            <div className="p-5 space-y-4">
              {superAdminUsers.map(sa => {
                const key = getRowKey(sa);
                const draft = drafts[key] || { userId: '', password: '', role: 'SuperAdmin', name: sa.name, department: '' };
                const isVis = Boolean(visiblePasswords[key]);

                return (
                  <div
                    key={key}
                    className="rounded-xl bg-white/5 border border-white/10 p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
                  >
                    <div className="md:col-span-3">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-rose-200 mb-1.5">
                        Root Name
                      </label>
                      <input
                        type="text"
                        value={draft.name}
                        onChange={e => updateDraft(key, 'name', e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-900/80 border border-white/15 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                    </div>

                    <div className="md:col-span-3">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-rose-200 mb-1.5">
                        Super Admin ID
                      </label>
                      <input
                        type="text"
                        value={draft.userId}
                        onChange={e => updateDraft(key, 'userId', e.target.value)}
                        placeholder="Phone, email, or custom ID"
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-900/80 border border-white/15 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                    </div>

                    <div className="md:col-span-4">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-rose-200 mb-1.5">
                        Super Admin Password
                      </label>
                      <div className="relative">
                        <input
                          type={isVis ? 'text' : 'password'}
                          value={draft.password}
                          onChange={e => updateDraft(key, 'password', e.target.value)}
                          placeholder="Root password"
                          className="w-full pl-3 pr-10 py-2.5 rounded-xl bg-slate-900/80 border border-white/15 text-sm font-mono text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                        <button
                          type="button"
                          onClick={() => togglePasswordVisibility(key)}
                          aria-label={isVis ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                        >
                          {isVis ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <button
                        type="button"
                        disabled={savingKey === key}
                        onClick={() => setConfirmRootSave({ open: true, targetUser: sa })}
                        className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold shadow-lg transition flex items-center justify-center gap-2"
                      >
                        <Save className="w-4 h-4" />
                        <span>{savingKey === key ? 'Updating...' : 'Update Root'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ════════════════════════════════════════════════════════════════════
            SECURITY AUDIT LOGS SECTION
        ════════════════════════════════════════════════════════════════════ */}
        {(activeView === 'all' || activeView === 'audit') && (
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0">
                  <History className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                    Credential Security Audit Trail
                  </h2>
                  <p className="text-xs text-slate-500">
                    Immutable log of all ID, password, role, status, and account deletion actions.
                  </p>
                </div>
              </div>
            </div>

            <div className="responsive-table-wrap">
              <table className="w-full text-left border-collapse text-xs min-w-[680px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 uppercase text-[10px]">
                    <th scope="col" className="py-2.5 px-4 font-bold">Time</th>
                    <th scope="col" className="py-2.5 px-4 font-bold">Actor</th>
                    <th scope="col" className="py-2.5 px-4 font-bold">Action</th>
                    <th scope="col" className="py-2.5 px-4 font-bold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-500">
                        No credential changes recorded in this session yet.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log, idx) => (
                      <tr key={log._id || `${log.timestamp}-${idx}`}>
                        <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap font-mono text-[11px]">
                          {new Date(log.timestamp || log.createdAt).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                          {log.userName} ({log.role})
                        </td>
                        <td className="py-2.5 px-4">
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-bold text-[10px]">
                            {log.action}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                          {log.details}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {/* ════════════════════════════════════════════════════════════════════
          MODAL 1: TEACHER FULL PROFILE INFO POPUP
      ════════════════════════════════════════════════════════════════════ */}
      <AppDialog
        open={Boolean(teacherInfoPopup)}
        onClose={() => setTeacherInfoPopup(null)}
        titleId="teacher-info-dialog-title"
        title={teacherInfoPopup?.profile?.name || teacherInfoPopup?.user?.name || 'Profile Information'}
        subtitle={
          teacherInfoPopup?.profile?.designation ||
          teacherInfoPopup?.user?.department ||
          (teacherInfoPopup?.user?.role === 'Accountant' ? 'Finance & Accounts Profile' : 'Faculty Profile')
        }
        headerClassName={teacherInfoPopup?.user?.role === 'Accountant' ? 'bg-emerald-700 text-white' : 'bg-indigo-700 text-white'}
        allowBackdropClose
      >
        {teacherInfoPopup && (
          <div className="space-y-4 text-xs sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <p className="text-[11px] font-bold text-slate-400 uppercase">
                  {teacherInfoPopup.user?.role === 'Accountant' ? 'Staff Directory ID' : 'Teacher Directory ID'}
                </p>
                <p className="font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {teacherInfoPopup.profile?.id ||
                    (teacherInfoPopup.user?.role === 'Accountant'
                      ? teacherInfoPopup.user?.staffId
                      : teacherInfoPopup.user?.teacherId) ||
                    'Not Linked'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <p className="text-[11px] font-bold text-slate-400 uppercase">Login ID</p>
                <p className="font-extrabold text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {teacherInfoPopup.user?.userId || teacherInfoPopup.user?.email}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-start gap-2">
                <Phone className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase">Phone</p>
                  <p className="font-semibold">{teacherInfoPopup.profile?.phone || teacherInfoPopup.user?.phone || 'N/A'}</p>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-start gap-2">
                <Mail className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-400 uppercase">Directory Email</p>
                  <p className="font-semibold truncate">{teacherInfoPopup.profile?.email || teacherInfoPopup.user?.email || 'N/A'}</p>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-start gap-2">
                <Building2 className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase">Class Teacher</p>
                  <p className="font-semibold">{teacherInfoPopup.profile?.classTeacher || 'Subject Teacher'}</p>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-start gap-2">
                <Award className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase">Qualification &amp; Experience</p>
                  <p className="font-semibold">
                    {teacherInfoPopup.profile?.qualification || 'N/A'} • {teacherInfoPopup.profile?.experience || 'N/A'}
                  </p>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-start gap-2">
                <Calendar className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase">Joining Date &amp; Salary</p>
                  <p className="font-semibold">
                    {teacherInfoPopup.profile?.joiningDate || 'N/A'} • {teacherInfoPopup.profile?.salary ? `৳${Number(teacherInfoPopup.profile.salary).toLocaleString()}` : 'N/A'}
                  </p>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-start gap-2">
                <BookOpen className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase">Assigned Subjects</p>
                  <p className="font-semibold">
                    {Array.isArray(teacherInfoPopup.profile?.subjects) && teacherInfoPopup.profile.subjects.length > 0
                      ? teacherInfoPopup.profile.subjects.join(', ')
                      : 'Assigned by Admin Routine'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setTeacherInfoPopup(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold hover:opacity-90"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </AppDialog>

      {/* ════════════════════════════════════════════════════════════════════
          MODAL 2: ADD UNASSIGNED TEACHER CREDENTIALS POPUP
      ════════════════════════════════════════════════════════════════════ */}
      <AppDialog
        open={isAddTeacherOpen}
        onClose={() => setIsAddTeacherOpen(false)}
        titleId="add-teacher-credentials-title"
        title="Assign Login ID & Password to Teacher"
        subtitle="Showing Admin-assigned teachers who do not yet have portal credentials"
        maxWidthClass="max-w-2xl"
        headerClassName="bg-indigo-700 text-white"
      >
        <div className="space-y-4 text-xs sm:text-sm">
          {unassignedTeachers.length === 0 ? (
            <div className="p-6 text-center rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <p className="font-bold text-slate-700 dark:text-slate-200">
                All Admin-assigned teachers already have login credentials set.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                When Admin adds a new teacher, they will appear here automatically.
              </p>
            </div>
          ) : (
            <>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={teacherSearch}
                  onChange={e => setTeacherSearch(e.target.value)}
                  placeholder="Search unassigned teachers by name or designation..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                {filteredUnassignedTeachers.map(t => {
                  const selected = selectedUnassignedTeacher?.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setModalError(null);
                        setSelectedUnassignedTeacher(t);
                        setNewTeacherId(`TCH-${t.id.replace(/\D+/g, '') || Date.now().toString().slice(-3)}`);
                        setNewTeacherPassword('');
                      }}
                      className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between gap-3 ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 shadow-sm'
                          : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                      }`}
                    >
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">
                          {t.name} <span className="text-[11px] font-mono text-indigo-600">({t.id})</span>
                        </p>
                        <p className="text-[11px] text-slate-500">{t.designation} • {t.phone}</p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                        selected ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}>
                        {selected ? 'Selected' : 'Select'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedUnassignedTeacher && (
                <form onSubmit={handleAssignTeacherCredentials} className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/30 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                      Setting Credentials for: {selectedUnassignedTeacher.name}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedUnassignedTeacher.email && (
                        <button
                          type="button"
                          onClick={() => setNewTeacherId(selectedUnassignedTeacher.email)}
                          className="text-[10px] px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold hover:border-indigo-500"
                        >
                          Use Email
                        </button>
                      )}
                      {selectedUnassignedTeacher.phone && (
                        <button
                          type="button"
                          onClick={() => setNewTeacherId(selectedUnassignedTeacher.phone)}
                          className="text-[10px] px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold hover:border-indigo-500"
                        >
                          Use Phone
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1">Teacher Login ID</label>
                      <input
                        type="text"
                        required
                        value={newTeacherId}
                        onChange={e => setNewTeacherId(e.target.value)}
                        placeholder="e.g. TCH-003, email, or phone"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Set Password</label>
                      <div className="relative">
                        <input
                          type={showNewTeacherPass ? 'text' : 'password'}
                          required
                          minLength={4}
                          value={newTeacherPassword}
                          onChange={e => setNewTeacherPassword(e.target.value)}
                          placeholder="Min 4 characters"
                          className="w-full pl-3 pr-9 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewTeacherPass(p => !p)}
                          aria-label={showNewTeacherPass ? 'Hide password' : 'Show password'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 p-1"
                        >
                          {showNewTeacherPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {modalError && (
                    <div role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 text-xs font-bold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{modalError}</span>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setModalError(null);
                        setIsAddTeacherOpen(false);
                      }}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isCreating}
                      className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow"
                    >
                      {isCreating ? 'Creating...' : 'Create Login Credentials'}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </AppDialog>

      {/* ════════════════════════════════════════════════════════════════════
          MODAL 2B: ADD UNASSIGNED ACCOUNT ASSISTANT AS ACCOUNTANT
      ════════════════════════════════════════════════════════════════════ */}
      <AppDialog
        open={isAddAccountantOpen}
        onClose={() => setIsAddAccountantOpen(false)}
        titleId="add-accountant-credentials-title"
        title="Assign Accountant Credentials"
        subtitle="Showing Admin-assigned Account Assistants who do not yet have Accountant login credentials"
        maxWidthClass="max-w-2xl"
        headerClassName="bg-emerald-700 text-white"
      >
        <div className="space-y-4 text-xs sm:text-sm">
          {unassignedAccountAssistants.length === 0 ? (
            <div className="p-6 text-center rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <p className="font-bold text-slate-700 dark:text-slate-200">
                No unassigned Account Assistants found.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Go to <strong>Admin Portal &rarr; Teachers &amp; Staff</strong> and add a Staff member with role <strong>Account Assistant</strong>. They will appear here automatically.
              </p>
            </div>
          ) : (
            <>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={accountantSearch}
                  onChange={e => setAccountantSearch(e.target.value)}
                  placeholder="Search Account Assistants by name or ID..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                {filteredUnassignedAccountants.map(m => {
                  const selected = selectedUnassignedAccountant?.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setModalError(null);
                        setSelectedUnassignedAccountant(m);
                        setNewAccountantId(`ACC-${String(m.id).replace(/\D+/g, '') || Date.now().toString().slice(-3)}`);
                        setNewAccountantPassword('');
                      }}
                      className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between gap-3 ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 shadow-sm'
                          : 'border-slate-200 dark:border-slate-700 hover:border-emerald-300'
                      }`}
                    >
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">
                          {m.name} <span className="text-[11px] font-mono text-emerald-600">({m.id})</span>
                        </p>
                        <p className="text-[11px] text-slate-500">{m.designation}{m.phone ? ` • ${m.phone}` : ''}</p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                        selected ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}>
                        {selected ? 'Selected' : 'Select'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedUnassignedAccountant && (
                <form onSubmit={handleAssignAccountantCredentials} className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/30 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                      Setting Credentials for: {selectedUnassignedAccountant.name}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedUnassignedAccountant.email && (
                        <button
                          type="button"
                          onClick={() => setNewAccountantId(selectedUnassignedAccountant.email)}
                          className="text-[10px] px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold hover:border-emerald-500"
                        >
                          Use Email
                        </button>
                      )}
                      {selectedUnassignedAccountant.phone && (
                        <button
                          type="button"
                          onClick={() => setNewAccountantId(selectedUnassignedAccountant.phone)}
                          className="text-[10px] px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold hover:border-emerald-500"
                        >
                          Use Phone
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1">Accountant Login ID</label>
                      <input
                        type="text"
                        required
                        value={newAccountantId}
                        onChange={e => setNewAccountantId(e.target.value)}
                        placeholder="e.g. ACC-001, email, or phone"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Set Password</label>
                      <div className="relative">
                        <input
                          type={showNewAccountantPass ? 'text' : 'password'}
                          required
                          minLength={4}
                          value={newAccountantPassword}
                          onChange={e => setNewAccountantPassword(e.target.value)}
                          placeholder="Min 4 characters"
                          className="w-full pl-3 pr-9 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewAccountantPass(p => !p)}
                          aria-label={showNewAccountantPass ? 'Hide password' : 'Show password'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 p-1"
                        >
                          {showNewAccountantPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {modalError && (
                    <div role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 text-xs font-bold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{modalError}</span>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setModalError(null);
                        setIsAddAccountantOpen(false);
                      }}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isCreating}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow"
                    >
                      {isCreating ? 'Creating...' : 'Create Accountant Login'}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </AppDialog>

      {/* ════════════════════════════════════════════════════════════════════
          MODAL 3: ADD ADMIN POPUP (Created directly by Super Admin)
      ════════════════════════════════════════════════════════════════════ */}
      <AppDialog
        open={isAddStaffOpen}
        onClose={() => setIsAddStaffOpen(false)}
        titleId="add-staff-credentials-title"
        title="Add Admin Account"
        subtitle="Create a new Admin login directly from Super Admin console"
        maxWidthClass="max-w-lg"
        headerClassName="bg-teal-700 text-white"
      >
        <form onSubmit={handleCreateAdminStaff} className="space-y-3.5 text-xs sm:text-sm">
          <div>
            <label className="block text-xs font-bold mb-1">Full Name</label>
            <input
              type="text"
              required
              value={newStaffForm.name}
              onChange={e => setNewStaffForm(p => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Md. Karim Uddin"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Department / Designation</label>
            <input
              type="text"
              value={newStaffForm.department}
              onChange={e => setNewStaffForm(p => ({ ...p, department: e.target.value }))}
              placeholder="e.g. Administration"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Login ID (Email, Phone, or Any)</label>
            <input
              type="text"
              required
              value={newStaffForm.userId}
              onChange={e => setNewStaffForm(p => ({ ...p, userId: e.target.value }))}
              placeholder="e.g. 017..., admin2@bornomala.edu.bd, or ADM-002"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Password</label>
            <div className="relative">
              <input
                type={showNewStaffPass ? 'text' : 'password'}
                required
                minLength={4}
                value={newStaffForm.password}
                onChange={e => setNewStaffForm(p => ({ ...p, password: e.target.value }))}
                placeholder="Min 4 characters"
                className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowNewStaffPass(p => !p)}
                aria-label={showNewStaffPass ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
              >
                {showNewStaffPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {modalError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{modalError}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                setIsAddStaffOpen(false);
              }}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow"
            >
              {isCreating ? 'Creating...' : 'Create Account'}
            </button>
          </div>
        </form>
      </AppDialog>

      {/* ════════════════════════════════════════════════════════════════════
          MODAL 4: POPUP DELETE CONFIRMATION DIALOG
      ════════════════════════════════════════════════════════════════════ */}
      <AppDialog
        open={confirmDelete.open}
        onClose={() => setConfirmDelete({ open: false, user: null })}
        titleId="confirm-delete-dialog-title"
        title="Confirm Credential Deletion"
        maxWidthClass="max-w-md"
        headerClassName="bg-rose-700 text-white"
      >
        {confirmDelete.user && (
          <div className="space-y-4 text-xs sm:text-sm">
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              Are you sure you want to permanently remove login access for{' '}
              <strong className="text-slate-900 dark:text-white">{confirmDelete.user.name}</strong>{' '}
              (<span className="font-mono">{confirmDelete.user.userId || confirmDelete.user.email}</span>)?
            </p>
            {confirmDelete.user.role === 'Teacher' && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs">
                Note: This deletes only the teacher&apos;s login ID &amp; password. Their faculty profile and class assignments remain intact and will reappear under <strong>Add Teacher</strong>.
              </div>
            )}
            {confirmDelete.user.role === 'Accountant' && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs">
                Note: This deletes only the Accountant login ID &amp; password. If linked to an Account Assistant staff profile, they will reappear under <strong>Add Accountant</strong>.
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete({ open: false, user: null })}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDeleteUser}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow"
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete Login'}
              </button>
            </div>
          </div>
        )}
      </AppDialog>

      {/* ════════════════════════════════════════════════════════════════════
          MODAL 5: CONFIRM SUPER ADMIN ROOT CREDENTIAL CHANGE
      ════════════════════════════════════════════════════════════════════ */}
      <AppDialog
        open={confirmRootSave.open}
        onClose={() => setConfirmRootSave({ open: false, targetUser: null })}
        titleId="confirm-root-save-title"
        title="Confirm Root Credential Update"
        maxWidthClass="max-w-md"
        headerClassName="bg-rose-800 text-white"
      >
        {confirmRootSave.targetUser && (
          <div className="space-y-4 text-xs sm:text-sm">
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              Updating Super Admin root credentials to ID{' '}
              <strong className="font-mono text-rose-700 dark:text-rose-300">
                {drafts[getRowKey(confirmRootSave.targetUser)]?.userId}
              </strong>{' '}
              will immediately invalidate all prior JWT tokens and refresh your current session. Continue?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmRootSave({ open: false, targetUser: null })}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveCredentials(confirmRootSave.targetUser)}
                className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold shadow"
              >
                Confirm &amp; Rotate Key
              </button>
            </div>
          </div>
        )}
      </AppDialog>
    </div>
  );
}
