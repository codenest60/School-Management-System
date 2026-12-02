import { RoutinePeriod } from '@/lib/api';

export type RoutineDayKey = keyof Omit<RoutinePeriod, 'period' | 'time'>;

export interface TeacherProfile {
  id: string;
  name: string;
  designation: string;
  classTeacher?: string;
  email: string;
  phone?: string;
  avatar: string;
  department: string;
  subjects: string[];
}

export interface AssignedClassCard {
  key: string;
  classId: string;
  className: string;
  section: string;
  room: string;
  isClassTeacher: boolean;
  subjects: string[];
  totalStudents: number;
  weeklyPeriods: number;
}

export interface TodayTeacherPeriod {
  period: number;
  time: string;
  subject: string;
  classId: string;
  className: string;
  section: string;
  room: string;
}

export interface ExamMaxMarks {
  halfYearly: number;
  annual: number;
  ct: number;
}

export interface StudentExcelMarkRow {
  halfYearly: string;
  annual: string;
  ct: string;
  remarks: string;
  remarksEdited?: boolean;
  savedAt?: string;
}

export const ROUTINE_DAYS: { key: RoutineDayKey; short: string; label: string }[] = [
  { key: 'sat', short: 'Sat', label: 'Saturday' },
  { key: 'sun', short: 'Sun', label: 'Sunday' },
  { key: 'mon', short: 'Mon', label: 'Monday' },
  { key: 'tue', short: 'Tue', label: 'Tuesday' },
  { key: 'wed', short: 'Wed', label: 'Wednesday' },
  { key: 'thu', short: 'Thu', label: 'Thursday' },
];

export function normalizeTeacherName(raw?: string | null): string {
  return String(raw || '')
    .trim()
    .replace(/^(mr\.|mrs\.|ms\.|md\.|dr\.|prof\.)\s+/i, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function isSameTeacher(a?: string | null, b?: string | null): boolean {
  const na = normalizeTeacherName(a);
  const nb = normalizeTeacherName(b);
  if (!na || !nb) return false;
  return na === nb;
}

export function resolveTeacherProfile(
  session: { email?: string; name?: string; teacherId?: string; userId?: string } | null,
  teachersList: any[]
): TeacherProfile {
  const sessionEmail = String(session?.email || '').trim().toLowerCase();
  const sessionName = String(session?.name || '').trim();
  const sessionTeacherId = String(session?.teacherId || '').trim();

  const matched =
    (sessionTeacherId && teachersList.find(t => String(t.id || '').trim() === sessionTeacherId)) ||
    (sessionEmail && teachersList.find(t => String(t.email || '').trim().toLowerCase() === sessionEmail)) ||
    teachersList.find(t => isSameTeacher(t.name, sessionName)) ||
    teachersList[0];

  if (matched) {
    const cleanName = String(matched.name || sessionName || 'Faculty Member');
    const initials = cleanName
      .replace(/^(mr\.|mrs\.|ms\.|md\.|dr\.|prof\.)\s+/i, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(p => p[0]?.toUpperCase() || '')
      .join('') || 'TR';

    return {
      id: matched.id || 'T-01',
      name: cleanName,
      designation: matched.designation || 'Faculty Member',
      classTeacher: matched.classTeacher || '',
      email: matched.email || sessionEmail,
      phone: matched.phone || '',
      avatar: initials,
      department: matched.department || matched.designation || 'Academic Faculty',
      subjects: Array.isArray(matched.subjects) ? matched.subjects : [],
    };
  }

  return {
    id: 'T-01',
    name: sessionName || 'Farhan Hossain',
    designation: 'Senior Teacher',
    classTeacher: '',
    email: sessionEmail || 'farhan.hossain@bornomala.edu.bd',
    avatar: (sessionName || 'FH').slice(0, 2).toUpperCase(),
    department: 'Academic Faculty',
    subjects: ['Mathematics'],
  };
}

export function getClassTeacherSectionsForTeacher(
  teacher: TeacherProfile,
  classesList: any[]
): { classId: string; className: string; section: string; room: string }[] {
  const result: { classId: string; className: string; section: string; room: string }[] = [];
  const seen = new Set<string>();

  for (const cls of classesList) {
    const classId = String(cls.classId);
    const sections: string[] = Array.isArray(cls.sections) && cls.sections.length > 0 ? cls.sections : ['A'];
    const sectionTeachers = cls.sectionTeachers || {};

    for (const sec of sections) {
      const secUpper = String(sec).toUpperCase();
      const explicitSecTeacher = sectionTeachers[sec] ?? sectionTeachers[secUpper];
      const isMatch = explicitSecTeacher
        ? isSameTeacher(explicitSecTeacher, teacher.name)
        : isSameTeacher(cls.classTeacher, teacher.name);

      if (isMatch) {
        const key = `${classId}-${secUpper}`;
        if (!seen.has(key)) {
          seen.add(key);
          result.push({
            classId,
            className: cls.name || `Class ${classId}`,
            section: secUpper,
            room: cls.room || `Room ${classId}01`,
          });
        }
      }
    }
  }

  return result.sort((a, b) => Number(a.classId) - Number(b.classId) || a.section.localeCompare(b.section));
}

export function buildTeacherAssignedClasses(
  teacher: TeacherProfile,
  classesList: any[],
  routines: Record<string, RoutinePeriod[]>,
  students: any[]
): AssignedClassCard[] {
  const classTeacherKeys = new Set(
    getClassTeacherSectionsForTeacher(teacher, classesList).map(item => `${item.classId}-${item.section}`)
  );

  const cardMap = new Map<string, AssignedClassCard>();

  // 1. Seed cards for Class Teacher assignments
  for (const ct of getClassTeacherSectionsForTeacher(teacher, classesList)) {
    const key = `${ct.classId}-${ct.section}`;
    const enrolledCount = students.filter(
      s => String(s.class) === ct.classId && String(s.section || 'A').toUpperCase() === ct.section
    ).length;

    cardMap.set(key, {
      key,
      classId: ct.classId,
      className: ct.className,
      section: ct.section,
      room: ct.room,
      isClassTeacher: true,
      subjects: [],
      totalStudents: enrolledCount,
      weeklyPeriods: 0,
    });
  }

  // 2. Scan Admin-created routines for subject assignments
  for (const [routineKey, periods] of Object.entries(routines || {})) {
    if (!Array.isArray(periods)) continue;
    const [rawClassId, rawSection = 'A'] = routineKey.split('-');
    const classId = String(rawClassId);
    const section = String(rawSection).toUpperCase();
    const clsObj = classesList.find(c => String(c.classId) === classId);

    for (const p of periods) {
      for (const d of ROUTINE_DAYS) {
        const slot = p[d.key] as any;
        const slotTeacher = typeof slot === 'string' ? '' : slot?.teacher || '';
        const slotSubject = typeof slot === 'string' ? slot : slot?.subject || '';

        if (slotTeacher && isSameTeacher(slotTeacher, teacher.name) && slotSubject && slotSubject !== 'Free / Study') {
          const existing = cardMap.get(routineKey);
          if (existing) {
            if (!existing.subjects.includes(slotSubject)) {
              existing.subjects.push(slotSubject);
            }
            existing.weeklyPeriods += 1;
          } else {
            const enrolledCount = students.filter(
              s => String(s.class) === classId && String(s.section || 'A').toUpperCase() === section
            ).length;
            cardMap.set(routineKey, {
              key: routineKey,
              classId,
              className: clsObj?.name || `Class ${classId}`,
              section,
              room: clsObj?.room || `Room ${classId}01`,
              isClassTeacher: classTeacherKeys.has(routineKey),
              subjects: [slotSubject],
              totalStudents: enrolledCount,
              weeklyPeriods: 1,
            });
          }
        }
      }
    }
  }

  // Ensure Class Teacher cards always list at least teacher's primary subjects if routine has none yet
  Array.from(cardMap.values()).forEach(card => {
    if (card.subjects.length === 0) {
      card.subjects = teacher.subjects.length > 0 ? [...teacher.subjects] : ['Class Teacher'];
    }
  });

  return Array.from(cardMap.values()).sort((a, b) => {
    if (a.isClassTeacher !== b.isClassTeacher) return a.isClassTeacher ? -1 : 1;
    const clsDiff = Number(a.classId) - Number(b.classId);
    if (clsDiff !== 0) return clsDiff;
    return a.section.localeCompare(b.section);
  });
}

export function getDhakaTodayInfo(): { dayKey: RoutineDayKey | 'fri'; dayLabel: string; dateStr: string } {
  const now = new Date();
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    weekday: 'short',
  })
    .format(now)
    .toLowerCase();

  const fullDay = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    weekday: 'long',
  }).format(now);

  const dateStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(now);

  const map: Record<string, RoutineDayKey | 'fri'> = {
    sat: 'sat',
    sun: 'sun',
    mon: 'mon',
    tue: 'tue',
    wed: 'wed',
    thu: 'thu',
    fri: 'fri',
  };

  return {
    dayKey: map[weekday.slice(0, 3)] || 'sat',
    dayLabel: fullDay,
    dateStr,
  };
}

export function getTodaysTeacherPeriods(
  teacher: TeacherProfile,
  classesList: any[],
  routines: Record<string, RoutinePeriod[]>,
  dayKey: RoutineDayKey | 'fri'
): TodayTeacherPeriod[] {
  if (dayKey === 'fri') return [];
  const results: TodayTeacherPeriod[] = [];

  for (const [routineKey, periods] of Object.entries(routines || {})) {
    if (!Array.isArray(periods)) continue;
    const [rawClassId, rawSection = 'A'] = routineKey.split('-');
    const classId = String(rawClassId);
    const section = String(rawSection).toUpperCase();
    const clsObj = classesList.find(c => String(c.classId) === classId);

    for (const p of periods) {
      const slot = p[dayKey] as any;
      const slotTeacher = typeof slot === 'string' ? '' : slot?.teacher || '';
      const slotSubject = typeof slot === 'string' ? slot : slot?.subject || '';

      if (slotTeacher && isSameTeacher(slotTeacher, teacher.name) && slotSubject && slotSubject !== 'Free / Study') {
        results.push({
          period: p.period,
          time: p.time,
          subject: slotSubject,
          classId,
          className: clsObj?.name || `Class ${classId}`,
          section,
          room: clsObj?.room || `Room ${classId}01`,
        });
      }
    }
  }

  return results.sort((a, b) => a.period - b.period || Number(a.classId) - Number(b.classId));
}

export function getGradeEvaluation(pct: number): {
  grade: string;
  point: string;
  badgeClass: string;
  defaultRemark: string;
} {
  if (pct >= 80) {
    return {
      grade: 'A+',
      point: '5.00',
      badgeClass: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
      defaultRemark: 'Outstanding',
    };
  }
  if (pct >= 70) {
    return {
      grade: 'A',
      point: '4.00',
      badgeClass: 'text-blue-700 bg-blue-50 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
      defaultRemark: 'Very Good',
    };
  }
  if (pct >= 60) {
    return {
      grade: 'A-',
      point: '3.50',
      badgeClass: 'text-teal-700 bg-teal-50 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800',
      defaultRemark: 'Satisfactory',
    };
  }
  if (pct >= 50) {
    return {
      grade: 'B',
      point: '3.00',
      badgeClass: 'text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
      defaultRemark: 'Good Effort',
    };
  }
  if (pct >= 40) {
    return {
      grade: 'C',
      point: '2.00',
      badgeClass: 'text-orange-700 bg-orange-50 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800',
      defaultRemark: 'Passed',
    };
  }
  if (pct >= 33) {
    return {
      grade: 'D',
      point: '1.00',
      badgeClass: 'text-purple-700 bg-purple-50 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800',
      defaultRemark: 'Needs Practice',
    };
  }
  return {
    grade: 'F',
    point: '0.00',
    badgeClass: 'text-rose-700 bg-rose-50 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
    defaultRemark: 'Needs Improvement',
  };
}

export function calculateNormalizedOutOf100(
  row: Pick<StudentExcelMarkRow, 'halfYearly' | 'annual' | 'ct'>,
  maxMarks: ExamMaxMarks
): { totalOutOf100: number | null; hasAny: boolean } {
  let obtainedSum = 0;
  let maxSum = 0;
  let hasAny = false;

  const entries: [string, number][] = [
    [row.halfYearly, maxMarks.halfYearly],
    [row.annual, maxMarks.annual],
    [row.ct, maxMarks.ct],
  ];

  for (const [rawVal, maxVal] of entries) {
    const trimmed = String(rawVal ?? '').trim();
    if (trimmed === '') continue;
    const parsed = Number(trimmed);
    const validMax = Number(maxVal) > 0 ? Number(maxVal) : 100;
    if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
      hasAny = true;
      obtainedSum += Math.min(Math.max(0, parsed), validMax);
      maxSum += validMax;
    }
  }

  if (!hasAny || maxSum <= 0) {
    return { totalOutOf100: null, hasAny: false };
  }

  const normalized = Math.round(((obtainedSum / maxSum) * 100) * 100) / 100;
  return { totalOutOf100: normalized, hasAny: true };
}

export function sortStudentsByRoll(list: any[]): any[] {
  return [...list].sort((a, b) => {
    const ra = parseInt(String(a.roll || '999'), 10);
    const rb = parseInt(String(b.roll || '999'), 10);
    if (!Number.isNaN(ra) && !Number.isNaN(rb) && ra !== rb) return ra - rb;
    return String(a.name || '').localeCompare(String(b.name || ''));
  });
}

export function computeStudentAttendanceStats(
  student: any,
  savedAttendanceSheets: Record<string, Record<string, 'P' | 'A' | 'L' | 'E'>>
): { percentage: number; recordedPresent: number; recordedTotal: number } {
  let recordedTotal = 0;
  let recordedPresent = 0;

  for (const [sheetKey, sheet] of Object.entries(savedAttendanceSheets || {})) {
    const parts = sheetKey.split('__');
    if (parts.length >= 3) {
      const [, cls, sec] = parts;
      if (String(cls) !== String(student.class) || String(sec).toUpperCase() !== String(student.section || 'A').toUpperCase()) {
        continue;
      }
    }
    const status = sheet?.[student.id];
    if (status) {
      recordedTotal += 1;
      if (status === 'P' || status === 'L' || status === 'E') {
        recordedPresent += 1;
      }
    }
  }

  // Combine with student's monthly ledger when available, otherwise use recorded sheets or baseline attendance
  if (Array.isArray(student.attendanceMonthly) && student.attendanceMonthly.length > 0) {
    const baseTotal = student.attendanceMonthly.reduce((acc: number, m: any) => acc + (Number(m.total) || 0), 0);
    const basePresent = student.attendanceMonthly.reduce((acc: number, m: any) => acc + (Number(m.present) || 0) + (Number(m.late) || 0), 0);
    const total = baseTotal + recordedTotal;
    const present = basePresent + recordedPresent;
    const pct = total > 0 ? Math.round(((present / total) * 100) * 10) / 10 : Number(student.attendance) || 95;
    return { percentage: pct, recordedPresent, recordedTotal };
  }

  if (recordedTotal > 0) {
    const pct = Math.round(((recordedPresent / recordedTotal) * 100) * 10) / 10;
    return { percentage: pct, recordedPresent, recordedTotal };
  }

  return {
    percentage: Number(student.attendance) || 95,
    recordedPresent: 0,
    recordedTotal: 0,
  };
}
