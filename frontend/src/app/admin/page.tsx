'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Users, BarChart3, Calendar, Bell, DollarSign, CheckCircle, AlertCircle,
  X, GraduationCap, School, LayoutDashboard, Settings, LogOut, Menu, Home,
  Clipboard, UserCheck, Award, Banknote, PanelLeft, ArrowUpCircle, ArrowUpRight, Mail, Edit3, BookOpen, Images
} from 'lucide-react';
import {
  api, INITIAL_STUDENTS, INITIAL_TEACHERS, INITIAL_STAFF, INITIAL_INVOICES,
  INITIAL_NOTICES, INITIAL_URGENT_NOTICES, INITIAL_ADMISSIONS, INITIAL_CLASSES,
  INITIAL_SUBJECTS, INITIAL_PAYMENTS, INITIAL_FEE_STRUCTURES, INITIAL_EXAM_FEES, INITIAL_EXAMS,
  INITIAL_ROUTINE, INITIAL_EXPENSES, INITIAL_SCHOOL_SETTINGS, RoutinePeriod
} from '@/lib/api';
import TeachersStaffTab from '@/components/admin/TeachersStaffTab';
import ClassesTab from '@/components/admin/ClassesTab';
import SubjectsTab from '@/components/admin/SubjectsTab';
import ExamsTab from '@/components/admin/ExamsTab';
import FeesManagementTab from '@/components/admin/FeesManagementTab';
import RoutineTab from '@/components/admin/RoutineTab';
import AdmissionsTab from '@/components/admin/AdmissionsTab';
import AdminDashboardTab from '@/components/admin/AdminDashboardTab';
import AdminStudentsTab from '@/components/admin/AdminStudentsTab';
import AdminIncomeTab from '@/components/admin/AdminIncomeTab';
import AdminNoticesTab from '@/components/admin/AdminNoticesTab';
import AdminMediaTab from '@/components/admin/AdminMediaTab';
import AdminMessagesTab from '@/components/admin/AdminMessagesTab';
import AdminAnalyticsTab from '@/components/admin/AdminAnalyticsTab';
import AdminAttendanceTab from '@/components/admin/AdminAttendanceTab';
import AdminSettingsTab from '@/components/admin/AdminSettingsTab';
import { AdminBadge, feeColor } from '@/components/admin/AdminSharedUI';
import StudentForm, { StudentFormData } from '@/components/shared/StudentForm';
import AppDialog from '@/components/shared/AppDialog';
import { getPortalPathForRole, clearStoredSession } from '@/components/shared/AutoLogoutBanner';
import { getAuthSessionRaw, getAuthToken } from '@/lib/authSession';
import { computeMeritRanking } from '@/lib/meritRollUtils';
import { useUrlTab, useHistoryBackClose } from '@/lib/useUrlTab';

type Tab =
  | 'dashboard'
  | 'students'
  | 'admissions'
  | 'teachers'
  | 'classes'
  | 'subjects'
  | 'routine'
  | 'attendance'
  | 'exams'
  | 'fees'
  | 'income'
  | 'notices'
  | 'media'
  | 'messages'
  | 'analytics'
  | 'settings';

const VALID_TABS: readonly Tab[] = [
  'dashboard', 'students', 'admissions', 'teachers', 'classes', 'subjects',
  'routine', 'attendance', 'exams', 'fees', 'income', 'notices', 'media', 'messages',
  'analytics', 'settings',
];

const SIDEBAR_ITEMS: { key: Tab; label: string; icon: any }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'students', label: 'Students', icon: GraduationCap },
  { key: 'admissions', label: 'Admissions', icon: Clipboard },
  { key: 'teachers', label: 'Teachers & Staff', icon: Users },
  { key: 'classes', label: 'Classes & Sections', icon: School },
  { key: 'subjects', label: 'Class Subjects', icon: BookOpen },
  { key: 'routine', label: 'Class Routine', icon: Calendar },
  { key: 'attendance', label: 'Attendance', icon: UserCheck },
  { key: 'exams', label: 'Exams & Results', icon: Award },
  { key: 'fees', label: 'Fees Management', icon: DollarSign },
  { key: 'income', label: 'Income & Expense', icon: Banknote },
  { key: 'notices', label: 'Notices & Joruri', icon: Bell },
  { key: 'media', label: 'Media', icon: Images },
  { key: 'messages', label: 'Messages', icon: Mail },
  { key: 'analytics', label: 'Reports & Analytics', icon: BarChart3 },
  { key: 'settings', label: 'Settings', icon: Settings },
];

interface AdminSidebarContentProps {
  isMobile?: boolean;
  sidebarOpen: boolean;
  tab: Tab;
  onSelectTab: (next: Tab, closeMobile?: boolean) => void;
  onCloseMobile: () => void;
  pendingAdmissionsCount: number;
  messagesCount: number;
  schoolNameBn?: string;
}

function AdminSidebarContent({
  isMobile = false,
  sidebarOpen,
  tab,
  onSelectTab,
  onCloseMobile,
  pendingAdmissionsCount,
  messagesCount,
  schoolNameBn,
}: AdminSidebarContentProps) {
  return (
    <>
      <div className="px-4 py-5 border-b border-[#b4d0e5] dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#0369a1] text-white flex items-center justify-center shadow-sm shadow-sky-900/20 dark:shadow-none shrink-0 overflow-hidden">
            <School size={20} strokeWidth={2.2} />
          </div>
          {(isMobile || sidebarOpen) && (
            <div className="min-w-0">
              <p className="font-bold text-sm text-[#0f2942] dark:text-white truncate font-bengali">
                {schoolNameBn || 'বর্ণমালা আইডিয়াল স্কুল'}
              </p>
              <p className="text-[11px] text-[#3f627e] dark:text-slate-400 truncate">
                Admin Operations Space
              </p>
            </div>
          )}
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="p-1.5 text-[#33506b] hover:text-[#0f2942] rounded-lg hover:bg-[#bdd6ea]"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-4 space-y-1 px-3">
        {(isMobile || sidebarOpen) && (
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#456885] dark:text-slate-500">
            Your School Space
          </p>
        )}
        {SIDEBAR_ITEMS.map(it => {
          const Icon = it.icon;
          const active = tab === it.key;
          return (
            <button
              key={it.key}
              type="button"
              onClick={() => onSelectTab(it.key, isMobile)}
              title={it.label}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all ${
                active
                  ? 'bg-[#0284c7] dark:bg-sky-700 text-white font-semibold shadow-sm shadow-sky-900/20'
                  : 'text-[#1e3a5f] dark:text-slate-300 hover:bg-[#bdd6ea] dark:hover:bg-slate-800/70 hover:text-[#0c2d48] dark:hover:text-sky-300 font-medium'
              }`}
            >
              <Icon
                size={18}
                strokeWidth={active ? 2.2 : 1.85}
                className={`shrink-0 ${active ? 'text-white' : 'text-[#2b587a] dark:text-slate-400'}`}
              />
              {(isMobile || sidebarOpen) && (
                <span className="truncate flex-1 text-left">{it.label}</span>
              )}
              {(isMobile || sidebarOpen) && it.key === 'admissions' && pendingAdmissionsCount > 0 && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${active ? 'bg-white/25 text-white' : 'bg-[#f4dfba] text-[#6d4200]'}`}>
                  {pendingAdmissionsCount}
                </span>
              )}
              {(isMobile || sidebarOpen) && it.key === 'messages' && messagesCount > 0 && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${active ? 'bg-white/25 text-white' : 'bg-[#0369a1]/15 text-[#0c4a6e]'}`}>
                  {messagesCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#b4d0e5] dark:border-slate-800 space-y-2">
        {(isMobile || sidebarOpen) ? (
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl bg-[#dceaf5] dark:bg-sky-950/40 border border-[#b4d0e5] dark:border-sky-900/50 px-3 py-2 hover:bg-[#c8ddef] dark:hover:bg-sky-950/60 transition group"
          >
            <div className="w-7 h-7 rounded-lg bg-[#0369a1] text-white flex items-center justify-center shrink-0 shadow-sm">
              <ArrowUpRight size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0f2942] dark:text-slate-100 leading-tight truncate">
                Public Website
              </p>
              <p className="text-[10px] text-[#3a5c78] dark:text-slate-400 leading-tight truncate mt-0.5">
                Open main portal
              </p>
            </div>
          </Link>
        ) : (
          <Link
            href="/"
            title="Public Website"
            className="flex items-center justify-center px-3 py-2.5 rounded-xl bg-[#dceaf5] border border-[#b4d0e5] text-[#0369a1] hover:bg-[#c8ddef] text-xs font-semibold"
          >
            <Home size={16} className="shrink-0" />
          </Link>
        )}
        <Link
          href="/"
          onClick={() => clearStoredSession()}
          className={`flex items-center ${isMobile || sidebarOpen ? 'gap-3 px-3' : 'justify-center px-2'} py-2 rounded-xl text-[#8f2433] dark:text-rose-400 hover:bg-[#f1d5d9] dark:hover:bg-rose-950/40 text-xs font-semibold transition`}
        >
          <LogOut size={16} className="shrink-0" />
          {(isMobile || sidebarOpen) && <span className="truncate">Logout</span>}
        </Link>
      </div>
    </>
  );
}

interface AdminHeaderProps {
  tab: Tab;
  sidebarOpen: boolean;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setMobileSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onOpenNotices: () => void;
  urgentCount: number;
  adminDisplayName: string;
}

function AdminHeader({
  tab,
  sidebarOpen,
  setSidebarOpen,
  setMobileSidebarOpen,
  onOpenNotices,
  urgentCount,
  adminDisplayName,
}: AdminHeaderProps) {
  const initials = adminDisplayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase())
    .join('') || 'AD';

  const currentTabLabel =
    tab === 'dashboard' ? 'Overview' : SIDEBAR_ITEMS.find(i => i.key === tab)?.label || 'Overview';

  const todayLabel = new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Dhaka',
  });

  return (
    <header className="sticky top-0 z-30 bg-[#e8f2fa]/95 dark:bg-slate-900/90 backdrop-blur-md border-b border-[#b9d3e7] dark:border-slate-800 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== 'undefined' && window.innerWidth < 768) {
              setMobileSidebarOpen(true);
            } else {
              setSidebarOpen(!sidebarOpen);
            }
          }}
          className="p-2 rounded-xl border border-[#b6d1e6] dark:border-slate-700 bg-[#f2f7fb] dark:bg-slate-800 hover:bg-[#d6e7f4] dark:hover:bg-slate-700 text-[#1e3a5f] dark:text-slate-200 shrink-0 transition"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-4 h-4 md:hidden" />
          <PanelLeft className="w-4 h-4 hidden md:block" />
        </button>
        <div className="flex items-center gap-2 text-xs sm:text-[13px] min-w-0">
          <span className="text-[#4a6d8a] dark:text-slate-500 hidden sm:inline truncate">
            Your operations
          </span>
          <span className="text-[#8aabca] dark:text-slate-600 hidden sm:inline">/</span>
          <span className="font-bold text-[#0f2942] dark:text-slate-100 truncate">
            {currentTabLabel}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        <span className="hidden md:inline text-xs font-medium text-[#3d5f7b] dark:text-slate-400">
          {todayLabel}
        </span>
        <button
          type="button"
          onClick={onOpenNotices}
          aria-label="Go to Notices"
          className="relative p-2 rounded-xl border border-[#b6d1e6] dark:border-slate-700 bg-[#f2f7fb] dark:bg-slate-800 hover:bg-[#d6e7f4] dark:hover:bg-slate-700 text-[#2b5273] dark:text-slate-300 transition"
        >
          <Bell size={16} />
          {urgentCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
              {urgentCount}
            </span>
          )}
        </button>
        <div
          title={adminDisplayName}
          className="w-9 h-9 rounded-full bg-[#0369a1] dark:bg-sky-700 text-white flex items-center justify-center text-xs font-bold shadow-sm shrink-0"
        >
          {initials}
        </div>
      </div>
    </header>
  );
}

export default function AdminPortalPage() {
  const router = useRouter();
  const [tab, setTab] = useUrlTab<Tab>('dashboard', VALID_TABS);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [adminDisplayName, setAdminDisplayName] = useState('School Admin');

  const [students, setStudents] = useState<any[]>(INITIAL_STUDENTS);
  const [teachers, setTeachers] = useState<any[]>(INITIAL_TEACHERS);
  const [staff, setStaff] = useState<any[]>(INITIAL_STAFF);
  const [classes, setClasses] = useState<any[]>(INITIAL_CLASSES);
  const [subjects, setSubjects] = useState<any[]>(INITIAL_SUBJECTS);
  const [exams, setExams] = useState<any[]>(INITIAL_EXAMS);
  const [routines, setRoutines] = useState<Record<string, RoutinePeriod[]>>(INITIAL_ROUTINE);
  const [feeStructures, setFeeStructures] = useState<any[]>(INITIAL_FEE_STRUCTURES);
  const [examFees, setExamFees] = useState<any[]>(INITIAL_EXAM_FEES);
  const [invoices, setInvoices] = useState<any[]>(INITIAL_INVOICES);
  const [notices, setNotices] = useState<any[]>(INITIAL_NOTICES);
  const [urgentNotices, setUrgentNotices] = useState<any[]>(INITIAL_URGENT_NOTICES);
  const [messages, setMessages] = useState<any[]>([]);
  const [admissions, setAdmissions] = useState<any[]>(INITIAL_ADMISSIONS);
  const [payments, setPayments] = useState<any[]>(INITIAL_PAYMENTS);
  const [expenses, setExpenses] = useState<any[]>(INITIAL_EXPENSES);
  const [schoolSettings, setSchoolSettings] = useState<any>(INITIAL_SCHOOL_SETTINGS);
  const [liveTodayStats, setLiveTodayStats] = useState<{ todayPresent: number; todayAbsent: number }>({
    todayPresent: 0,
    todayAbsent: 0,
  });

  const [authWarning, setAuthWarning] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modal, setModal] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [editingStudent, setEditingStudent] = useState<any>(null);
  const [drawerTab, setDrawerTab] = useState<'overview' | 'attendance' | 'marks'>('overview');

  useHistoryBackClose(Boolean(modal), () => setModal(null), 'admin-modal');
  useHistoryBackClose(Boolean(selectedStudent), () => setSelectedStudent(null), 'admin-student-drawer');
  useHistoryBackClose(Boolean(editingStudent), () => setEditingStudent(null), 'admin-edit-student');

  // Class Upgrade / Promotion State
  const [promoSourceClass, setPromoSourceClass] = useState('9');
  const [promoSourceSection, setPromoSourceSection] = useState('all');
  const [promoSelectedIds, setPromoSelectedIds] = useState<string[]>([]);
  const [promoTargetClass, setPromoTargetClass] = useState('10');
  const [promoTargetSection, setPromoTargetSection] = useState('A');
  const [promoYear, setPromoYear] = useState('2027');
  const [promoResetFees, setPromoResetFees] = useState(false);
  const [promoNewRoll, setPromoNewRoll] = useState('');
  const [promoRollMode, setPromoRollMode] = useState<'merit' | 'manual' | 'sequential'>('merit');
  const [promoMeritExam, setPromoMeritExam] = useState<string>('Annual');
  const [promoManualRolls, setPromoManualRolls] = useState<Record<string, string>>({});
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoToast, setPromoToast] = useState<string | null>(null);

  const showAdminToast = (msg: string) => {
    setPromoToast(msg);
    setTimeout(() => setPromoToast(null), 4000);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const session = getAuthSessionRaw();
      if (!session) {
        router.push('/login');
        return;
      }
      try {
        const parsed = JSON.parse(session);
        if (!parsed?.isLoggedIn) {
          clearStoredSession();
          router.replace('/login');
          return;
        }
        if (parsed.role !== 'Admin') {
          router.replace(getPortalPathForRole(parsed.role));
          return;
        }
        if (parsed.name) {
          setAdminDisplayName(parsed.name);
        }
      } catch {
        clearStoredSession();
        router.replace('/login');
        return;
      }

      if (!getAuthToken()) {
        setAuthWarning('You are currently in offline session without a MongoDB JWT token. Please log in again to save/delete records in MongoDB.');
      }

      try {
        const savedStudents = localStorage.getItem('bornomala_students');
        if (savedStudents) setStudents(JSON.parse(savedStudents));
        const savedAdmissions = localStorage.getItem('bornomala_admissions');
        if (savedAdmissions) setAdmissions(JSON.parse(savedAdmissions));
        const savedTeachers = localStorage.getItem('bornomala_teachers');
        if (savedTeachers) setTeachers(JSON.parse(savedTeachers));
        const savedStaff = localStorage.getItem('bornomala_staff');
        if (savedStaff) setStaff(JSON.parse(savedStaff));
        const savedClasses = localStorage.getItem('bornomala_classes');
        if (savedClasses) setClasses(JSON.parse(savedClasses));
        const savedSubjects = localStorage.getItem('bornomala_subjects');
        if (savedSubjects) {
          const parsedSubjects = JSON.parse(savedSubjects);
          if (Array.isArray(parsedSubjects) && parsedSubjects.length > 0) setSubjects(parsedSubjects);
        }
        const savedExams = localStorage.getItem('bornomala_exams');
        if (savedExams) setExams(JSON.parse(savedExams));
        const savedRoutines = localStorage.getItem('bornomala_routines');
        if (savedRoutines) setRoutines(JSON.parse(savedRoutines));

        const savedFees = localStorage.getItem('bornomala_fee_structures');
        if (savedFees) {
          const parsedFees = JSON.parse(savedFees);
          if (Array.isArray(parsedFees) && parsedFees.some((f: any) => f.classId && Array.isArray(f.customFees))) {
            setFeeStructures(parsedFees);
          }
        }

        const savedExamFees = localStorage.getItem('bornomala_exam_fees');
        if (savedExamFees) {
          const parsedExamFees = JSON.parse(savedExamFees);
          if (Array.isArray(parsedExamFees) && parsedExamFees.some((e: any) => e.classId)) {
            setExamFees(parsedExamFees);
          }
        }

        const savedInvoices = localStorage.getItem('bornomala_invoices');
        if (savedInvoices) setInvoices(JSON.parse(savedInvoices));
        const savedPayments = localStorage.getItem('bornomala_payments');
        if (savedPayments) setPayments(JSON.parse(savedPayments));
        const savedExpenses = localStorage.getItem('bornomala_expenses');
        if (savedExpenses) setExpenses(JSON.parse(savedExpenses));
        const savedNotices = localStorage.getItem('bornomala_notices');
        if (savedNotices) setNotices(JSON.parse(savedNotices));
        const savedUrgent = localStorage.getItem('bornomala_urgent_notices');
        if (savedUrgent) setUrgentNotices(JSON.parse(savedUrgent));
        const savedMessages = localStorage.getItem('bornomala_messages');
        if (savedMessages) setMessages(JSON.parse(savedMessages));
        const savedSettings = localStorage.getItem('bornomala_settings');
        if (savedSettings) setSchoolSettings(JSON.parse(savedSettings));
      } catch (e) {
        console.error(e);
      }
    }

    const syncFromMongoDB = async () => {
      const [
        stuRes, admRes, tchRes, stfRes, clsRes, subRes, exmRes,
        rtnRes, invRes, payRes, expRes, ntcRes, urgRes,
        msgRes, feeRes, exmFeeRes, setRes, statRes
      ] = await Promise.all([
        api.getStudentsSecure(),
        api.getAdmissionsSecure(),
        api.getTeachersSecure(),
        api.getStaffSecure(),
        api.getClassesSecure(),
        api.getSubjectsSecure(),
        api.getExamsSecure(),
        api.getRoutinesSecure(),
        api.getInvoicesSecure(),
        api.getPaymentsSecure(),
        api.getExpensesSecure(),
        api.getNoticesSecure(),
        api.getUrgentNoticesSecure(),
        api.getMessagesSecure(),
        api.getFeeStructuresSecure(),
        api.getExamFeesSecure(),
        api.getSettingsSecure(),
        api.getDashboardStatsSecure(),
      ]);

      const any401 = [stuRes, admRes, tchRes, stfRes, clsRes, invRes].some(r => r.status === 401);
      if (any401) {
        setAuthWarning('Authentication session expired or missing JWT. Please sign in again to sync with MongoDB.');
      } else {
        setAuthWarning(null);
      }

      if (stuRes.ok && Array.isArray(stuRes.data)) {
        setStudents(stuRes.data);
        localStorage.setItem('bornomala_students', JSON.stringify(stuRes.data));
      }
      if (admRes.ok && Array.isArray(admRes.data)) {
        setAdmissions(admRes.data);
        localStorage.setItem('bornomala_admissions', JSON.stringify(admRes.data));
      }
      if (tchRes.ok && Array.isArray(tchRes.data)) {
        setTeachers(tchRes.data);
        localStorage.setItem('bornomala_teachers', JSON.stringify(tchRes.data));
      }
      if (stfRes.ok && Array.isArray(stfRes.data)) {
        setStaff(stfRes.data);
        localStorage.setItem('bornomala_staff', JSON.stringify(stfRes.data));
      }
      if (clsRes.ok && Array.isArray(clsRes.data) && clsRes.data.length > 0) {
        setClasses(clsRes.data);
        localStorage.setItem('bornomala_classes', JSON.stringify(clsRes.data));
      }
      if (subRes.ok && Array.isArray(subRes.data) && subRes.data.length > 0) {
        setSubjects(subRes.data);
        localStorage.setItem('bornomala_subjects', JSON.stringify(subRes.data));
      }
      if (exmRes.ok && Array.isArray(exmRes.data)) {
        setExams(exmRes.data);
        localStorage.setItem('bornomala_exams', JSON.stringify(exmRes.data));
      }
      if (rtnRes.ok && rtnRes.data && typeof rtnRes.data === 'object') {
        const merged = { ...INITIAL_ROUTINE, ...rtnRes.data };
        setRoutines(merged);
        localStorage.setItem('bornomala_routines', JSON.stringify(merged));
      }
      if (invRes.ok && Array.isArray(invRes.data)) {
        setInvoices(invRes.data);
        localStorage.setItem('bornomala_invoices', JSON.stringify(invRes.data));
      }
      if (payRes.ok && Array.isArray(payRes.data)) {
        setPayments(payRes.data);
        localStorage.setItem('bornomala_payments', JSON.stringify(payRes.data));
      }
      if (expRes.ok && Array.isArray(expRes.data)) {
        setExpenses(expRes.data);
        localStorage.setItem('bornomala_expenses', JSON.stringify(expRes.data));
      }
      if (ntcRes.ok && Array.isArray(ntcRes.data)) {
        setNotices(ntcRes.data);
        localStorage.setItem('bornomala_notices', JSON.stringify(ntcRes.data));
      }
      if (urgRes.ok && Array.isArray(urgRes.data)) {
        setUrgentNotices(urgRes.data);
        localStorage.setItem('bornomala_urgent_notices', JSON.stringify(urgRes.data));
      }
      if (msgRes.ok && Array.isArray(msgRes.data)) {
        setMessages(msgRes.data);
        localStorage.setItem('bornomala_messages', JSON.stringify(msgRes.data));
      }
      if (feeRes.ok && Array.isArray(feeRes.data) && feeRes.data.some((f: any) => f.classId)) {
        setFeeStructures(feeRes.data);
        localStorage.setItem('bornomala_fee_structures', JSON.stringify(feeRes.data));
      }
      if (exmFeeRes.ok && Array.isArray(exmFeeRes.data) && exmFeeRes.data.length > 0) {
        setExamFees(exmFeeRes.data);
        localStorage.setItem('bornomala_exam_fees', JSON.stringify(exmFeeRes.data));
      }
      if (setRes.ok && setRes.data) {
        setSchoolSettings(setRes.data);
        localStorage.setItem('bornomala_settings', JSON.stringify(setRes.data));
      }
      if (statRes.ok && statRes.data) {
        setLiveTodayStats({
          todayPresent: Number(statRes.data.todayPresent) || 0,
          todayAbsent: Number(statRes.data.todayAbsent) || 0,
        });
      }
    };

    syncFromMongoDB();
  }, [router]);

  const pendingAdmissionsCount = useMemo(
    () => admissions.filter(a => a.status !== 'Approved' && a.status !== 'Rejected').length,
    [admissions]
  );

  const promoTargetStartRoll = useMemo(() => {
    const maxRoll = students
      .filter(
        s =>
          String(s.class) === String(promoTargetClass) &&
          String(s.section || 'A') === String(promoTargetSection || 'A') &&
          !promoSelectedIds.includes(s.id)
      )
      .reduce((max, s) => {
        const n = parseInt(String(s.roll || '0'), 10);
        return !Number.isNaN(n) && n > max ? n : max;
      }, 0);
    return maxRoll + 1;
  }, [students, promoTargetClass, promoTargetSection, promoSelectedIds]);

  const promoMeritPreview = useMemo(() => {
    const selectedObjects = students.filter(s => promoSelectedIds.includes(s.id));
    return computeMeritRanking(selectedObjects, promoMeritExam, {
      startRoll: promoTargetStartRoll,
      preferTeacherNextRoll: true,
    });
  }, [students, promoSelectedIds, promoMeritExam, promoTargetStartRoll]);

  const openPromoteModal = (singleStudent?: any) => {
    setPromoError(null);
    setPromoRollMode('merit');
    setPromoMeritExam('Annual');
    setPromoManualRolls({});
    if (singleStudent) {
      const curCls = String(singleStudent.class);
      const curNum = parseInt(curCls, 10);
      const nextCls = !Number.isNaN(curNum) && curNum < 10 ? String(curNum + 1) : 'Graduated';
      setPromoSourceClass(curCls);
      setPromoSourceSection(singleStudent.section || 'A');
      setPromoSelectedIds([singleStudent.id]);
      setPromoTargetClass(nextCls);
      setPromoTargetSection(singleStudent.section || 'A');
      setPromoNewRoll(singleStudent.nextRoll ? String(singleStudent.nextRoll) : '');
    } else {
      const startCls = classFilter !== 'all' ? classFilter : '9';
      const curNum = parseInt(startCls, 10);
      const nextCls = !Number.isNaN(curNum) && curNum < 10 ? String(curNum + 1) : 'Graduated';
      const matching = students.filter(s => String(s.class) === startCls);
      setPromoSourceClass(startCls);
      setPromoSourceSection('all');
      setPromoSelectedIds(matching.map(s => s.id));
      setPromoTargetClass(nextCls);
      setPromoTargetSection('A');
      setPromoNewRoll('');
    }
    setModal('promoteStudent');
  };

  const handleConfirmPromote = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoError(null);
    if (promoSelectedIds.length === 0) {
      setPromoError('Please select at least one student to upgrade.');
      return;
    }

    const newClassTeacher =
      classes.find(c => String(c.classId) === String(promoTargetClass))?.sectionTeachers?.[promoTargetSection] ||
      classes.find(c => String(c.classId) === String(promoTargetClass))?.classTeacher ||
      undefined;

    const rollAssignments: Record<string, string> = {};
    let seqRoll = promoTargetStartRoll;
    if (promoRollMode === 'merit') {
      for (const item of promoMeritPreview) {
        rollAssignments[item.studentId] =
          promoSelectedIds.length === 1 && promoNewRoll.trim()
            ? promoNewRoll.trim().padStart(2, '0')
            : item.suggestedRoll;
      }
    } else if (promoRollMode === 'manual') {
      for (const item of promoMeritPreview) {
        const typed = promoManualRolls[item.studentId]?.trim();
        const fallbackRoll =
          promoSelectedIds.length === 1 && promoNewRoll.trim()
            ? promoNewRoll.trim()
            : item.suggestedRoll;
        rollAssignments[item.studentId] = (typed || fallbackRoll).padStart(2, '0');
      }
    } else {
      for (const sid of promoSelectedIds) {
        rollAssignments[sid] =
          promoSelectedIds.length === 1 && promoNewRoll.trim()
            ? promoNewRoll.trim().padStart(2, '0')
            : String(seqRoll++).padStart(2, '0');
      }
    }

    const res = await api.promoteStudents({
      studentIds: promoSelectedIds,
      targetClass: promoTargetClass,
      targetSection: promoTargetSection,
      academicYear: promoYear,
      resetFeeStatus: promoResetFees,
      newClassTeacher,
      rollMode: promoRollMode,
      meritExam: promoMeritExam,
      rollAssignments,
      ...(promoSelectedIds.length === 1 && promoNewRoll.trim() ? { newRoll: promoNewRoll.trim() } : {}),
    });

    if (!res.ok && !res.networkError) {
      setPromoError(res.message || 'Promotion request rejected by server.');
      return;
    }

    const promotedDate = new Date().toISOString().split('T')[0];
    const updatedStudents = students.map(s => {
      if (!promoSelectedIds.includes(s.id)) return s;
      const assignedRoll = rollAssignments[s.id] || s.roll;
      const historyEntry = {
        fromClass: String(s.class),
        fromSection: s.section || 'A',
        toClass: promoTargetClass,
        toSection: promoTargetSection,
        assignedRoll,
        rollMode: promoRollMode,
        academicYear: promoYear,
        promotedAt: promotedDate,
        promotedBy: adminDisplayName,
      };
      return {
        ...s,
        class: promoTargetClass,
        section: promoTargetSection,
        roll: assignedRoll,
        nextRoll: null,
        nextRollExam: null,
        showNextRoll: false,
        academicYear: promoYear,
        ...(newClassTeacher ? { classTeacher: newClassTeacher } : {}),
        ...(promoResetFees ? { feeStatus: 'pending' } : {}),
        promotionHistory: [...(s.promotionHistory || []), historyEntry],
      };
    });

    setStudents(updatedStudents);
    if (selectedStudent && promoSelectedIds.includes(selectedStudent.id)) {
      const updatedSel = updatedStudents.find(u => u.id === selectedStudent.id);
      if (updatedSel) setSelectedStudent(updatedSel);
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_students', JSON.stringify(updatedStudents));
    }

    showAdminToast(`Successfully upgraded ${promoSelectedIds.length} student(s) to Class ${promoTargetClass}-${promoTargetSection}!`);
    setModal(null);
  };

  const openEditStudentModal = (student: any) => {
    setAdminError(null);
    setEditingStudent(student);
    setModal('editStudent');
  };

  const handleEditStudentData = async (data: StudentFormData) => {
    if (!editingStudent) return;
    setAdminError(null);
    const classTeacher =
      classes.find(c => String(c.classId) === String(data.class))?.sectionTeachers?.[data.section] ||
      classes.find(c => String(c.classId) === String(data.class))?.classTeacher ||
      editingStudent.classTeacher ||
      'Mr. Farhan Hossain';

    const payload = {
      ...data,
      roll: data.roll?.trim() ? data.roll.trim().padStart(2, '0') : editingStudent.roll,
      admissionFee: Math.max(0, Number(data.admissionFee) || 0),
      avatarInitial: data.name.trim().slice(0, 2).toUpperCase(),
      classTeacher,
      guardian: {
        name: data.fatherName || data.motherName || editingStudent.guardian?.name || 'Parent',
        phone: data.phone || data.fatherPhone || editingStudent.guardian?.phone || '',
        relation: editingStudent.guardian?.relation || 'Father',
        email: data.email || editingStudent.guardian?.email || '',
      },
    };

    const res = await api.updateStudentSecure(editingStudent.id, payload);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to update student record in MongoDB.');
      return;
    }

    const updatedRecord = res.ok && res.data ? { ...editingStudent, ...res.data } : { ...editingStudent, ...payload };
    const updatedStudents = students.map(s => (s.id === editingStudent.id ? updatedRecord : s));
    setStudents(updatedStudents);
    if (selectedStudent?.id === editingStudent.id) {
      setSelectedStudent(updatedRecord);
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_students', JSON.stringify(updatedStudents));
    }
    setEditingStudent(null);
    setModal(null);
    showAdminToast(`Updated student profile for ${updatedRecord.name} (${updatedRecord.id}).`);
  };

  const handleAddStudentData = async (data: StudentFormData) => {
    setAdminError(null);
    const classTeacher =
      classes.find(c => String(c.classId) === String(data.class))?.sectionTeachers?.[data.section] ||
      classes.find(c => String(c.classId) === String(data.class))?.classTeacher ||
      'Mr. Farhan Hossain';

    const maxRoll = students
      .filter(st => String(st.class) === String(data.class) && String(st.section || 'A') === String(data.section || 'A'))
      .reduce((max, st) => {
        const n = parseInt(String(st.roll || '0'), 10);
        return !Number.isNaN(n) && n > max ? n : max;
      }, 0);
    const assignedRoll = data.roll?.trim() || String(maxRoll + 1).padStart(2, '0');
    const admAmt = Math.max(0, Number(data.admissionFee) || 0);

    const payload = {
      ...data,
      roll: assignedRoll,
      admissionFee: admAmt,
      email:
        data.email?.trim() ||
        `${data.name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@student.bornomala.edu.bd`,
      avatarColor: '#4f46e5',
      avatarInitial: data.name.slice(0, 2).toUpperCase(),
      attendance: 95,
      classTeacher,
      guardian: {
        name: data.fatherName || data.motherName || 'Parent',
        phone: data.phone || data.fatherPhone,
        relation: 'Father',
        email: data.email || '',
      },
    };

    const res = await api.createStudentSecure(payload);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to add student to MongoDB.');
      return;
    }

    const created = res.ok && res.data
      ? res.data
      : { ...payload, id: `BIS-2026-${String(students.length + 1).padStart(3, '0')}` };

    const updatedStudents = [...students, created];
    setStudents(updatedStudents);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_students', JSON.stringify(updatedStudents));
    }

    // Record Admission Fee Payment directly into Revenue if > 0
    if (admAmt > 0) {
      const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
      const admPayPayload = {
        studentId: created.id,
        studentName: created.name,
        class: `Class ${created.class}`,
        roll: created.roll,
        baseAmount: admAmt,
        amount: admAmt,
        method: 'Cash',
        anyAmount: admAmt,
        anyNote: 'Admission Fee',
        items: [{ name: 'Admission Fee', amount: admAmt }],
        academicYear: created.academicYear || String(new Date().getFullYear()),
        paymentDateIso: todayIso,
        receivedBy: `${adminDisplayName} (Admin)`,
        remarks: `New student admission fee for ${created.name}`,
      };
      const payRes = await api.createPaymentSecure(admPayPayload);
      const createdPayment =
        payRes.ok && payRes.data
          ? payRes.data
          : {
              ...admPayPayload,
              receiptNo: `REC-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
              securityCode: String(Math.floor(10000000 + Math.random() * 90000000)),
              date: new Date().toLocaleString('en-US', { timeZone: 'Asia/Dhaka' }),
              status: 'Confirmed',
            };
      const updatedPayments = [createdPayment, ...payments];
      setPayments(updatedPayments);
      if (typeof window !== 'undefined') {
        localStorage.setItem('bornomala_payments', JSON.stringify(updatedPayments));
      }
    }

    setModal(null);
    showAdminToast(
      admAmt > 0
        ? `Student ${created.name} (${created.id}) saved with ৳${admAmt.toLocaleString('en-BD')} Admission Fee recorded!`
        : `Student ${created.name} (${created.id}) saved successfully!`
    );
  };

  const handlePublishNotice = async (form: {
    title: string;
    priority: string;
    targetAudience: string;
    content: string;
    pdfBase64?: string;
    pdfFileName?: string;
    pdfExternalUrl?: string;
  }): Promise<boolean> => {
    setAdminError(null);
    const payload = {
      ...form,
      category: 'General',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      author: adminDisplayName,
    };
    const res = await api.createNoticeSecure(payload);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to publish notice.');
      return false;
    }
    const { pdfBase64: _b64, ...safeOfflineFields } = payload;
    const created = res.ok && res.data ? res.data : { ...safeOfflineFields, id: Date.now() };
    const updated = [created, ...notices];
    setNotices(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_notices', JSON.stringify(updated));
    }
    showAdminToast(
      created.pdfUrl
        ? `Official notice & PDF published (${created.pdfStorage === 'google-drive' ? 'Saved to Google Drive' : 'Saved'})!`
        : 'Official notice published!'
    );
    return true;
  };

  const handlePublishUrgentNotice = async (text: string): Promise<boolean> => {
    setAdminError(null);
    const res = await api.createUrgentNoticeSecure({ text });
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to publish Joruri Notice.');
      return false;
    }
    const created =
      res.ok && res.data
        ? res.data
        : {
            id: `URG-${Date.now()}`,
            text,
            createdBy: adminDisplayName,
            createdAt: new Date().toISOString(),
            isActive: true,
          };
    const updated = [created, ...urgentNotices];
    setUrgentNotices(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_urgent_notices', JSON.stringify(updated));
    }
    showAdminToast('Joruri Notice published to Homepage ticker!');
    return true;
  };

  const deleteStudent = async (id: string) => {
    setAdminError(null);
    const res = await api.deleteStudentSecure(id);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to delete student.');
      return;
    }
    const updated = students.filter(s => s.id !== id);
    setStudents(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_students', JSON.stringify(updated));
    }
    showAdminToast(`Student ${id} deleted.`);
  };

  const deleteNotice = async (id: number) => {
    setAdminError(null);
    const res = await api.deleteNoticeSecure(id);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to delete notice.');
      return;
    }
    const updated = notices.filter(n => n.id !== id);
    setNotices(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_notices', JSON.stringify(updated));
    }
    showAdminToast('Official notice deleted.');
  };

  const deleteUrgentNotice = async (id: string) => {
    setAdminError(null);
    const res = await api.deleteUrgentNoticeSecure(id);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to delete Joruri Notice.');
      return;
    }
    const updated = urgentNotices.filter(u => String(u.id || u._id) !== String(id));
    setUrgentNotices(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_urgent_notices', JSON.stringify(updated));
    }
    showAdminToast('Joruri Notice removed from Homepage ticker.');
  };

  const handleUpdateTickerSpeed = async (seconds: number): Promise<boolean> => {
    setAdminError(null);
    const clamped = Math.max(10, Math.min(120, Math.round(Number(seconds) || 45)));
    const nextSettings = { ...schoolSettings, tickerSpeed: clamped };
    const res = await api.updateSettingsSecure(nextSettings);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to update Joruri ticker speed.');
      return false;
    }
    const saved = res.ok && res.data ? { ...nextSettings, ...res.data } : nextSettings;
    setSchoolSettings(saved);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_settings', JSON.stringify(saved));
    }
    showAdminToast(`Joruri Notice speed updated to ${clamped}s.`);
    return true;
  };

  const deleteInvoice = async (invoiceId: string) => {
    setAdminError(null);
    const res = await api.deleteInvoiceSecure(invoiceId);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to delete invoice.');
      return;
    }
    const updated = invoices.filter(i => i.invoiceId !== invoiceId);
    setInvoices(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_invoices', JSON.stringify(updated));
    }
    showAdminToast(`Invoice ${invoiceId} deleted.`);
  };

  const deleteExpense = async (voucherNo: string) => {
    setAdminError(null);
    const res = await api.deleteExpenseSecure(voucherNo);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to delete expense.');
      return;
    }
    const updated = expenses.filter(e => e.voucherNo !== voucherNo);
    setExpenses(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_expenses', JSON.stringify(updated));
    }
    showAdminToast(`Expense ${voucherNo} deleted.`);
  };

  const deleteMessage = async (messageId: string) => {
    setAdminError(null);
    const res = await api.deleteMessageSecure(messageId);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to delete message.');
      return;
    }
    const updated = messages.filter(
      m => String(m.messageId || m._id) !== String(messageId)
    );
    setMessages(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_messages', JSON.stringify(updated));
    }
    showAdminToast('Online message deleted.');
  };

  return (
    <div className="min-h-dvh bg-[#ddeaf4] dark:bg-slate-950 text-[#0f2942] dark:text-slate-100 flex flex-col font-sans">
      {/* ─── MOBILE SIDEBAR BACKDROP ─── */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 bg-[#0f2942]/40 backdrop-blur-xs z-40 md:hidden"
        />
      )}

      {/* ─── MOBILE SIDEBAR DRAWER ─── */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 max-w-[80dvw] h-[100svh] bg-[#cfe2f1] dark:bg-slate-900 border-r border-[#b4d0e5] dark:border-slate-800 text-[#0f2942] dark:text-slate-100 flex flex-col transition-transform duration-300 md:hidden safe-pb ${
          mobileSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <AdminSidebarContent
          isMobile
          sidebarOpen={sidebarOpen}
          tab={tab}
          pendingAdmissionsCount={pendingAdmissionsCount}
          messagesCount={messages.length}
          schoolNameBn={schoolSettings?.bengaliName}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onSelectTab={(next, closeMobile) => {
            setTab(next);
            if (closeMobile) setMobileSidebarOpen(false);
          }}
        />
      </aside>

      {/* ─── DESKTOP SIDEBAR ─── */}
      <aside
        className={`hidden md:flex fixed left-0 top-0 h-dvh bg-[#cfe2f1] dark:bg-slate-900 border-r border-[#b4d0e5] dark:border-slate-800 text-[#0f2942] dark:text-slate-100 z-40 transition-all duration-300 flex-col ${
          sidebarOpen ? 'w-64' : 'w-20'
        }`}
      >
        <AdminSidebarContent
          sidebarOpen={sidebarOpen}
          tab={tab}
          pendingAdmissionsCount={pendingAdmissionsCount}
          messagesCount={messages.length}
          schoolNameBn={schoolSettings?.bengaliName}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onSelectTab={next => setTab(next)}
        />
      </aside>

      {/* ─── MAIN CONTENT ─── */}
      <div className={`transition-all duration-300 ml-0 ${sidebarOpen ? 'md:ml-64' : 'md:ml-20'} min-w-0 flex flex-col flex-1`}>
        <AdminHeader
          tab={tab}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          setMobileSidebarOpen={setMobileSidebarOpen}
          onOpenNotices={() => setTab('notices')}
          urgentCount={urgentNotices.length}
          adminDisplayName={adminDisplayName}
        />

        <main className="p-4 sm:p-6 lg:px-8 lg:py-7 flex-1 space-y-5 max-w-[1440px] w-full">
          {authWarning && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold flex flex-wrap items-center justify-between gap-3">
              <span>{authWarning}</span>
              <Link href="/login" className="px-3 py-1.5 rounded-lg bg-amber-600 text-white hover:bg-amber-700 shrink-0">
                Sign In Again
              </Link>
            </div>
          )}
          {adminError && (
            <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-bold flex items-center justify-between gap-3">
              <span>{adminError}</span>
              <button type="button" onClick={() => setAdminError(null)} className="text-red-500 hover:text-red-700">
                <X size={14} />
              </button>
            </div>
          )}
          {promoToast && tab !== 'students' && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <CheckCircle size={16} />
                {promoToast}
              </span>
              <button type="button" onClick={() => setPromoToast(null)} className="text-emerald-500 hover:text-emerald-700">
                <X size={14} />
              </button>
            </div>
          )}

          {tab === 'dashboard' && (
            <AdminDashboardTab
              students={students}
              teachers={teachers}
              staff={staff}
              todayPresent={liveTodayStats.todayPresent}
              todayAbsent={liveTodayStats.todayAbsent}
              payments={payments}
              expenses={expenses}
              admissions={admissions}
              onNavigateTab={next => setTab(next)}
            />
          )}

          {tab === 'students' && (
            <AdminStudentsTab
              students={students}
              classes={classes}
              payments={payments}
              examFees={examFees}
              search={search}
              setSearch={setSearch}
              classFilter={classFilter}
              setClassFilter={setClassFilter}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              promoToast={promoToast}
              setPromoToast={setPromoToast}
              onOpenPromote={openPromoteModal}
              onOpenAddStudent={() => setModal('addStudent')}
              onOpenEditStudent={openEditStudentModal}
              onOpenViewStudent={stu => {
                setSelectedStudent(stu);
                setDrawerTab('overview');
                setModal('viewStudent');
              }}
              onDeleteStudent={deleteStudent}
            />
          )}

          {tab === 'admissions' && (
            <AdmissionsTab
              admissions={admissions}
              setAdmissions={setAdmissions}
              students={students}
              setStudents={setStudents}
              classes={classes}
            />
          )}

          {tab === 'teachers' && (
            <TeachersStaffTab
              teachers={teachers}
              setTeachers={setTeachers}
              staff={staff}
              setStaff={setStaff}
              subjects={subjects}
            />
          )}

          {tab === 'classes' && (
            <ClassesTab
              classes={classes}
              setClasses={setClasses}
              teachers={teachers}
              students={students}
            />
          )}

          {tab === 'subjects' && (
            <SubjectsTab
              subjects={subjects}
              setSubjects={setSubjects}
              classes={classes}
              onToast={showAdminToast}
              onError={setAdminError}
            />
          )}

          {tab === 'routine' && (
            <RoutineTab
              routines={routines}
              setRoutines={setRoutines}
              classes={classes}
              teachers={teachers}
              subjects={subjects}
            />
          )}

          {tab === 'attendance' && (
            <AdminAttendanceTab
              students={students}
              classes={classes}
            />
          )}

          {tab === 'exams' && (
            <ExamsTab
              exams={exams}
              setExams={setExams}
              classes={classes}
              teachers={teachers}
              subjects={subjects}
            />
          )}

          {tab === 'fees' && (
            <FeesManagementTab
              feeStructures={feeStructures}
              setFeeStructures={setFeeStructures}
              examFees={examFees}
              setExamFees={setExamFees}
              invoices={invoices}
              onDeleteInvoice={deleteInvoice}
              onToast={showAdminToast}
              onError={setAdminError}
              Badge={AdminBadge}
              feeColor={feeColor}
            />
          )}

          {tab === 'income' && (
            <AdminIncomeTab
              payments={payments}
              expenses={expenses}
              onDeleteExpense={deleteExpense}
            />
          )}

          {tab === 'notices' && (
            <AdminNoticesTab
              notices={notices}
              urgentNotices={urgentNotices}
              onPublishNotice={handlePublishNotice}
              onDeleteNotice={deleteNotice}
              onPublishUrgent={handlePublishUrgentNotice}
              onDeleteUrgent={deleteUrgentNotice}
              tickerSpeed={schoolSettings?.tickerSpeed}
              onUpdateTickerSpeed={handleUpdateTickerSpeed}
            />
          )}

          {tab === 'media' && (
            <AdminMediaTab
              teachers={teachers}
              setTeachers={setTeachers}
              onToast={showAdminToast}
              onError={setAdminError}
            />
          )}

          {tab === 'messages' && (
            <AdminMessagesTab messages={messages} onDeleteMessage={deleteMessage} />
          )}

          {tab === 'analytics' && <AdminAnalyticsTab students={students} classes={classes} />}

          {tab === 'settings' && (
            <AdminSettingsTab
              schoolSettings={schoolSettings}
              setSchoolSettings={setSchoolSettings}
              onToast={showAdminToast}
              onError={setAdminError}
            />
          )}
        </main>
      </div>

      {/* ─── DIALOG: ADD STUDENT (STRICT X CLOSE) ─── */}
      <AppDialog
        open={modal === 'addStudent'}
        onClose={() => setModal(null)}
        titleId="add-student-dialog-title"
        title="Add New Student"
        subtitle="Complete admission & profile details (Roll & Admission Fee auto-tracked)"
        maxWidthClass="max-w-2xl"
        allowBackdropClose={false}
        headerClassName="bg-indigo-700 text-white"
      >
        <StudentForm
          mode="admin"
          classes={classes}
          existingStudents={students}
          onSubmit={handleAddStudentData}
          onCancel={() => setModal(null)}
        />
      </AppDialog>

      {/* ─── DIALOG: EDIT STUDENT (STRICT X CLOSE) ─── */}
      <AppDialog
        open={modal === 'editStudent' && Boolean(editingStudent)}
        onClose={() => {
          setEditingStudent(null);
          setModal(null);
        }}
        titleId="edit-student-dialog-title"
        title={editingStudent ? `Edit Student — ${editingStudent.name}` : 'Edit Student'}
        subtitle={
          editingStudent
            ? `ID: ${editingStudent.id} • Class ${editingStudent.class}-${editingStudent.section} • Roll ${editingStudent.roll}`
            : ''
        }
        maxWidthClass="max-w-2xl"
        allowBackdropClose={false}
        headerClassName="bg-amber-600 text-white"
      >
        {editingStudent && (
          <StudentForm
            key={editingStudent.id}
            mode="admin"
            initialData={{
              name: editingStudent.name || '',
              class: String(editingStudent.class || '10'),
              section: editingStudent.section || 'A',
              roll: editingStudent.roll || '',
              gender: editingStudent.gender || 'Male',
              dob: editingStudent.dob || '2012-05-15',
              bloodGroup: editingStudent.bloodGroup || 'B+',
              religion: editingStudent.religion || 'Islam',
              nationality: editingStudent.nationality || 'Bangladeshi',
              birthRegNo: editingStudent.birthRegNo || '',
              prevSchool: editingStudent.prevSchool || '',
              photo: editingStudent.photo || '',
              email: editingStudent.email || '',
              phone: editingStudent.phone || '',
              secondaryPhone: editingStudent.secondaryPhone || '',
              fatherName: editingStudent.fatherName || editingStudent.guardian?.name || '',
              fatherPhone: editingStudent.fatherPhone || editingStudent.guardian?.phone || '',
              fatherOccupation: editingStudent.fatherOccupation || editingStudent.guardian?.occupation || '',
              motherName: editingStudent.motherName || '',
              motherPhone: editingStudent.motherPhone || '',
              motherOccupation: editingStudent.motherOccupation || '',
              address: editingStudent.address || '',
              permanentAddress: editingStudent.permanentAddress || '',
              feeStatus: editingStudent.feeStatus || 'pending',
              admissionFee: editingStudent.admissionFee ? String(editingStudent.admissionFee) : '',
            }}
            classes={classes}
            existingStudents={students}
            submitLabel="Save Student Changes"
            onSubmit={handleEditStudentData}
            onCancel={() => {
              setEditingStudent(null);
              setModal(null);
            }}
          />
        )}
      </AppDialog>

      {/* ─── DIALOG: VIEW STUDENT PROFILE ─── */}
      <AppDialog
        open={modal === 'viewStudent' && Boolean(selectedStudent)}
        onClose={() => setModal(null)}
        titleId="view-student-dialog-title"
        title={selectedStudent ? `Student Profile — ${selectedStudent.name}` : 'Student Profile'}
        subtitle={
          selectedStudent
            ? `ID: ${selectedStudent.id} • Class ${selectedStudent.class}-${selectedStudent.section} • Roll ${selectedStudent.roll}`
            : ''
        }
        maxWidthClass="max-w-2xl"
        allowBackdropClose={false}
        headerClassName="bg-slate-900 text-white"
      >
        {selectedStudent && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 rounded-2xl">
              <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                {selectedStudent.photo ? (
                  <img
                    src={selectedStudent.photo}
                    alt={selectedStudent.name}
                    className="w-16 h-20 rounded-2xl object-cover shrink-0 shadow border border-white"
                  />
                ) : (
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-lg font-bold shrink-0 shadow"
                    style={{ background: selectedStudent.avatarColor || '#4f46e5' }}
                  >
                    {selectedStudent.avatarInitial || selectedStudent.name?.slice(0, 2)}
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-slate-100 truncate">
                    {selectedStudent.name}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
                    ID: {selectedStudent.id} &bull; Class {selectedStudent.class}-{selectedStudent.section} &bull; Roll {selectedStudent.roll}
                  </p>
                  {selectedStudent.academicYear && (
                    <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold">
                      Academic Session: {selectedStudent.academicYear}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditStudentModal(selectedStudent)}
                  className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow transition"
                >
                  <Edit3 size={15} />
                  <span>Edit Info</span>
                </button>
                <button
                  type="button"
                  onClick={() => openPromoteModal(selectedStudent)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow transition"
                >
                  <ArrowUpCircle size={15} />
                  <span>Upgrade Class</span>
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              {(['overview', 'attendance', 'marks'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDrawerTab(t)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    drawerTab === t
                      ? 'bg-indigo-600 text-white shadow'
                      : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300'
                  }`}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>

            {drawerTab === 'overview' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="text-gray-400 text-[10px] block">Gender</span>
                    <p className="font-semibold">{selectedStudent.gender}</p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="text-gray-400 text-[10px] block">Date of Birth</span>
                    <p className="font-semibold">{selectedStudent.dob || 'N/A'}</p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="text-gray-400 text-[10px] block">Blood Group</span>
                    <p className="font-bold text-rose-600">{selectedStudent.bloodGroup || 'N/A'}</p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="text-gray-400 text-[10px] block">Religion &amp; Nationality</span>
                    <p className="font-semibold">
                      {selectedStudent.religion || 'Islam'} &bull; {selectedStudent.nationality || 'Bangladeshi'}
                    </p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="text-gray-400 text-[10px] block">Admission Fee Recorded</span>
                    <p className="font-mono font-bold text-emerald-600">
                      ৳{(Number(selectedStudent.admissionFee) || 0).toLocaleString('en-BD')}
                    </p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="text-gray-400 text-[10px] block">Student Email</span>
                    <p className="font-semibold truncate">{selectedStudent.email || 'N/A'}</p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="text-gray-400 text-[10px] block">Phone 1 (Primary)</span>
                    <p className="font-mono font-semibold">
                      {selectedStudent.phone || selectedStudent.fatherPhone || selectedStudent.guardian?.phone || 'N/A'}
                    </p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="text-gray-400 text-[10px] block">Phone 2 (Secondary)</span>
                    <p className="font-mono font-semibold">
                      {selectedStudent.secondaryPhone || selectedStudent.motherPhone || 'N/A'}
                    </p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="text-gray-400 text-[10px] block">Father&apos;s Info</span>
                    <p className="font-semibold">{selectedStudent.fatherName || selectedStudent.guardian?.name || 'N/A'}</p>
                    {(selectedStudent.fatherPhone || selectedStudent.fatherOccupation) && (
                      <p className="text-[11px] text-gray-500">
                        {[selectedStudent.fatherPhone, selectedStudent.fatherOccupation].filter(Boolean).join(' • ')}
                      </p>
                    )}
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="text-gray-400 text-[10px] block">Mother&apos;s Info</span>
                    <p className="font-semibold">{selectedStudent.motherName || 'N/A'}</p>
                    {(selectedStudent.motherPhone || selectedStudent.motherOccupation) && (
                      <p className="text-[11px] text-gray-500">
                        {[selectedStudent.motherPhone, selectedStudent.motherOccupation].filter(Boolean).join(' • ')}
                      </p>
                    )}
                  </div>
                  <div className="sm:col-span-2 p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="text-gray-400 text-[10px] block">Present &amp; Permanent Address</span>
                    <p className="font-medium">{selectedStudent.address || 'N/A'}</p>
                    {selectedStudent.permanentAddress && selectedStudent.permanentAddress !== selectedStudent.address && (
                      <p className="text-gray-500 mt-0.5">Permanent: {selectedStudent.permanentAddress}</p>
                    )}
                  </div>
                </div>

                {(selectedStudent.promotionHistory || []).length > 0 && (
                  <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300 block">
                      Class Upgrade / Promotion History
                    </span>
                    {selectedStudent.promotionHistory.map((h: any, i: number) => (
                      <div key={i} className="text-[11px] flex items-center justify-between text-gray-700 dark:text-slate-200">
                        <span>
                          Class {h.fromClass}-{h.fromSection} &rarr; <strong>Class {h.toClass}-{h.toSection}</strong> ({h.academicYear})
                        </span>
                        <span className="font-mono text-gray-400">{h.promotedAt}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {drawerTab === 'attendance' && (
              <div tabIndex={0} role="region" aria-label="Student Attendance History" className="responsive-table-wrap">
                <table className="responsive-stack-table w-full text-xs min-w-[350px]">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500">
                      <th scope="col" className="text-left px-3 py-2 font-semibold">Month</th>
                      <th scope="col" className="px-3 py-2 font-semibold text-center">Present</th>
                      <th scope="col" className="px-3 py-2 font-semibold text-center">Absent</th>
                      <th scope="col" className="px-3 py-2 font-semibold text-center">Late</th>
                      <th scope="col" className="px-3 py-2 font-semibold text-right">Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
                    {(selectedStudent.attendanceMonthly || []).map((m: any, i: number) => (
                      <tr key={i}>
                        <td data-label="Month" className="px-3 py-2 font-semibold">{m.month}</td>
                        <td data-label="Present" className="px-3 py-2 text-center text-emerald-600 font-bold">{m.present}</td>
                        <td data-label="Absent" className="px-3 py-2 text-center text-rose-500 font-bold">{m.absent}</td>
                        <td data-label="Late" className="px-3 py-2 text-center text-amber-500">{m.late}</td>
                        <td data-label="Rate" className="px-3 py-2 text-right font-black">{m.rate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {drawerTab === 'marks' && (
              <div tabIndex={0} role="region" aria-label="Student Marks History" className="responsive-table-wrap">
                <table className="responsive-stack-table w-full text-xs min-w-[350px]">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500">
                      <th scope="col" className="text-left px-3 py-2 font-semibold">Subject</th>
                      <th scope="col" className="px-3 py-2 font-semibold text-center">Marks</th>
                      <th scope="col" className="px-3 py-2 font-semibold text-center">Total</th>
                      <th scope="col" className="px-3 py-2 font-semibold text-right">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
                    {(selectedStudent.marks || []).map((m: any, i: number) => (
                      <tr key={i}>
                        <td data-label="Subject" className="px-3 py-2 font-bold">{m.subject}</td>
                        <td data-label="Marks" className="px-3 py-2 text-center font-bold">{m.marks}</td>
                        <td data-label="Total" className="px-3 py-2 text-center text-gray-400">{m.total}</td>
                        <td data-label="Grade" className="px-3 py-2 text-right">
                          <AdminBadge text={m.grade} color="bg-indigo-100 text-indigo-700" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </AppDialog>

      {/* ─── DIALOG: PROMOTE / UPGRADE STUDENT CLASS (STRICT X CLOSE) ─── */}
      <AppDialog
        open={modal === 'promoteStudent'}
        onClose={() => setModal(null)}
        titleId="promote-student-dialog-title"
        title="Upgrade / Promote Student Class"
        subtitle="Move selected student(s) to the next academic class & assign new roll"
        maxWidthClass="max-w-2xl"
        allowBackdropClose={false}
        headerClassName="bg-emerald-700 text-white"
      >
        <div className="space-y-4">
          {promoError && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-semibold flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{promoError}</span>
            </div>
          )}

          <form onSubmit={handleConfirmPromote} className="space-y-4 text-xs sm:text-sm">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-gray-500 block mb-1">Current Class</label>
                  <select
                    value={promoSourceClass}
                    onChange={e => {
                      const cls = e.target.value;
                      const curNum = parseInt(cls, 10);
                      const nextCls = !Number.isNaN(curNum) && curNum < 10 ? String(curNum + 1) : 'Graduated';
                      setPromoSourceClass(cls);
                      setPromoSourceSection('all');
                      setPromoTargetClass(nextCls);
                      const matching = students.filter(s => String(s.class) === cls);
                      setPromoSelectedIds(matching.map(s => s.id));
                    }}
                    className="w-full border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 text-xs font-semibold outline-none"
                  >
                    {classes.map((c: any) => (
                      <option key={c.classId} value={String(c.classId)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-gray-500 block mb-1">Current Section</label>
                  <select
                    value={promoSourceSection}
                    onChange={e => {
                      const sec = e.target.value;
                      setPromoSourceSection(sec);
                      const matching = students.filter(
                        s => String(s.class) === promoSourceClass && (sec === 'all' || s.section === sec)
                      );
                      setPromoSelectedIds(matching.map(s => s.id));
                    }}
                    className="w-full border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 text-xs font-semibold outline-none"
                  >
                    <option value="all">All Sections</option>
                    {(classes.find(c => String(c.classId) === promoSourceClass)?.sections || ['A', 'B']).map((sec: string) => (
                      <option key={sec} value={sec}>
                        Section {sec}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {(() => {
                const pool = students.filter(
                  s =>
                    String(s.class) === String(promoSourceClass) &&
                    (promoSourceSection === 'all' || s.section === promoSourceSection)
                );
                return (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-gray-600 dark:text-slate-300">
                        Choose Students ({promoSelectedIds.length} of {pool.length} selected)
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setPromoSelectedIds(pool.map(s => s.id))}
                          className="text-indigo-600 font-bold hover:underline"
                        >
                          Select All
                        </button>
                        <button
                          type="button"
                          onClick={() => setPromoSelectedIds([])}
                          className="text-gray-500 font-bold hover:underline"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                    <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                      {pool.length === 0 ? (
                        <p className="text-xs text-gray-400 py-3 text-center">No students in this class/section.</p>
                      ) : (
                        pool.map(st => {
                          const checked = promoSelectedIds.includes(st.id);
                          return (
                            <label
                              key={st.id}
                              className={`flex items-center justify-between p-2 rounded-xl border cursor-pointer text-xs transition ${
                                checked
                                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                                  : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={e => {
                                    if (e.target.checked) {
                                      setPromoSelectedIds(prev => [...prev, st.id]);
                                    } else {
                                      setPromoSelectedIds(prev => prev.filter(id => id !== st.id));
                                    }
                                  }}
                                  className="rounded text-emerald-600"
                                />
                                <span className="font-bold text-gray-800 dark:text-slate-100">{st.name}</span>
                              </div>
                              <span className="text-[11px] font-mono text-gray-500">
                                {st.id} &bull; {st.class}-{st.section} (Roll {st.roll})
                              </span>
                            </label>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 space-y-3">
              <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                Target Next Class Details
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 block mb-1">
                    Upgrade to Class *
                  </label>
                  <select
                    value={promoTargetClass}
                    onChange={e => setPromoTargetClass(e.target.value)}
                    className="w-full border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 text-xs font-bold outline-none"
                  >
                    {classes.map((c: any) => (
                      <option key={c.classId} value={String(c.classId)}>
                        {c.name}
                      </option>
                    ))}
                    <option value="Graduated">Graduated (Alumni)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 block mb-1">
                    Target Section *
                  </label>
                  <select
                    value={promoTargetSection}
                    onChange={e => setPromoTargetSection(e.target.value)}
                    className="w-full border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 text-xs font-semibold outline-none"
                  >
                    {(classes.find(c => String(c.classId) === String(promoTargetClass))?.sections || ['A', 'B']).map((sec: string) => (
                      <option key={sec} value={sec}>
                        Section {sec}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 block mb-1">
                    New Session Year
                  </label>
                  <input
                    value={promoYear}
                    onChange={e => setPromoYear(e.target.value)}
                    placeholder="2027"
                    className="w-full border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 text-xs font-mono outline-none"
                  />
                </div>
              </div>

              {promoSelectedIds.length === 1 && (
                <div>
                  <label className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 block mb-1">
                    New Roll Number (leave blank for merit/auto-assign)
                  </label>
                  <input
                    value={promoNewRoll}
                    onChange={e => setPromoNewRoll(e.target.value)}
                    placeholder="Auto merit / next roll"
                    className="w-full border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 text-xs outline-none"
                  />
                </div>
              )}

              {/* Roll Number Assignment Mode (Merit Total Marks vs Admin Manual Set vs Sequential) */}
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-700 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-gray-600 dark:text-slate-300 block mb-1">
                      New Class Roll Assignment
                    </label>
                    <select
                      value={promoRollMode}
                      onChange={e => setPromoRollMode(e.target.value as 'merit' | 'manual' | 'sequential')}
                      className="w-full border border-emerald-200 dark:border-slate-700 bg-emerald-50/40 dark:bg-slate-800 rounded-xl px-3 py-2 text-xs font-bold outline-none"
                    >
                      <option value="merit">Auto by Total Marks / Teacher Merit Roll</option>
                      <option value="manual">Admin Custom / Manual Roll Set</option>
                      <option value="sequential">Sequential Order (Current Roll Order)</option>
                    </select>
                  </div>
                  {promoRollMode === 'merit' && (
                    <div>
                      <label className="text-[11px] font-bold text-gray-600 dark:text-slate-300 block mb-1">
                        Merit Exam Basis
                      </label>
                      <select
                        value={promoMeritExam}
                        onChange={e => setPromoMeritExam(e.target.value)}
                        className="w-full border border-emerald-200 dark:border-slate-700 bg-emerald-50/40 dark:bg-slate-800 rounded-xl px-3 py-2 text-xs font-semibold outline-none"
                      >
                        <option value="Annual">Annual Examination (Default)</option>
                        <option value="Half-Yearly">Half-Yearly Examination</option>
                        <option value="1st Class Test">1st Class Test</option>
                        <option value="2nd Class Test">2nd Class Test</option>
                        <option value="all">Combined All Exam Marks</option>
                      </select>
                    </div>
                  )}
                </div>

                {promoMeritPreview.length > 0 && (
                  <div className="max-h-40 overflow-y-auto space-y-1.5 pt-1 border-t border-emerald-100 dark:border-slate-800">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase text-gray-400 px-1">
                      <span>Merit Rank &amp; Student</span>
                      <span>Total Marks &rarr; New Roll</span>
                    </div>
                    {promoMeritPreview.map((entry, idx) => {
                      const previewRoll =
                        promoRollMode === 'manual'
                          ? (promoManualRolls[entry.studentId] ?? entry.suggestedRoll)
                          : promoRollMode === 'sequential'
                          ? String(promoTargetStartRoll + idx).padStart(2, '0')
                          : entry.suggestedRoll;
                      return (
                        <div
                          key={entry.studentId}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-50/50 dark:bg-slate-800/70 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-gray-800 dark:text-slate-100">
                              #{entry.rank} {entry.student.name}
                            </span>
                            <span className="block text-[10px] text-gray-500">
                              Current Roll {entry.student.roll}
                              {entry.teacherAssignedNextRoll
                                ? ` • Teacher Merit Roll: ${entry.teacherAssignedNextRoll}`
                                : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] font-mono text-indigo-700 dark:text-indigo-300 font-bold">
                              {entry.totalObtained} marks
                            </span>
                            {promoRollMode === 'manual' ? (
                              <input
                                type="text"
                                aria-label={`New roll for ${entry.student.name}`}
                                value={previewRoll}
                                onChange={e =>
                                  setPromoManualRolls(prev => ({
                                    ...prev,
                                    [entry.studentId]: e.target.value,
                                  }))
                                }
                                className="w-14 px-2 py-1 rounded-lg border border-emerald-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono font-bold text-center text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                              />
                            ) : (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white font-mono font-bold text-[11px]">
                                Roll {previewRoll}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={promoResetFees}
                  onChange={e => setPromoResetFees(e.target.checked)}
                  className="rounded text-emerald-600"
                />
                <span>Reset fee status to Pending for the new academic session</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="px-4 py-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold shadow flex items-center gap-2 text-xs"
              >
                <ArrowUpCircle size={15} />
                <span>
                  Confirm Upgrade ({promoSelectedIds.length} Student{promoSelectedIds.length === 1 ? '' : 's'})
                </span>
              </button>
            </div>
          </form>
        </div>
      </AppDialog>
    </div>
  );
}
