export type SchoolExamKey = 'ct1' | 'halfYearly' | 'ct2' | 'annual';

export interface SchoolExamDefinition {
  key: SchoolExamKey;
  examType: '1st Class Test' | 'Half-Yearly' | '2nd Class Test' | 'Annual';
  routineName: string;
  shortLabel: string;
  fullMarks: number;
  passMarks: number;
  isClassTest: boolean;
}

export const SCHOOL_EXAMS: readonly SchoolExamDefinition[] = [
  {
    key: 'ct1',
    examType: '1st Class Test',
    routineName: '1st Class Test',
    shortLabel: '1st CT',
    fullMarks: 20,
    passMarks: 7,
    isClassTest: true,
  },
  {
    key: 'halfYearly',
    examType: 'Half-Yearly',
    routineName: 'Half-Yearly Examination',
    shortLabel: 'Half Yearly',
    fullMarks: 100,
    passMarks: 40,
    isClassTest: false,
  },
  {
    key: 'ct2',
    examType: '2nd Class Test',
    routineName: '2nd Class Test',
    shortLabel: '2nd CT',
    fullMarks: 20,
    passMarks: 7,
    isClassTest: true,
  },
  {
    key: 'annual',
    examType: 'Annual',
    routineName: 'Annual Examination',
    shortLabel: 'Annual',
    fullMarks: 100,
    passMarks: 40,
    isClassTest: false,
  },
] as const;

export const DEFAULT_EXAM_MAX_MARKS: Record<SchoolExamKey, number> = {
  ct1: 20,
  halfYearly: 100,
  ct2: 20,
  annual: 100,
};

export interface SubjectGradeEvaluation {
  grade: string;
  point: number;
  pointStr: string;
  passed: boolean;
  passMark: number;
  percentage: number;
  badgeClass: string;
  defaultRemark: string;
}

/**
 * Normalizes any exam label (e.g. "Half-Yearly Examination", "1st CT", "2nd class test")
 * into one of the four canonical keys, or null if unknown.
 */
export function normalizeExamKey(raw?: string | null): SchoolExamKey | null {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return null;

  if (s === 'ct2' || s.includes('2nd') || s.includes('second')) {
    if (s.includes('ct') || s.includes('class') || s.includes('test')) return 'ct2';
  }
  if (s === 'ct1' || s.includes('1st') || s.includes('first class') || s.includes('first ct')) {
    if (s.includes('ct') || s.includes('class') || s.includes('test')) return 'ct1';
  }
  if (s.includes('half')) return 'halfYearly';
  if (s.includes('annual') || s.includes('final')) return 'annual';
  if (s === 'ct' || s.includes('class test')) return 'ct1';
  return null;
}

/** Returns default full marks and pass marks for a given exam type or name. */
export function getExamDefaults(examNameOrType?: string | null): {
  fullMarks: number;
  passMarks: number;
  isClassTest: boolean;
  canonicalExamType: string;
  routineName: string;
} {
  const key = normalizeExamKey(examNameOrType);
  const found = key ? SCHOOL_EXAMS.find(e => e.key === key) : undefined;
  if (found) {
    return {
      fullMarks: found.fullMarks,
      passMarks: found.passMarks,
      isClassTest: found.isClassTest,
      canonicalExamType: found.examType,
      routineName: found.routineName,
    };
  }
  return {
    fullMarks: 100,
    passMarks: 40,
    isClassTest: false,
    canonicalExamType: 'Annual',
    routineName: 'Annual Examination',
  };
}

/** Matches two exam labels cleanly without 1st CT and 2nd CT colliding. */
export function matchesExamName(candidate?: string | null, targetFilter?: string | null): boolean {
  if (!targetFilter || String(targetFilter).toLowerCase() === 'all' || targetFilter === '__ALL__') {
    return true;
  }
  const candKey = normalizeExamKey(candidate);
  const targetKey = normalizeExamKey(targetFilter);
  if (candKey && targetKey) {
    return candKey === targetKey;
  }
  const a = String(candidate || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const b = String(targetFilter || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!a || !b) return false;
  return a === b || a.includes(b) || b.includes(a);
}

/**
 * Computes pass/fail, letter grade, and grade point under Bornomala Ideal School rules:
 * - Class Tests (1st CT / 2nd CT): Pass mark = 7 out of 20 (35%)
 * - Half-Yearly, Annual & Final /100 check: Pass mark = 40 out of 100 (40%)
 * - Below pass mark -> F (0.00)
 * - 40-49: C (2.00), 50-59: B (3.00), 60-69: A- (3.50), 70-79: A (4.00), 80+: A+ (5.00)
 * - Class Test passed between 35%-39.99% (e.g. 7/20): D (1.00)
 */
export function evaluateSubjectGrade({
  marks,
  total,
  examType,
  passMark,
}: {
  marks: number;
  total: number;
  examType?: string | null;
  passMark?: number;
}): SubjectGradeEvaluation {
  const safeTotal = Number.isFinite(total) && total > 0 ? total : 100;
  const safeMarks = Number.isFinite(marks) ? Math.max(0, marks) : 0;
  const pct = safeTotal > 0 ? parseFloat(((safeMarks / safeTotal) * 100).toFixed(2)) : 0;

  const key = normalizeExamKey(examType);
  const isCT = key === 'ct1' || key === 'ct2';
  const resolvedPassMark =
    typeof passMark === 'number' && Number.isFinite(passMark) && passMark > 0
      ? passMark
      : isCT
      ? parseFloat(((7 / 20) * safeTotal).toFixed(2))
      : parseFloat(((40 / 100) * safeTotal).toFixed(2));
  const resolvedPassPct = safeTotal > 0 ? (resolvedPassMark / safeTotal) * 100 : isCT ? 35 : 40;

  const passed = safeMarks + 1e-6 >= resolvedPassMark && pct + 1e-6 >= resolvedPassPct;

  if (!passed) {
    return {
      grade: 'F',
      point: 0.0,
      pointStr: '0.00',
      passed: false,
      passMark: resolvedPassMark,
      percentage: pct,
      badgeClass:
        'text-rose-700 bg-rose-50 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
      defaultRemark: 'Needs Improvement',
    };
  }

  if (pct >= 80) {
    return {
      grade: 'A+',
      point: 5.0,
      pointStr: '5.00',
      passed: true,
      passMark: resolvedPassMark,
      percentage: pct,
      badgeClass:
        'text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
      defaultRemark: 'Outstanding',
    };
  }
  if (pct >= 70) {
    return {
      grade: 'A',
      point: 4.0,
      pointStr: '4.00',
      passed: true,
      passMark: resolvedPassMark,
      percentage: pct,
      badgeClass:
        'text-blue-700 bg-blue-50 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
      defaultRemark: 'Very Good',
    };
  }
  if (pct >= 60) {
    return {
      grade: 'A-',
      point: 3.5,
      pointStr: '3.50',
      passed: true,
      passMark: resolvedPassMark,
      percentage: pct,
      badgeClass:
        'text-teal-700 bg-teal-50 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800',
      defaultRemark: 'Satisfactory',
    };
  }
  if (pct >= 50) {
    return {
      grade: 'B',
      point: 3.0,
      pointStr: '3.00',
      passed: true,
      passMark: resolvedPassMark,
      percentage: pct,
      badgeClass:
        'text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
      defaultRemark: 'Good Effort',
    };
  }
  if (pct >= 40) {
    return {
      grade: 'C',
      point: 2.0,
      pointStr: '2.00',
      passed: true,
      passMark: resolvedPassMark,
      percentage: pct,
      badgeClass:
        'text-orange-700 bg-orange-50 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800',
      defaultRemark: 'Passed',
    };
  }

  return {
    grade: 'D',
    point: 1.0,
    pointStr: '1.00',
    passed: true,
    passMark: resolvedPassMark,
    percentage: pct,
    badgeClass:
      'text-purple-700 bg-purple-50 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800',
    defaultRemark: 'Passed',
  };
}
