import { matchesExamName } from './examGrading';

export interface MeritRankedStudent {
  student: any;
  studentId: string;
  totalObtained: number;
  totalMarks: number;
  percentage: number;
  rank: number;
  suggestedRoll: string;
  teacherAssignedNextRoll: string | null;
}

export function matchesMeritExamFilter(rawExam?: string | null, filterExam: string = 'Annual'): boolean {
  return matchesExamName(rawExam, filterExam);
}

export function readStoredTeacherMarks(): {
  excelStore: Record<string, any>;
  legacyStore: Record<string, any>;
} {
  if (typeof window === 'undefined') return { excelStore: {}, legacyStore: {} };
  let excelStore: Record<string, any> = {};
  let legacyStore: Record<string, any> = {};
  try {
    excelStore = JSON.parse(localStorage.getItem('bornomala_teacher_excel_marks') || '{}');
  } catch {
    excelStore = {};
  }
  try {
    legacyStore = JSON.parse(localStorage.getItem('bornomala_teacher_marks') || '{}');
  } catch {
    legacyStore = {};
  }
  return { excelStore, legacyStore };
}

export function computeStudentMeritScore(
  student: any,
  examFilter: string = 'Annual',
  legacyStore: Record<string, any> = {}
): { totalObtained: number; totalMarks: number; percentage: number; subjectCount: number } {
  const subjectMap = new Map<string, { marks: number; total: number }>();

  const stMarks: any[] = Array.isArray(student?.marks) ? student.marks : [];
  for (const m of stMarks) {
    if (!matchesMeritExamFilter(m.examType || 'Half-Yearly', examFilter)) continue;
    const subKey = `${m.subject}::${examFilter.toLowerCase() === 'all' ? m.examType || '' : 'single'}`;
    subjectMap.set(subKey, {
      marks: Number(m.marks) || 0,
      total: Number(m.total) || 100,
    });
  }

  // Merge Teacher Portal saved marks for this student
  const prefix = `${student?.class}-${student?.section || 'A'}__`;
  for (const [key, entry] of Object.entries(legacyStore || {})) {
    if (!key.startsWith(prefix)) continue;
    const parts = key.split('__');
    if (parts.length < 3) continue;
    const subj = parts[1];
    const keyExam = parts[2];
    if (!matchesMeritExamFilter(keyExam, examFilter)) continue;
    if (entry?.scores && entry.scores[student?.id] !== undefined) {
      const subKey = `${subj}::${examFilter.toLowerCase() === 'all' ? keyExam : 'single'}`;
      subjectMap.set(subKey, {
        marks: Number(entry.scores[student.id]) || 0,
        total: Number(entry.maxMarks) || 100,
      });
    }
  }

  if (subjectMap.size > 0) {
    let totalObtained = 0;
    let totalMarks = 0;
    subjectMap.forEach(val => {
      totalObtained += val.marks;
      totalMarks += val.total;
    });
    const percentage = totalMarks > 0 ? parseFloat(((totalObtained / totalMarks) * 100).toFixed(2)) : 0;
    return {
      totalObtained: Math.round(totalObtained * 100) / 100,
      totalMarks,
      percentage,
      subjectCount: subjectMap.size,
    };
  }

  const fallbackTotal = Number(student?.lastResultTotalObtained) || 0;
  return { totalObtained: fallbackTotal, totalMarks: 0, percentage: 0, subjectCount: 0 };
}

export function computeMeritRanking(
  studentsList: any[],
  examFilter: string = 'Annual',
  options: { startRoll?: number; preferTeacherNextRoll?: boolean } = {}
): MeritRankedStudent[] {
  const { startRoll = 1, preferTeacherNextRoll = true } = options;
  const { legacyStore } = readStoredTeacherMarks();

  const items = studentsList.map(stu => {
    const score = computeStudentMeritScore(stu, examFilter, legacyStore);
    const parsedTeacherNext = parseInt(String(stu?.nextRoll || ''), 10);
    const hasTeacherRoll =
      preferTeacherNextRoll && !Number.isNaN(parsedTeacherNext) && parsedTeacherNext > 0;
    const curRollNum = parseInt(String(stu?.roll || '9999'), 10);

    return {
      student: stu,
      studentId: String(stu.id),
      totalObtained: score.totalObtained,
      totalMarks: score.totalMarks,
      percentage: score.percentage,
      hasTeacherRoll,
      teacherRollNum: hasTeacherRoll ? parsedTeacherNext : Number.MAX_SAFE_INTEGER,
      teacherAssignedNextRoll: stu?.nextRoll ? String(stu.nextRoll).padStart(2, '0') : null,
      currentRollNum: Number.isNaN(curRollNum) ? 9999 : curRollNum,
    };
  });

  const allHaveTeacherRoll = items.length > 0 && items.every(i => i.hasTeacherRoll);

  items.sort((a, b) => {
    if (allHaveTeacherRoll && a.teacherRollNum !== b.teacherRollNum) {
      return a.teacherRollNum - b.teacherRollNum;
    }
    if (b.totalObtained !== a.totalObtained) return b.totalObtained - a.totalObtained;
    if (b.percentage !== a.percentage) return b.percentage - a.percentage;
    if (a.currentRollNum !== b.currentRollNum) return a.currentRollNum - b.currentRollNum;
    return String(a.student?.name || '').localeCompare(String(b.student?.name || ''));
  });

  return items.map((entry, idx) => {
    const suggestedRoll = allHaveTeacherRoll
      ? String(entry.teacherRollNum).padStart(2, '0')
      : String(startRoll + idx).padStart(2, '0');
    return {
      student: entry.student,
      studentId: entry.studentId,
      totalObtained: entry.totalObtained,
      totalMarks: entry.totalMarks,
      percentage: entry.percentage,
      rank: idx + 1,
      suggestedRoll,
      teacherAssignedNextRoll: entry.teacherAssignedNextRoll,
    };
  });
}
