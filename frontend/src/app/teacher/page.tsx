'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  GraduationCap,
  Layers,
  LogOut,
  Menu,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  api,
  getClassDisplayName,
  getSubjectsForClass,
  INITIAL_CLASSES,
  INITIAL_NOTICES,
  INITIAL_ROUTINE,
  INITIAL_STUDENTS,
  INITIAL_SUBJECTS,
  INITIAL_TEACHERS,
  RoutinePeriod,
} from '@/lib/api';
import { getPortalPathForRole, clearStoredSession } from '@/components/shared/AutoLogoutBanner';
import { getAuthSessionRaw } from '@/lib/authSession';
import { useHistoryBackClose } from '@/lib/useUrlTab';
import AttendanceView from '@/components/teacher/AttendanceView';
import MarksEntryView from '@/components/teacher/MarksEntryView';
import MyStudentsView from '@/components/teacher/MyStudentsView';
import StudentsInfoModal from '@/components/teacher/StudentsInfoModal';
import ClassTeacherMeritModal from '@/components/teacher/ClassTeacherMeritModal';
import TeacherDialog from '@/components/teacher/TeacherDialog';
import {
  AssignedClassCard,
  buildTeacherAssignedClasses,
  getClassTeacherSectionsForTeacher,
  getDhakaTodayInfo,
  getTodaysTeacherPeriods,
  isSameTeacher,
  resolveTeacherProfile,
  ROUTINE_DAYS,
} from '@/components/teacher/teacherUtils';

type Tab = 'dashboard' | 'classes' | 'routine' | 'students';
type ClassSubView = 'attendance' | 'marks' | null;

const SIDEBAR_ITEMS: { key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: Layers },
  { key: 'classes', label: 'My Classes', icon: GraduationCap },
  { key: 'routine', label: 'Class Routine', icon: Clock },
  { key: 'students', label: 'My Students', icon: Users },
];

function TeacherPortalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawTab = searchParams.get('tab');
  const tab: Tab =
    rawTab === 'classes' || rawTab === 'routine' || rawTab === 'students' ? rawTab : 'dashboard';
  const rawView = searchParams.get('view');
  const activeView: ClassSubView =
    tab === 'classes' && (rawView === 'attendance' || rawView === 'marks') ? rawView : null;
  const viewClassId = searchParams.get('class') || '';
  const viewSection = (searchParams.get('section') || 'A').toUpperCase();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [sessionUser, setSessionUser] = useState<{ email?: string; name?: string; role?: string } | null>(null);

  // Core data states (synced from API + localStorage)
  const [teachers, setTeachers] = useState<any[]>(INITIAL_TEACHERS);
  const [students, setStudents] = useState<any[]>(INITIAL_STUDENTS);
  const [classes, setClasses] = useState<any[]>(INITIAL_CLASSES);
  const [subjects, setSubjects] = useState<any[]>(INITIAL_SUBJECTS);
  const [notices, setNotices] = useState<any[]>(INITIAL_NOTICES);
  const [routines, setRoutines] = useState<Record<string, RoutinePeriod[]>>(INITIAL_ROUTINE);
  const [savedAttendanceSheets, setSavedAttendanceSheets] = useState<
    Record<string, Record<string, 'P' | 'A' | 'L' | 'E'>>
  >({});

  // Popups
  const [studentsInfoTarget, setStudentsInfoTarget] = useState<{ classId: string; section: string } | null>(null);
  const [meritRollTarget, setMeritRollTarget] = useState<{ classId: string; section: string } | null>(null);
  const [selectedNotice, setSelectedNotice] = useState<any | null>(null);

  useHistoryBackClose(
    Boolean(studentsInfoTarget),
    () => setStudentsInfoTarget(null),
    'teacher-students-info'
  );
  useHistoryBackClose(
    Boolean(meritRollTarget),
    () => setMeritRollTarget(null),
    'teacher-merit-roll'
  );
  useHistoryBackClose(
    Boolean(selectedNotice),
    () => setSelectedNotice(null),
    'teacher-notice-detail'
  );

  // Routine tab sub-mode
  const [routineMode, setRoutineMode] = useState<'personal' | 'class'>('personal');
  const [routineClassKey, setRoutineClassKey] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sessionRaw = getAuthSessionRaw();
      if (!sessionRaw) {
        router.push('/login');
        return;
      }
      try {
        const parsed = JSON.parse(sessionRaw);
        if (!parsed?.isLoggedIn) {
          clearStoredSession();
          router.replace('/login');
          return;
        }
        if (!['Teacher', 'Admin'].includes(parsed.role)) {
          router.replace(getPortalPathForRole(parsed.role));
          return;
        }
        setSessionUser(parsed);
      } catch {
        clearStoredSession();
        router.replace('/login');
        return;
      }

      try {
        const savedTeachers = localStorage.getItem('bornomala_teachers');
        if (savedTeachers) setTeachers(JSON.parse(savedTeachers));
        const savedStudents = localStorage.getItem('bornomala_students');
        if (savedStudents) setStudents(JSON.parse(savedStudents));
        const savedClasses = localStorage.getItem('bornomala_classes');
        if (savedClasses) setClasses(JSON.parse(savedClasses));
        const savedSubjects = localStorage.getItem('bornomala_subjects');
        if (savedSubjects) setSubjects(JSON.parse(savedSubjects));
        const savedNotices = localStorage.getItem('bornomala_notices');
        if (savedNotices) setNotices(JSON.parse(savedNotices));
        const savedRoutines = localStorage.getItem('bornomala_routines');
        if (savedRoutines) setRoutines({ ...INITIAL_ROUTINE, ...JSON.parse(savedRoutines) });
        const savedAtt = localStorage.getItem('bornomala_attendance_sheets');
        if (savedAtt) setSavedAttendanceSheets(JSON.parse(savedAtt));
      } catch (err) {
        console.error(err);
      }
    }

    const syncTeacherData = async () => {
      const [tchRes, stuRes, clsRes, subRes, ntcRes, rtnRes] = await Promise.all([
        api.getTeachersSecure(),
        api.getStudentsSecure(),
        api.getClassesSecure(),
        api.getSubjectsSecure(),
        api.getNoticesSecure(),
        api.getRoutinesSecure(),
      ]);

      if (tchRes.ok && Array.isArray(tchRes.data) && tchRes.data.length > 0) {
        setTeachers(tchRes.data);
      }
      if (stuRes.ok && Array.isArray(stuRes.data)) {
        setStudents(stuRes.data);
      }
      if (clsRes.ok && Array.isArray(clsRes.data) && clsRes.data.length > 0) {
        setClasses(clsRes.data);
      }
      if (subRes.ok && Array.isArray(subRes.data) && subRes.data.length > 0) {
        setSubjects(subRes.data);
        localStorage.setItem('bornomala_subjects', JSON.stringify(subRes.data));
      }
      if (ntcRes.ok && Array.isArray(ntcRes.data)) {
        setNotices(ntcRes.data);
      }
      if (rtnRes.ok && rtnRes.data && typeof rtnRes.data === 'object') {
        setRoutines({ ...INITIAL_ROUTINE, ...rtnRes.data });
      }
    };

    syncTeacherData();
  }, [router]);

  // Logged-in Teacher Profile
  const teacher = useMemo(
    () => resolveTeacherProfile(sessionUser, teachers),
    [sessionUser, teachers]
  );

  // Class Teacher Sections & Assigned Classes
  const classTeacherSections = useMemo(
    () => getClassTeacherSectionsForTeacher(teacher, classes),
    [teacher, classes]
  );

  const assignedClasses = useMemo<AssignedClassCard[]>(
    () => buildTeacherAssignedClasses(teacher, classes, routines, students),
    [teacher, classes, routines, students]
  );

  // Set default routine class key once assigned classes resolve
  useEffect(() => {
    if (!routineClassKey && assignedClasses.length > 0) {
      setRoutineClassKey(assignedClasses[0].key);
    }
  }, [assignedClasses, routineClassKey]);

  // Dhaka Today Info & Periods
  const todayInfo = useMemo(() => getDhakaTodayInfo(), []);
  const todaysPeriods = useMemo(
    () => getTodaysTeacherPeriods(teacher, classes, routines, todayInfo.dayKey),
    [teacher, classes, routines, todayInfo.dayKey]
  );

  // Admin Notices received by Teachers (include 'Teachers', 'All', or legacy untargeted)
  const teacherNotices = useMemo(() => {
    return notices.filter(n => n.targetAudience !== 'Public');
  }, [notices]);

  // Personal weekly routine matrix aggregated across all classes
  const personalRoutineMatrix = useMemo(() => {
    const periodMap = new Map<
      number,
      {
        period: number;
        time: string;
        slots: Record<string, { subject: string; classId: string; section: string; room: string }[]>;
      }
    >();

    for (const [routineKey, periods] of Object.entries(routines || {})) {
      if (!Array.isArray(periods)) continue;
      const [rawClassId, rawSec = 'A'] = routineKey.split('-');
      const classId = String(rawClassId);
      const section = String(rawSec).toUpperCase();
      const clsObj = classes.find(c => String(c.classId) === classId);
      const room = clsObj?.room || `Room ${classId}01`;

      for (const p of periods) {
        if (!periodMap.has(p.period)) {
          periodMap.set(p.period, {
            period: p.period,
            time: p.time,
            slots: { sat: [], sun: [], mon: [], tue: [], wed: [], thu: [] },
          });
        }
        const entry = periodMap.get(p.period)!;

        for (const d of ROUTINE_DAYS) {
          const slot = p[d.key] as any;
          const slotTeacher = typeof slot === 'string' ? '' : slot?.teacher || '';
          const slotSubject = typeof slot === 'string' ? slot : slot?.subject || '';
          if (slotTeacher && isSameTeacher(slotTeacher, teacher.name) && slotSubject && slotSubject !== 'Free / Study') {
            entry.slots[d.key].push({
              subject: slotSubject,
              classId,
              section,
              room,
            });
          }
        }
      }
    }

    return Array.from(periodMap.values()).sort((a, b) => a.period - b.period);
  }, [routines, classes, teacher.name]);

  // Navigation helpers (push URL so browser Back returns cleanly to My Classes)
  const navigateTab = (nextTab: Tab) => {
    setSidebarOpen(false);
    router.push(`/teacher?tab=${nextTab}`);
  };

  const openClassSubView = (view: 'attendance' | 'marks', classId: string, section: string) => {
    router.push(
      `/teacher?tab=classes&view=${view}&class=${encodeURIComponent(classId)}&section=${encodeURIComponent(section)}`
    );
  };

  const returnToClassesMain = () => {
    router.push('/teacher?tab=classes');
  };

  const activeCardForView = useMemo(
    () =>
      assignedClasses.find(
        c => c.classId === String(viewClassId) && c.section === String(viewSection).toUpperCase()
      ),
    [assignedClasses, viewClassId, viewSection]
  );

  const selectedRoutineKey = routineClassKey || assignedClasses[0]?.key || '10-A';
  const selectedClassRoutinePeriods: RoutinePeriod[] =
    routines[selectedRoutineKey] || INITIAL_ROUTINE[selectedRoutineKey] || INITIAL_ROUTINE['10-A'] || [];

  return (
    <div className="flex min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans">
      {/* Live Toast Region */}
      <div role="status" aria-live="polite" className="fixed top-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 pointer-events-none">
        {toastMessage && (
          <div className="pointer-events-auto bg-indigo-600 text-white px-4 sm:px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="text-sm font-semibold">{toastMessage}</span>
          </div>
        )}
      </div>

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 md:hidden"
        />
      )}

      {/* Left Sidebar (4 Tabs Only) */}
      <aside
        id="teacher-sidebar"
        aria-label="Teacher portal navigation"
        className={`fixed inset-y-0 left-0 z-40 w-64 max-w-[80dvw] md:max-w-none h-[100svh] bg-slate-900 text-white flex flex-col transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0 border-r border-slate-800`}
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 flex items-center justify-center font-black text-white text-lg shadow-lg">
              <GraduationCap className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-wide">Bornomala Faculty</div>
              <div className="text-[11px] text-indigo-400 font-mono">Teacher Portal</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Dynamic Logged-in Teacher Card */}
        <div className="p-4 mx-3 my-3 bg-slate-800/80 rounded-2xl border border-slate-700/60 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center font-bold text-white text-sm shadow shrink-0">
            {teacher.avatar}
          </div>
          <div className="overflow-hidden min-w-0">
            <div className="text-xs font-bold truncate">{teacher.name}</div>
            <div className="text-[10px] text-indigo-300 truncate">
              {classTeacherSections.length > 0
                ? `Class Teacher: ${classTeacherSections.map(s => `${s.classId}-${s.section}`).join(', ')}`
                : 'Subject Teacher'}
            </div>
            <div className="text-[10px] text-slate-400 truncate">{teacher.designation}</div>
          </div>
        </div>

        <nav aria-label="Primary sections" className="flex-1 px-3 space-y-1.5 overflow-y-auto pt-1">
          {SIDEBAR_ITEMS.map(item => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => navigateTab(item.key)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/30'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => {
              clearStoredSession();
              router.push('/');
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 min-h-[40px] bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 rounded-xl text-xs text-rose-300 hover:text-rose-200 font-bold transition"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Logout</span>
          </button>
          <Link
            href="/"
            className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exit to Public Portal</span>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:ml-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 sm:px-4 md:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
              aria-controls="teacher-sidebar"
              className="md:hidden shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2 min-w-0">
                <span className="truncate">{teacher.name}</span>
                {classTeacherSections.length > 0 && (
                  <span className="hidden sm:inline-flex shrink-0 text-[11px] font-bold text-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-300 px-2.5 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
                    Class Teacher: {classTeacherSections.map(s => `${s.classId}-${s.section}`).join(', ')}
                  </span>
                )}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block truncate">
                {teacher.designation} &bull; {todayInfo.dayLabel}, {todayInfo.dateStr}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigateTab('classes')}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3.5 min-h-[40px] rounded-xl transition shadow-sm"
            >
              <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>My Classes ({assignedClasses.length})</span>
            </button>
          </div>
        </header>

        <main className="p-4 md:p-8 space-y-6 flex-1">
          {/* ══════════════════════════════════════════════════════════
              TAB 1: DASHBOARD
              ══════════════════════════════════════════════════════════ */}
          {tab === 'dashboard' && (
            <div className="space-y-6">
              {/* Teacher Name & Today's Scheduled Periods */}
              <section
                aria-labelledby="dashboard-today-heading"
                className="bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 text-white p-6 md:p-8 rounded-3xl shadow-xl space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                      Welcome Back
                    </span>
                    <h2 id="dashboard-today-heading" className="text-2xl sm:text-3xl font-extrabold mt-1">
                      {teacher.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300 mt-1">
                      {todayInfo.dayKey === 'fri'
                        ? `Today is ${todayInfo.dayLabel} (Weekly Holiday). Enjoy your day!`
                        : `You have ${todaysPeriods.length} class period${todaysPeriods.length === 1 ? '' : 's'} scheduled for today (${todayInfo.dayLabel}).`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 bg-white/10 border border-white/15 px-4 py-2.5 rounded-2xl text-xs font-mono shrink-0">
                    <Calendar className="w-4 h-4 text-indigo-300" aria-hidden="true" />
                    <span>{todayInfo.dayLabel} &bull; {todayInfo.dateStr}</span>
                  </div>
                </div>

                {/* Today's Class Periods from Admin Routine */}
                {todaysPeriods.length === 0 ? (
                  <div className="bg-white/10 backdrop-blur-md p-5 rounded-2xl border border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-sm">
                        {todayInfo.dayKey === 'fri'
                          ? 'No Classes Today (Friday Holiday)'
                          : `No Periods Scheduled for ${todayInfo.dayLabel}`}
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Your weekly schedule is synced directly from Admin&apos;s Class Routine.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTab('routine')}
                      className="px-4 py-2 bg-white/15 hover:bg-white/25 rounded-xl text-xs font-bold transition shrink-0"
                    >
                      View Weekly Routine
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {todaysPeriods.map((item, idx) => (
                      <div
                        key={`${item.classId}-${item.section}-${item.period}-${idx}`}
                        className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/15 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                            Period {item.period}
                          </span>
                          <span className="text-[11px] font-mono text-indigo-200">{item.time}</span>
                        </div>
                        <div className="font-bold text-sm text-white">{item.subject}</div>
                        <div className="text-xs text-slate-300">
                          {item.className || getClassDisplayName(classes, item.classId)} - Section {item.section} &bull; {item.room}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Quick Summary Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Assigned Classes</span>
                    <GraduationCap className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-slate-100">
                    {assignedClasses.length} Sections
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {classTeacherSections.length > 0
                      ? `Class Teacher of ${classTeacherSections.map(s => `${s.classId}-${s.section}`).join(', ')}`
                      : 'Subject Teaching Assignments'}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Today&apos;s Periods</span>
                    <Clock className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  </div>
                  <div className="text-2xl font-black text-emerald-600">
                    {todaysPeriods.length} Classes
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Synced from Admin Class Routine
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Admin Notices</span>
                    <Bell className="w-4 h-4 text-amber-600" aria-hidden="true" />
                  </div>
                  <div className="text-2xl font-black text-amber-600">
                    {teacherNotices.length} Notices
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Received from School Administration
                  </div>
                </div>
              </div>

              {/* Teacher Notices (Received by Admin) */}
              <section
                aria-labelledby="teacher-notices-heading"
                className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <h2 id="teacher-notices-heading" className="font-bold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2">
                      <Bell className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                      <span>Teacher Notices (Received from Admin)</span>
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Official circulars, exam schedules, and teacher-only instructions from Administration
                    </p>
                  </div>
                  <span className="text-xs font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 px-3 py-1 rounded-full">
                    {teacherNotices.length} Active Notice{teacherNotices.length === 1 ? '' : 's'}
                  </span>
                </div>

                {teacherNotices.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    No notices received from Administration yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {teacherNotices.map((n, idx) => {
                      const isTeacherOnly = n.targetAudience === 'Teachers';
                      return (
                        <button
                          key={n.id || idx}
                          type="button"
                          onClick={() => setSelectedNotice(n)}
                          className={`text-left p-5 rounded-2xl border transition hover:shadow-md space-y-2 ${
                            isTeacherOnly
                              ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800'
                              : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700/70'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {isTeacherOnly && (
                                <span className="px-2 py-0.5 rounded-full font-extrabold bg-indigo-600 text-white">
                                  Teachers Only
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded-full font-bold bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border border-slate-200 dark:border-slate-700">
                                {n.category || 'Notice'}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full font-bold ${
                                  n.priority === 'High'
                                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                    : n.priority === 'Medium'
                                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                    : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                                }`}
                              >
                                {n.priority || 'Medium'}
                              </span>
                            </div>
                            <span className="text-slate-400 font-mono">{n.date}</span>
                          </div>
                          <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                            {n.title}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                            {n.content}
                          </p>
                          <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 pt-1">
                            From: {n.author || 'Administration'} &bull; Click to read full notice
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 2: MY CLASSES (Cards OR Attendance / Marks Entry Page/View)
              ══════════════════════════════════════════════════════════ */}
          {tab === 'classes' && activeView === 'attendance' && viewClassId && (
            <AttendanceView
              classId={viewClassId}
              section={viewSection}
              students={students}
              savedAttendanceSheets={savedAttendanceSheets}
              setSavedAttendanceSheets={setSavedAttendanceSheets}
              onBack={returnToClassesMain}
              onToast={showToast}
            />
          )}

          {tab === 'classes' && activeView === 'marks' && viewClassId && (
            <MarksEntryView
              classId={viewClassId}
              section={viewSection}
              defaultSubjects={activeCardForView?.subjects || teacher.subjects}
              classSubjects={getSubjectsForClass(subjects, viewClassId)}
              isClassTeacher={Boolean(activeCardForView?.isClassTeacher)}
              teacher={teacher}
              students={students}
              onBack={returnToClassesMain}
              onToast={showToast}
            />
          )}

          {tab === 'classes' && !activeView && (
            <section
              aria-labelledby="my-classes-heading"
              className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <h2 id="my-classes-heading" className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100">
                    My Assigned Classes
                  </h2>
                  <p className="text-xs text-slate-400">
                    Classes assigned to {teacher.name} (Class Teacher classes are highlighted in a distinct color)
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    <span className="w-2 h-2 rounded-full bg-indigo-600" aria-hidden="true" />
                    Class Teacher
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <span className="w-2 h-2 rounded-full bg-slate-400" aria-hidden="true" />
                    Subject Teacher
                  </span>
                </div>
              </div>

              {assignedClasses.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No classes have been assigned to you yet in the school routine or class roster.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {assignedClasses.map(card => (
                    <div
                      key={card.key}
                      className={`p-6 rounded-3xl flex flex-col justify-between space-y-5 transition shadow-sm ${
                        card.isClassTeacher
                          ? 'bg-gradient-to-br from-indigo-50 via-violet-50/70 to-emerald-50/60 dark:from-indigo-950/70 dark:via-slate-900 dark:to-emerald-950/40 border-2 border-indigo-400 dark:border-indigo-500 shadow-indigo-100 dark:shadow-none'
                          : 'bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            {card.isClassTeacher ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-white bg-indigo-600 px-3 py-1 rounded-full shadow-sm">
                                Class Teacher
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 bg-slate-200 dark:bg-slate-700 px-2.5 py-0.5 rounded-full">
                                Subject Teacher
                              </span>
                            )}

                            <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 mt-2.5">
                              {card.className || getClassDisplayName(classes, card.classId)} - Section {card.section}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {card.room} &bull; {card.weeklyPeriods} Period{card.weeklyPeriods === 1 ? '' : 's'}/Week
                            </p>
                          </div>
                        </div>

                        <div
                          className={`space-y-2 text-xs p-3.5 rounded-2xl border ${
                            card.isClassTeacher
                              ? 'bg-white/80 dark:bg-slate-900/70 border-indigo-200/80 dark:border-indigo-800/60'
                              : 'bg-white dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-700/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500 dark:text-slate-400">Total Students:</span>
                            <span className="font-extrabold text-slate-900 dark:text-slate-100">
                              {card.totalStudents} Students
                            </span>
                          </div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-slate-500 dark:text-slate-400 shrink-0">Subject Name:</span>
                            <span className="font-bold text-indigo-700 dark:text-indigo-300 text-right">
                              {card.subjects.join(', ')}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* 3 Action Buttons: Attendance, Students Info, Marks Entry + Class Teacher Merit Roll */}
                      <div className="space-y-2 pt-1">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => openClassSubView('attendance', card.classId, card.section)}
                            className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                              card.isClassTeacher
                                ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                                : 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white'
                            }`}
                          >
                            <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Attendance</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setStudentsInfoTarget({ classId: card.classId, section: card.section })
                            }
                            className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
                          >
                            <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Students Info</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openClassSubView('marks', card.classId, card.section)}
                            className="min-h-[40px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition shadow-sm"
                          >
                            <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Marks Entry</span>
                          </button>
                        </div>

                        {card.isClassTeacher && (
                          <button
                            type="button"
                            onClick={() =>
                              setMeritRollTarget({ classId: card.classId, section: card.section })
                            }
                            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
                          >
                            <Trophy className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                            <span>Final Result &amp; Next Class Roll</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 3: CLASS ROUTINE (Created by Admin)
              ══════════════════════════════════════════════════════════ */}
          {tab === 'routine' && (
            <section
              aria-labelledby="class-routine-heading"
              className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <h2 id="class-routine-heading" className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <ClipboardList className="w-5 h-5 text-indigo-600" aria-hidden="true" />
                    <span>Class Routine (Created by Admin)</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Weekly Saturday–Thursday schedule synced directly from Admin Routine Builder
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setRoutineMode('personal')}
                      className={`px-3 py-1.5 rounded-lg transition ${
                        routineMode === 'personal'
                          ? 'bg-indigo-600 text-white shadow'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      My Teaching Routine
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoutineMode('class')}
                      className={`px-3 py-1.5 rounded-lg transition ${
                        routineMode === 'class'
                          ? 'bg-indigo-600 text-white shadow'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Class-Wise Routine
                    </button>
                  </div>

                  {routineMode === 'class' && (
                    <select
                      aria-label="Select class and section routine"
                      value={selectedRoutineKey}
                      onChange={e => setRoutineClassKey(e.target.value)}
                      className="px-3 py-2 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold outline-none"
                    >
                      {Object.keys(routines)
                        .sort((a, b) => {
                          const [ca, sa = ''] = a.split('-');
                          const [cb, sb = ''] = b.split('-');
                          return Number(ca) - Number(cb) || sa.localeCompare(sb);
                        })
                        .map(k => {
                          const [cid, sec = 'A'] = k.split('-');
                          return (
                            <option key={k} value={k}>
                              {getClassDisplayName(classes, cid)} - Section {sec}
                            </option>
                          );
                        })}
                    </select>
                  )}
                </div>
              </div>

              {routineMode === 'personal' ? (
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="My personal weekly teaching routine"
                  className="responsive-table-wrap rounded-2xl border border-slate-200 dark:border-slate-800"
                >
                  <table className="responsive-stack-table w-full text-left text-xs min-w-[780px]">
                    <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th scope="col" className="p-3.5 w-28">Day</th>
                        {personalRoutineMatrix.map(row => (
                          <th scope="col" key={row.period} className="p-3.5 min-w-[130px]">
                            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 block whitespace-nowrap">
                              {row.time}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400 block mt-0.5">
                              P-{row.period}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {personalRoutineMatrix.length === 0 ? (
                        <tr>
                          <td colSpan={personalRoutineMatrix.length + 1} className="p-10 text-center text-slate-400">
                            No teaching slots assigned to {teacher.name} in the Admin routine yet.
                          </td>
                        </tr>
                      ) : (
                        ROUTINE_DAYS.map(d => (
                          <tr key={d.key} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                            <td data-label="Day" className="p-3.5 font-bold text-slate-700 dark:text-slate-200 align-middle whitespace-nowrap">
                              {d.label}
                            </td>
                            {personalRoutineMatrix.map(row => {
                              const entries = row.slots[d.key] || [];
                              return (
                                <td key={row.period} data-label={`P-${row.period} (${row.time})`} className="stack-cell p-2.5 align-top">
                                  {entries.length === 0 ? (
                                    <span className="text-[11px] text-slate-300 dark:text-slate-600">—</span>
                                  ) : (
                                    <div className="space-y-1.5">
                                      {entries.map((e, i) => (
                                        <div
                                          key={`${e.classId}-${e.section}-${i}`}
                                          className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800"
                                        >
                                          <div className="font-bold text-slate-900 dark:text-slate-100">
                                            {e.subject}
                                          </div>
                                          <div className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 mt-0.5">
                                            {getClassDisplayName(classes, e.classId)}-{e.section} &bull; {e.room}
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
              ) : (
                <div
                  tabIndex={0}
                  role="region"
                  aria-label={`Class ${selectedRoutineKey} full routine`}
                  className="responsive-table-wrap rounded-2xl border border-slate-200 dark:border-slate-800"
                >
                  <table className="responsive-stack-table w-full text-left text-xs min-w-[780px]">
                    <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th scope="col" className="p-3.5 w-28">Day</th>
                        {selectedClassRoutinePeriods.map(r => (
                          <th scope="col" key={r.period} className="p-3.5 min-w-[130px]">
                            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 block whitespace-nowrap">
                              {r.time}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400 block mt-0.5">
                              P-{r.period}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {ROUTINE_DAYS.map(d => (
                        <tr key={d.key} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                          <td data-label="Day" className="p-3.5 font-bold text-slate-700 dark:text-slate-200 align-middle whitespace-nowrap">
                            {d.label}
                          </td>
                          {selectedClassRoutinePeriods.map(r => {
                            const slot = r[d.key] as any;
                            const subject = typeof slot === 'string' ? slot : slot?.subject || '-';
                            const slotTeacher = typeof slot === 'string' ? '' : slot?.teacher || '';
                            const isMine = slotTeacher && isSameTeacher(slotTeacher, teacher.name);
                            return (
                              <td key={r.period} data-label={`P-${r.period} (${r.time})`} className="stack-cell p-2.5 align-top">
                                <div
                                  className={`p-2 rounded-xl border ${
                                    isMine
                                      ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700'
                                      : 'border-transparent'
                                  }`}
                                >
                                  <div className="font-bold text-slate-800 dark:text-slate-100">{subject}</div>
                                  {slotTeacher && (
                                    <div
                                      className={`text-[10px] font-semibold mt-0.5 ${
                                        isMine
                                          ? 'text-indigo-700 dark:text-indigo-300'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      {slotTeacher}
                                    </div>
                                  )}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 4: MY STUDENTS (Class Teacher's Students Only)
              ══════════════════════════════════════════════════════════ */}
          {tab === 'students' && (
            <MyStudentsView
              teacher={teacher}
              classes={classes}
              students={students}
              savedAttendanceSheets={savedAttendanceSheets}
            />
          )}
        </main>
      </div>

      {/* POPUP: STUDENTS INFO (from My Classes Card) */}
      <StudentsInfoModal
        open={Boolean(studentsInfoTarget)}
        onClose={() => setStudentsInfoTarget(null)}
        classId={studentsInfoTarget?.classId || ''}
        section={studentsInfoTarget?.section || 'A'}
        students={students}
        savedAttendanceSheets={savedAttendanceSheets}
      />

      {/* POPUP: CLASS TEACHER MERIT & NEXT ROLL */}
      <ClassTeacherMeritModal
        open={Boolean(meritRollTarget)}
        onClose={() => setMeritRollTarget(null)}
        classId={meritRollTarget?.classId || ''}
        section={meritRollTarget?.section || 'A'}
        students={students}
        onStudentsUpdated={setStudents}
        onToast={showToast}
      />

      {/* POPUP: ADMIN NOTICE DETAIL */}
      <TeacherDialog
        open={Boolean(selectedNotice)}
        onClose={() => setSelectedNotice(null)}
        titleId="notice-detail-title"
        title={selectedNotice?.title || 'Official Notice'}
        subtitle={
          selectedNotice
            ? `${selectedNotice.category || 'Notice'} • Issued ${selectedNotice.date} by ${selectedNotice.author || 'Administration'}`
            : ''
        }
        maxWidthClass="max-w-lg"
        allowBackdropClose={true}
      >
        {selectedNotice && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {selectedNotice.targetAudience === 'Teachers' && (
                <span className="px-2.5 py-0.5 rounded-full font-bold bg-indigo-600 text-white">
                  Teachers Only
                </span>
              )}
              <span className="px-2.5 py-0.5 rounded-full font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                Priority: {selectedNotice.priority || 'Medium'}
              </span>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
              {selectedNotice.content}
            </p>
          </div>
        )}
      </TeacherDialog>
    </div>
  );
}

export default function TeacherPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-500">
          Loading Teacher Portal...
        </div>
      }
    >
      <TeacherPortalContent />
    </Suspense>
  );
}
