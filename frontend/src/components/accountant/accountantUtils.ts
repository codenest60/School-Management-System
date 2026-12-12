export const MONTHS_OF_YEAR = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export type MonthName = (typeof MONTHS_OF_YEAR)[number];

export interface AccountOfficerProfile {
  name: string;
  initials: string;
  email: string;
  roleLabel: string;
}

export function resolveAccountOfficer(
  session: { name?: string; email?: string; role?: string } | null
): AccountOfficerProfile {
  const rawName = String(session?.name || '').trim();
  const isGenericRoleName = !rawName || rawName === 'Accountant' || rawName === 'Accounts';
  const name = isGenericRoleName ? 'Mr. Akram Khan' : rawName;
  const initials =
    name
      .replace(/^(mr\.|mrs\.|ms\.|md\.|dr\.)\s+/i, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(p => p[0]?.toUpperCase() || '')
      .join('') || 'AK';

  return {
    name,
    initials,
    email: String(session?.email || 'accounts@bornomala.edu.bd'),
    roleLabel: 'Account Officer',
  };
}

export function getDhakaCurrentDateParts(): {
  year: number;
  monthIndex: number;
  monthName: MonthName;
  isoDate: string;
} {
  const isoDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const [yStr, mStr] = isoDate.split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const monthIndex = Math.min(11, Math.max(0, (Number(mStr) || 1) - 1));

  return {
    year,
    monthIndex,
    monthName: MONTHS_OF_YEAR[monthIndex],
    isoDate,
  };
}

export function parseDateYearMonth(
  isoOrText?: string | null,
  fallbackText?: string | null
): { year: number; monthIndex: number } | null {
  const candidates = [isoOrText, fallbackText].filter(Boolean) as string[];
  for (const raw of candidates) {
    const trimmed = String(raw).trim();
    const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})/);
    if (isoMatch) {
      const y = Number(isoMatch[1]);
      const m = Number(isoMatch[2]) - 1;
      if (y > 2000 && m >= 0 && m <= 11) return { year: y, monthIndex: m };
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return { year: parsed.getFullYear(), monthIndex: parsed.getMonth() };
    }
  }
  return null;
}

export function computeMonthlyCollectionHistory(
  payments: any[],
  targetYear: number,
  runningMonthIndex: number
): {
  monthIndex: number;
  monthName: MonthName;
  totalAmount: number;
  count: number;
  transactions: any[];
}[] {
  const rows = [];
  for (let m = 0; m <= runningMonthIndex; m += 1) {
    const monthTransactions = payments.filter(p => {
      const ym = parseDateYearMonth(p.paymentDateIso, p.date || p.createdAt);
      if (!ym) return false;
      return ym.year === targetYear && ym.monthIndex === m;
    });
    const totalAmount = monthTransactions.reduce(
      (sum, p) => sum + (Number(p.amount) || 0),
      0
    );
    rows.push({
      monthIndex: m,
      monthName: MONTHS_OF_YEAR[m],
      totalAmount,
      count: monthTransactions.length,
      transactions: monthTransactions,
    });
  }
  return rows;
}

export function computeFeeRowTotal(row: any): number {
  if (!row) return 0;
  const baseTuition = Math.max(0, Number(row.tuition) || 0);
  if (Array.isArray(row.customFees)) {
    const monthlyCustomSum = row.customFees.reduce((sum: number, cf: any) => {
      const freq = cf?.frequency || 'monthly';
      if (freq !== 'monthly') return sum;
      return sum + Math.max(0, Number(cf?.amount) || 0);
    }, 0);
    return baseTuition + monthlyCustomSum;
  }
  const legacyExtras =
    (Number(row.transport) || 0) +
    (Number(row.computer) || 0) +
    (Number(row.lab) || 0) +
    (Number(row.other) || 0);
  return Math.max(Number(row.total) || 0, baseTuition + legacyExtras) || 2000;
}

export interface PeriodicFeeItem {
  key: string;
  baseId: string;
  baseName: string;
  label: string;
  amount: number;
  frequency: 'one_time' | 'twice_yearly' | 'custom';
  timesPerYear: number;
  installmentIndex: number;
  frequencyLabel: string;
}

export function findStudentFeeRow(studentClass: string | number, feeStructures: any[]): any | null {
  const clsStr = String(studentClass || '').trim();
  const num = parseInt(clsStr, 10);

  const exact = feeStructures.find(
    f =>
      String(f.classId || '') === clsStr ||
      String(f.key || '') === `class-${clsStr}` ||
      String(f.classGroup || '').toLowerCase() === `class ${clsStr}`.toLowerCase()
  );
  if (exact) return exact;

  if (!Number.isNaN(num)) {
    const groupRow = feeStructures.find(f => {
      const grp = String(f.classGroup || '').toLowerCase();
      if (num <= 5 && grp.includes('primary')) return true;
      if (num >= 6 && num <= 8 && grp.includes('junior')) return true;
      if (num >= 9 && grp.includes('secondary')) return true;
      return false;
    });
    if (groupRow) return groupRow;
  }
  return null;
}

export function getClassPeriodicFees(
  studentClass: string | number,
  feeStructures: any[]
): PeriodicFeeItem[] {
  const row = findStudentFeeRow(studentClass, feeStructures);
  if (!row || !Array.isArray(row.customFees)) return [];

  const result: PeriodicFeeItem[] = [];
  for (const cf of row.customFees) {
    const freq = cf?.frequency || 'monthly';
    if (freq === 'monthly') continue;
    const baseName = String(cf?.name || '').trim();
    if (!baseName) continue;
    const times =
      freq === 'one_time'
        ? 1
        : freq === 'twice_yearly'
        ? 2
        : Math.max(1, Math.min(12, Number(cf?.timesPerYear) || 1));
    const baseId = String(cf?.id || baseName);
    const amount = Math.max(0, Number(cf?.amount) || 0);
    const frequencyLabel =
      times === 1 ? '1x / Year' : times === 2 ? '2x / Year' : `${times}x / Year`;

    for (let i = 1; i <= times; i += 1) {
      const key = times === 1 ? `cf:${baseId}` : `cf:${baseId}#${i}`;
      const label = times === 1 ? baseName : `${baseName} (${i}/${times})`;
      result.push({
        key,
        baseId,
        baseName,
        label,
        amount,
        frequency: freq as 'one_time' | 'twice_yearly' | 'custom',
        timesPerYear: times,
        installmentIndex: i,
        frequencyLabel,
      });
    }
  }
  return result;
}

export function getExpandedClassExamFees(studentClass: string | number, examFees: any[]): any[] {
  const baseList = getClassExamFees(studentClass, examFees, false);
  const expanded: any[] = [];
  for (const ex of baseList) {
    const baseName = String(ex.examName || ex.examType || 'Exam Fee');
    const times = Math.max(1, Math.min(12, Number(ex.timesPerYear) || 1));
    if (times <= 1) {
      expanded.push({ ...ex, displayName: baseName, frequencyLabel: '1x / Year' });
    } else {
      for (let i = 1; i <= times; i += 1) {
        const instName = `${baseName} (${i}/${times})`;
        expanded.push({
          ...ex,
          id: `${ex.id || baseName}-${i}`,
          examName: instName,
          displayName: instName,
          frequencyLabel: `${times}x / Year`,
        });
      }
    }
  }
  return expanded;
}

export function getStudentMonthlyFee(studentClass: string | number, feeStructures: any[]): number {
  const clsStr = String(studentClass || '').trim();
  const num = parseInt(clsStr, 10);

  // 1. Exact class match (Class 1-10 redesigned chart)
  const exact = feeStructures.find(
    f =>
      String(f.classId || '') === clsStr ||
      String(f.key || '') === `class-${clsStr}` ||
      String(f.classGroup || '').toLowerCase() === `class ${clsStr}`.toLowerCase()
  );
  if (exact) {
    return computeFeeRowTotal(exact);
  }

  // 2. Fallback to group match if legacy structure
  if (!Number.isNaN(num)) {
    const groupRow = feeStructures.find(f => {
      const grp = String(f.classGroup || '').toLowerCase();
      if (num <= 5 && grp.includes('primary')) return true;
      if (num >= 6 && num <= 8 && grp.includes('junior')) return true;
      if (num >= 9 && grp.includes('secondary')) return true;
      return false;
    });
    if (groupRow) return computeFeeRowTotal(groupRow);
  }

  return 2000;
}

export function normalizeExamKey(raw?: string | null): string {
  const text = String(raw || '').toLowerCase().replace(/[^a-z]/g, '');
  if (text.includes('half') || text.includes('mid')) return 'halfyearly';
  if (text.includes('annual') || text.includes('final')) return 'annual';
  return text;
}

export function getClassExamFees(
  studentClass: string | number,
  examFees: any[],
  includeInactive: boolean = false
): any[] {
  const clsStr = String(studentClass || '').trim();
  const pool = examFees.filter(ex => includeInactive || ex.isActive !== false);
  const classMatches = pool.filter(ex => String(ex.classId || '') === clsStr);
  if (classMatches.length > 0) {
    return [...classMatches].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  }
  const shared = pool.filter(ex => !ex.classId || ex.classId === 'all');
  return [...shared].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
}

export function getStudentPaidState(
  studentId: string,
  payments: any[],
  academicYear: string = '2026'
): { paidMonths: Set<string>; paidExams: Set<string>; paidExamKeys: Set<string>; paidCustomFees: Set<string> } {
  const paidMonths = new Set<string>();
  const paidExams = new Set<string>();
  const paidExamKeys = new Set<string>();
  const paidCustomFees = new Set<string>();

  for (const p of payments) {
    if (String(p.studentId) !== String(studentId)) continue;
    if (p.academicYear && String(p.academicYear) !== String(academicYear)) continue;
    if (p.status === 'Voided') continue;
    if (Array.isArray(p.paidMonths)) {
      for (const m of p.paidMonths) paidMonths.add(String(m));
    }
    if (Array.isArray(p.paidExams)) {
      for (const ex of p.paidExams) {
        const s = String(ex);
        paidExams.add(s);
        paidExamKeys.add(normalizeExamKey(s));
      }
    }
    if (Array.isArray(p.paidCustomFees)) {
      for (const cf of p.paidCustomFees) paidCustomFees.add(String(cf));
    }
  }

  return { paidMonths, paidExams, paidExamKeys, paidCustomFees };
}

export function isPeriodicFeePaidForStudent(
  item: PeriodicFeeItem,
  paidState: { paidCustomFees?: Set<string> }
): boolean {
  if (!paidState?.paidCustomFees) return false;
  return (
    paidState.paidCustomFees.has(item.key) ||
    paidState.paidCustomFees.has(item.label) ||
    paidState.paidCustomFees.has(`cf:${item.baseName}`)
  );
}

export function isExamFeePaidForStudent(
  examObj: any,
  paidState: { paidExams: Set<string>; paidExamKeys: Set<string> }
): boolean {
  const name = String(examObj?.examName || examObj?.examType || '');
  const type = String(examObj?.examType || '');
  const times = Math.max(1, Number(examObj?.timesPerYear) || 1);
  if (paidState.paidExams.has(name)) return true;
  if (times <= 1) {
    if (type && paidState.paidExams.has(type)) return true;
    const k1 = normalizeExamKey(name);
    const k2 = normalizeExamKey(type);
    return Boolean((k1 && paidState.paidExamKeys.has(k1)) || (k2 && paidState.paidExamKeys.has(k2)));
  }
  return false;
}

export interface StudentFeeStatusSummary {
  label: string;
  isPaid: boolean;
  filterBucket: 'paid' | 'due';
  dueMonthsCount: number;
  unpaidMonths: string[];
  unpaidExams: any[];
  unpaidPeriodicFees: PeriodicFeeItem[];
  badgeColor: string;
}

export function computeStudentFeeStatus(
  student: any,
  payments: any[],
  examFees: any[],
  academicYear?: string,
  feeStructures?: any[]
): StudentFeeStatusSummary {
  const { year, monthIndex } = getDhakaCurrentDateParts();
  const targetYear = academicYear || String(year);
  const paidState = getStudentPaidState(student?.id, payments, targetYear);

  const monthsUpToRunning = MONTHS_OF_YEAR.slice(0, monthIndex + 1);
  const unpaidMonths = monthsUpToRunning.filter(m => !paidState.paidMonths.has(m));
  const dueMonthsCount = unpaidMonths.length;

  const activeClassExams = getExpandedClassExamFees(student?.class, examFees);
  const unpaidExams = activeClassExams.filter(ex => !isExamFeePaidForStudent(ex, paidState));

  const classPeriodicFees = Array.isArray(feeStructures)
    ? getClassPeriodicFees(student?.class, feeStructures)
    : [];
  const unpaidPeriodicFees = classPeriodicFees.filter(
    pf => !isPeriodicFeePaidForStudent(pf, paidState)
  );

  if (dueMonthsCount === 0 && unpaidExams.length === 0 && unpaidPeriodicFees.length === 0) {
    return {
      label: 'Paid',
      isPaid: true,
      filterBucket: 'paid',
      dueMonthsCount: 0,
      unpaidMonths: [],
      unpaidExams: [],
      unpaidPeriodicFees: [],
      badgeColor: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    };
  }

  const monthText =
    dueMonthsCount > 0
      ? `${dueMonthsCount} ${dueMonthsCount === 1 ? 'Month' : 'Months'} Due`
      : '';
  const examText = unpaidExams.length > 0 ? 'Exam Fee Due' : '';
  const periodicText = unpaidPeriodicFees.length > 0 ? `${unpaidPeriodicFees.length} Periodic Due` : '';
  const label = [monthText, examText, periodicText].filter(Boolean).join(' + ');

  return {
    label: label || 'Due',
    isPaid: false,
    filterBucket: 'due',
    dueMonthsCount,
    unpaidMonths,
    unpaidExams,
    unpaidPeriodicFees,
    badgeColor:
      dueMonthsCount >= 2
        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  };
}

export function generate8DigitSecurityCode(): string {
  return String(Math.floor(10000000 + Math.random() * 90000000));
}

export function sortStudentsByClassAndRoll(list: any[]): any[] {
  return [...list].sort((a, b) => {
    const ca = parseInt(String(a.class || '99'), 10);
    const cb = parseInt(String(b.class || '99'), 10);
    if (!Number.isNaN(ca) && !Number.isNaN(cb) && ca !== cb) return ca - cb;
    const sa = String(a.section || 'A');
    const sb = String(b.section || 'A');
    if (sa !== sb) return sa.localeCompare(sb);
    const ra = parseInt(String(a.roll || '999'), 10);
    const rb = parseInt(String(b.roll || '999'), 10);
    if (!Number.isNaN(ra) && !Number.isNaN(rb) && ra !== rb) return ra - rb;
    return String(a.name || '').localeCompare(String(b.name || ''));
  });
}
