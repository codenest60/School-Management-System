const { matchesExamName } = require('./examGrading');

function matchesExamFilter(rawExam, filterExam) {
  return matchesExamName(rawExam, filterExam);
}

function computeStudentExamTotals(student, examResults = [], meritExam = 'Annual') {
  const sid = String(student?.id || '');
  const matchingResults = (examResults || []).filter(
    r => String(r.studentId) === sid && matchesExamFilter(r.examType, meritExam)
  );

  if (matchingResults.length > 0) {
    const totalObtained = matchingResults.reduce((s, r) => s + (Number(r.totalObtained) || 0), 0);
    const totalMarks = matchingResults.reduce((s, r) => s + (Number(r.totalMarks) || 0), 0);
    const percentage = totalMarks > 0 ? parseFloat(((totalObtained / totalMarks) * 100).toFixed(2)) : 0;
    return { totalObtained, totalMarks, percentage };
  }

  const stMarks = Array.isArray(student?.marks) ? student.marks : [];
  const filteredMarks = stMarks.filter(m => matchesExamFilter(m.examType, meritExam));
  const pool = filteredMarks.length > 0 ? filteredMarks : stMarks;

  if (pool.length > 0) {
    const totalObtained = pool.reduce((s, m) => s + (Number(m.marks) || 0), 0);
    const totalMarks = pool.reduce((s, m) => s + (Number(m.total) || 100), 0);
    const percentage = totalMarks > 0 ? parseFloat(((totalObtained / totalMarks) * 100).toFixed(2)) : 0;
    return { totalObtained, totalMarks, percentage };
  }

  const cached = Number(student?.lastResultTotalObtained) || 0;
  return { totalObtained: cached, totalMarks: 0, percentage: 0 };
}

function rankStudentsByMerit(studentsList = [], examResults = [], options = {}) {
  const { meritExam = 'Annual', startRoll = 1, preferTeacherNextRoll = true } = options;

  const enriched = studentsList.map(stu => {
    const totals = computeStudentExamTotals(stu, examResults, meritExam);
    const teacherRollNum = parseInt(String(stu?.nextRoll || ''), 10);
    const hasTeacherRoll =
      preferTeacherNextRoll && !Number.isNaN(teacherRollNum) && teacherRollNum > 0;
    const curRollNum = parseInt(String(stu?.roll || '9999'), 10);

    return {
      student: stu,
      studentId: String(stu.id),
      totalObtained: totals.totalObtained,
      totalMarks: totals.totalMarks,
      percentage: totals.percentage,
      hasTeacherRoll,
      teacherRollNum: hasTeacherRoll ? teacherRollNum : Number.MAX_SAFE_INTEGER,
      currentRollNum: Number.isNaN(curRollNum) ? 9999 : curRollNum,
    };
  });

  const allHaveTeacherRoll = enriched.length > 0 && enriched.every(e => e.hasTeacherRoll);

  enriched.sort((a, b) => {
    if (allHaveTeacherRoll) {
      if (a.teacherRollNum !== b.teacherRollNum) return a.teacherRollNum - b.teacherRollNum;
    }
    if (b.totalObtained !== a.totalObtained) return b.totalObtained - a.totalObtained;
    if (b.percentage !== a.percentage) return b.percentage - a.percentage;
    if (a.currentRollNum !== b.currentRollNum) return a.currentRollNum - b.currentRollNum;
    return String(a.student?.name || '').localeCompare(String(b.student?.name || ''));
  });

  return enriched.map((entry, idx) => {
    const computedRoll = allHaveTeacherRoll
      ? String(entry.teacherRollNum).padStart(2, '0')
      : String(startRoll + idx).padStart(2, '0');
    return {
      studentId: entry.studentId,
      totalObtained: entry.totalObtained,
      totalMarks: entry.totalMarks,
      percentage: entry.percentage,
      rank: idx + 1,
      assignedRoll: computedRoll,
    };
  });
}

module.exports = {
  matchesExamFilter,
  computeStudentExamTotals,
  rankStudentsByMerit,
};
