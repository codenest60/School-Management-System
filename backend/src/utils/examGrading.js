const SCHOOL_EXAMS = [
  { key: 'ct1', examType: '1st Class Test', routineName: '1st Class Test', fullMarks: 20, passMarks: 7, isClassTest: true },
  { key: 'halfYearly', examType: 'Half-Yearly', routineName: 'Half-Yearly Examination', fullMarks: 100, passMarks: 40, isClassTest: false },
  { key: 'ct2', examType: '2nd Class Test', routineName: '2nd Class Test', fullMarks: 20, passMarks: 7, isClassTest: true },
  { key: 'annual', examType: 'Annual', routineName: 'Annual Examination', fullMarks: 100, passMarks: 40, isClassTest: false },
];

function normalizeExamKey(raw) {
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

function getExamDefaults(examNameOrType) {
  const key = normalizeExamKey(examNameOrType);
  const found = key ? SCHOOL_EXAMS.find(e => e.key === key) : null;
  if (found) return found;
  return { key: 'annual', examType: 'Annual', routineName: 'Annual Examination', fullMarks: 100, passMarks: 40, isClassTest: false };
}

function matchesExamName(candidate, targetFilter) {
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

function evaluateSubjectGrade({ marks, total, examType, passMark }) {
  const safeTotal = Number.isFinite(Number(total)) && Number(total) > 0 ? Number(total) : 100;
  const safeMarks = Number.isFinite(Number(marks)) ? Math.max(0, Number(marks)) : 0;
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
    return { grade: 'F', point: 0.0, passed: false, passMark: resolvedPassMark, percentage: pct };
  }
  if (pct >= 80) return { grade: 'A+', point: 5.0, passed: true, passMark: resolvedPassMark, percentage: pct };
  if (pct >= 70) return { grade: 'A', point: 4.0, passed: true, passMark: resolvedPassMark, percentage: pct };
  if (pct >= 60) return { grade: 'A-', point: 3.5, passed: true, passMark: resolvedPassMark, percentage: pct };
  if (pct >= 50) return { grade: 'B', point: 3.0, passed: true, passMark: resolvedPassMark, percentage: pct };
  if (pct >= 40) return { grade: 'C', point: 2.0, passed: true, passMark: resolvedPassMark, percentage: pct };
  return { grade: 'D', point: 1.0, passed: true, passMark: resolvedPassMark, percentage: pct };
}

function percentageToGPA(pct, examType = 'Annual') {
  const safePct = Number.isFinite(Number(pct)) ? Number(pct) : 0;
  return evaluateSubjectGrade({ marks: safePct, total: 100, examType }).point;
}

function marksToGrade(pct, examType = 'Annual') {
  const safePct = Number.isFinite(Number(pct)) ? Number(pct) : 0;
  return evaluateSubjectGrade({ marks: safePct, total: 100, examType }).grade;
}

module.exports = {
  SCHOOL_EXAMS,
  normalizeExamKey,
  getExamDefaults,
  matchesExamName,
  evaluateSubjectGrade,
  percentageToGPA,
  marksToGrade,
};
