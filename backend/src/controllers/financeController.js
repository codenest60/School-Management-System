const crypto = require('crypto');
const FeeInvoice = require('../models/FeeInvoice');
const FeeStructure = require('../models/FeeStructure');
const ExamFee = require('../models/ExamFee');
const Payment = require('../models/Payment');
const Expense = require('../models/Expense');
const Student = require('../models/Student');
const AuditLog = require('../models/AuditLog');
const runtimeStore = require('../config/runtimeStore');

const VALID_PAYMENT_METHODS = ['Cash', 'bKash', 'Nagad', 'Bank', 'Card'];
const VALID_EXPENSE_CATEGORIES = [
  'Teacher Salaries',
  'Staff Salaries',
  'Utilities',
  'Maintenance',
  'Supplies & Other',
  'Events & Exam',
  'Infrastructure'
];

async function recordFinanceAudit(req, action, resource, resourceId, details) {
  const user = req.user || {};
  const entry = {
    userId: user.userId || user.id || 'system',
    userName: user.name || 'System',
    role: user.role || 'System',
    action,
    resource,
    resourceId: resourceId ? String(resourceId) : null,
    details: details || null,
    ip: req.ip || req.headers?.['x-forwarded-for'] || null,
    timestamp: new Date().toISOString()
  };
  runtimeStore.auditLogs.unshift(entry);
  if (runtimeStore.auditLogs.length > 200) runtimeStore.auditLogs.pop();
  if (runtimeStore.isDbConnected()) {
    try {
      await AuditLog.create(entry);
    } catch (_) {}
  }
}

exports.getInvoices = async (req, res) => {
  try {
    const { status, class: classFilter } = req.query;
    if (runtimeStore.isDbConnected()) {
      const query = {};
      if (status && status !== 'all') query.status = status;
      if (classFilter && classFilter !== 'all') query.class = classFilter;
      const invoices = await FeeInvoice.find(query).sort({ createdAt: -1, roll: 1 }).lean();
      return res.json({ success: true, data: invoices });
    }

    const invoices = runtimeStore.invoices.filter(inv => {
      const matchStatus = !status || status === 'all' || inv.status === status;
      const matchCls = !classFilter || classFilter === 'all' || inv.class === classFilter;
      return matchStatus && matchCls;
    });
    res.json({ success: true, data: invoices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createInvoice = async (req, res) => {
  try {
    const {
      invoiceId,
      studentId,
      studentName,
      class: cls,
      section = 'A',
      roll = '01',
      month = 'October 2026',
      items = [],
      totalAmount,
      dueDate
    } = req.body;

    if (!studentId || !studentName || !cls) {
      return res.status(400).json({ success: false, message: 'studentId, studentName and class are required' });
    }

    const computedTotal =
      Number(totalAmount) ||
      (Array.isArray(items) ? items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0) : 0);

    if (!Number.isFinite(computedTotal) || computedTotal <= 0) {
      return res.status(400).json({ success: false, message: 'Invoice totalAmount must be greater than zero' });
    }

    const payload = {
      invoiceId: invoiceId || `INV-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`,
      studentId,
      studentName,
      class: cls,
      section,
      roll,
      month,
      items: Array.isArray(items) && items.length > 0 ? items : [{ name: 'Tuition Fee', amount: computedTotal }],
      totalAmount: computedTotal,
      paidAmount: 0,
      dueAmount: computedTotal,
      status: 'pending',
      dueDate: dueDate || new Date().toISOString().split('T')[0]
    };

    if (runtimeStore.isDbConnected()) {
      const doc = await FeeInvoice.create(payload);
      runtimeStore.invoices.unshift(doc.toObject());
      await recordFinanceAudit(req, 'INVOICE_CREATED', 'FeeInvoice', doc.invoiceId, `Created invoice ${doc.invoiceId} for ${studentName}`);
      return res.status(201).json({ success: true, data: doc });
    }

    runtimeStore.invoices.unshift(payload);
    res.status(201).json({ success: true, data: payload });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteInvoice = async (req, res) => {
  try {
    const invoiceId = req.params.id;
    if (runtimeStore.isDbConnected()) {
      let deleted = await FeeInvoice.findOneAndDelete({ invoiceId });
      if (!deleted && /^[a-f0-9]{24}$/i.test(invoiceId)) {
        deleted = await FeeInvoice.findByIdAndDelete(invoiceId);
      }
      runtimeStore.invoices = runtimeStore.invoices.filter(i => i.invoiceId !== invoiceId);
      if (!deleted) return res.status(404).json({ success: false, message: 'Invoice not found' });
      await recordFinanceAudit(req, 'INVOICE_DELETED', 'FeeInvoice', invoiceId, `Deleted invoice ${invoiceId}`);
      return res.json({ success: true, message: 'Invoice deleted from MongoDB successfully' });
    }

    const prev = runtimeStore.invoices.length;
    runtimeStore.invoices = runtimeStore.invoices.filter(i => i.invoiceId !== invoiceId);
    if (runtimeStore.invoices.length === prev) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }
    res.json({ success: true, message: 'Invoice deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getFeeStructures = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const rows = await FeeStructure.find().sort({ order: 1, createdAt: 1 }).lean();
      return res.json({ success: true, data: rows });
    }
    res.json({ success: true, data: runtimeStore.feeStructures });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateFeeStructures = async (req, res) => {
  try {
    const { structures } = req.body;
    if (!Array.isArray(structures)) {
      return res.status(400).json({ success: false, message: 'structures array is required' });
    }

    const normalized = structures.map((s, idx) => {
      const tuition = Math.max(0, Number(s.tuition) || 0);
      const hasCustomList = Array.isArray(s.customFees);
      const customFees = hasCustomList
        ? s.customFees
            .filter(cf => String(cf?.name || '').trim().length > 0)
            .map((cf, cIdx) => ({
              id: String(cf.id || `cf-${idx + 1}-${cIdx + 1}-${Date.now().toString().slice(-4)}`),
              name: String(cf.name).trim(),
              amount: Math.max(0, Number(cf.amount) || 0)
            }))
        : [];
      const customTotal = customFees.reduce((sum, cf) => sum + cf.amount, 0);
      const exam = Math.max(0, Number(s.exam) || 0);
      const transport = hasCustomList ? 0 : Math.max(0, Number(s.transport) || 0);
      const computer = hasCustomList ? 0 : Math.max(0, Number(s.computer) || 0);
      const lab = hasCustomList ? 0 : Math.max(0, Number(s.lab) || 0);
      const other = hasCustomList ? 0 : Math.max(0, Number(s.other) || 0);
      const total = hasCustomList
        ? tuition + customTotal
        : tuition + exam + transport + computer + lab + other;

      return {
        key: s.key || (s.classId ? `class-${s.classId}` : `group-${idx + 1}`),
        classId: s.classId ? String(s.classId) : undefined,
        classGroup: String(s.classGroup || (s.classId ? `Class ${s.classId}` : `Group ${idx + 1}`)).trim(),
        tuition,
        customFees,
        exam,
        transport,
        computer,
        lab,
        other,
        total,
        order: Number(s.order) || idx + 1
      };
    });

    if (runtimeStore.isDbConnected()) {
      const activeKeys = normalized.map(item => item.key);
      await FeeStructure.deleteMany({ key: { $nin: activeKeys } });
      for (const item of normalized) {
        await FeeStructure.findOneAndUpdate(
          { key: item.key },
          { $set: item },
          { upsert: true, new: true }
        );
      }
      const saved = await FeeStructure.find().sort({ order: 1 }).lean();
      runtimeStore.feeStructures = saved;
      await recordFinanceAudit(req, 'FEE_STRUCTURE_UPDATED', 'FeeStructure', 'all', `Updated ${saved.length} fee structure rows`);
      return res.json({ success: true, data: saved });
    }

    runtimeStore.feeStructures = normalized;
    res.json({ success: true, data: normalized });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.getExamFees = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const rows = await ExamFee.find().sort({ order: 1, createdAt: 1 }).lean();
      return res.json({ success: true, data: rows });
    }
    res.json({ success: true, data: runtimeStore.examFees || [] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateExamFees = async (req, res) => {
  try {
    const { examFees } = req.body;
    if (!Array.isArray(examFees)) {
      return res.status(400).json({ success: false, message: 'examFees array is required' });
    }

    const normalized = examFees
      .filter(ex => String(ex?.examType || ex?.examName || '').trim().length > 0)
      .map((ex, idx) => {
        const examType = ex.examType === 'Annual' || String(ex.examName || '').toLowerCase().includes('annual')
          ? 'Annual'
          : 'Half Yearly';
        const classId = ex.classId ? String(ex.classId).trim() : 'all';
        const className = ex.className
          ? String(ex.className).trim()
          : classId === 'all'
          ? 'All Classes'
          : `Class ${classId}`;
        return {
          id: String(ex.id || `EXMF-${classId}-${examType === 'Annual' ? 'AN' : 'HY'}-${idx + 1}`),
          classId,
          className,
          examType,
          examName: String(ex.examName || examType).trim(),
          amount: Math.max(0, Number(ex.amount) || 0),
          order: idx + 1,
          academicYear: String(ex.academicYear || '2026'),
          isActive: ex.isActive !== false
        };
      });

    if (runtimeStore.isDbConnected()) {
      const activeIds = normalized.map(item => item.id);
      await ExamFee.deleteMany({ id: { $nin: activeIds } });
      for (const item of normalized) {
        await ExamFee.findOneAndUpdate(
          { id: item.id },
          { $set: item },
          { upsert: true, new: true }
        );
      }
      const saved = await ExamFee.find().sort({ order: 1 }).lean();
      runtimeStore.examFees = saved;
      await recordFinanceAudit(req, 'EXAM_FEES_UPDATED', 'ExamFee', 'all', `Updated ${saved.length} exam fee definitions`);
      return res.json({ success: true, data: saved });
    }

    runtimeStore.examFees = normalized;
    res.json({ success: true, data: normalized });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.createPayment = async (req, res) => {
  try {
    const {
      invoiceId,
      studentId,
      studentName,
      class: cls,
      roll,
      baseAmount,
      amount,
      lateFine = 0,
      discount = 0,
      method = 'Cash',
      trxId,
      remarks,
      items,
      paidMonths = [],
      paidExams = [],
      anyAmount = 0,
      anyNote = '',
      academicYear = '2026',
      paymentDateIso
    } = req.body;

    if (!studentId || !studentName) {
      return res.status(400).json({
        success: false,
        message: 'Student ID and student name are required'
      });
    }

    if (!VALID_PAYMENT_METHODS.includes(method)) {
      return res.status(400).json({
        success: false,
        message: `Invalid payment method. Must be one of: ${VALID_PAYMENT_METHODS.join(', ')}`
      });
    }

    const parsedBase = Number(baseAmount !== undefined ? baseAmount : amount);
    const parsedFine = Number(lateFine) || 0;
    const parsedDiscount = Number(discount) || 0;
    const parsedAnyAmount = Math.max(0, Number(anyAmount) || 0);

    if (!Number.isFinite(parsedBase) || parsedBase <= 0 || parsedBase > 5000000) {
      return res.status(400).json({
        success: false,
        message: 'Paying amount must be a valid positive number'
      });
    }
    if (!Number.isFinite(parsedFine) || parsedFine < 0 || !Number.isFinite(parsedDiscount) || parsedDiscount < 0) {
      return res.status(400).json({
        success: false,
        message: 'Late fine and discount cannot be negative'
      });
    }

    const serverNetAmount = parsedBase + parsedFine - parsedDiscount;
    if (serverNetAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Net payable amount after discount must be greater than zero'
      });
    }

    const trimmedTrxId = typeof trxId === 'string' ? trxId.trim() : '';
    const isBoxPayment =
      (Array.isArray(paidMonths) && paidMonths.length > 0) ||
      (Array.isArray(paidExams) && paidExams.length > 0) ||
      parsedAnyAmount > 0;

    if (!isBoxPayment && method !== 'Cash' && trimmedTrxId.length > 0 && trimmedTrxId.length < 4) {
      return res.status(400).json({
        success: false,
        message: `Transaction ID must be at least 4 characters for ${method} payments`
      });
    }

    const dbOk = runtimeStore.isDbConnected();

    if (trimmedTrxId) {
      const existingTrx = dbOk
        ? await Payment.findOne({ trxId: trimmedTrxId }).lean()
        : runtimeStore.payments.find(p => p.trxId && p.trxId.toLowerCase() === trimmedTrxId.toLowerCase());
      if (existingTrx) {
        return res.status(409).json({
          success: false,
          message: `Duplicate Transaction ID "${trimmedTrxId}" detected. This payment has already been recorded.`
        });
      }
    }

    let dbInv = null;
    if (dbOk && !isBoxPayment) {
      if (invoiceId) {
        dbInv = await FeeInvoice.findOne({ invoiceId });
      }
      if (!dbInv) {
        dbInv = await FeeInvoice.findOne({ studentId });
      }
    }
    const runtimeInv = !isBoxPayment
      ? runtimeStore.invoices.find(
          i => (invoiceId && i.invoiceId === invoiceId) || i.studentId === studentId
        )
      : null;
    const targetInv = dbOk ? dbInv : runtimeInv;

    if (targetInv && !isBoxPayment) {
      if ((targetInv.dueAmount || 0) <= 0) {
        return res.status(400).json({
          success: false,
          message: `Invoice ${targetInv.invoiceId} has no remaining due balance`
        });
      }
      if (parsedBase > targetInv.dueAmount) {
        return res.status(400).json({
          success: false,
          message: `Base payment (৳${parsedBase.toLocaleString()}) exceeds remaining due balance (৳${targetInv.dueAmount.toLocaleString()})`
        });
      }
    }

    const receiptNo = `REC-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
    const securityCode = String(crypto.randomInt(10000000, 100000000));
    const receivedBy = req.user?.name
      ? `${req.user.name} (${req.user.role})`
      : (req.body.receivedBy || 'Authorized Accountant');
    const createdByUserId = req.user?.userId || req.user?.id || 'system';
    const dateStr = new Date().toLocaleString('en-US', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    const todayIso = paymentDateIso || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
    const finalTrxId =
      trimmedTrxId || `${method.toUpperCase()}-${securityCode}`;

    const integrityHash = runtimeStore.computeIntegrityHash({
      receiptNo,
      securityCode,
      invoiceId: invoiceId || targetInv?.invoiceId || 'DIRECT',
      studentId,
      baseAmount: parsedBase,
      netAmount: serverNetAmount,
      trxId: finalTrxId,
      createdByUserId
    });

    const newDue = targetInv ? Math.max(0, (targetInv.dueAmount || 0) - parsedBase) : 0;
    const resolvedInvoiceId = invoiceId || targetInv?.invoiceId || `INV-${academicYear}-${studentId.slice(-3)}`;

    const paymentPayload = {
      receiptNo,
      securityCode,
      invoiceId: resolvedInvoiceId,
      studentId,
      studentName,
      class: cls || targetInv?.class || 'Class 10',
      roll: roll || targetInv?.roll || '01',
      baseAmount: parsedBase,
      lateFine: parsedFine,
      discount: parsedDiscount,
      amount: serverNetAmount,
      method,
      trxId: finalTrxId,
      date: dateStr,
      paymentDateIso: todayIso,
      academicYear: String(academicYear || '2026'),
      paidMonths: Array.isArray(paidMonths) ? paidMonths.map(String) : [],
      paidExams: Array.isArray(paidExams) ? paidExams.map(String) : [],
      anyAmount: parsedAnyAmount,
      anyNote: typeof anyNote === 'string' ? anyNote.trim().slice(0, 200) : '',
      remarks: typeof remarks === 'string' ? remarks.slice(0, 300) : '',
      receivedBy,
      createdByUserId,
      integrityHash,
      status: 'Confirmed',
      items: Array.isArray(items) && items.length > 0
        ? items
        : targetInv?.items || [{ name: 'Tuition Fee', amount: parsedBase }],
      dueRemaining: newDue
    };

    if (dbOk) {
      await Payment.create(paymentPayload);

      if (dbInv) {
        dbInv.paidAmount += parsedBase;
        dbInv.dueAmount = Math.max(0, dbInv.totalAmount - dbInv.paidAmount);
        dbInv.status = dbInv.dueAmount === 0 ? 'paid' : 'partial';
        dbInv.lastPaymentDate = todayIso;
        await dbInv.save();
      } else {
        const invTotal = Array.isArray(items) && items.length > 0
          ? items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0)
          : parsedBase;
        const safeTotal = Math.max(invTotal, parsedBase);
        const dueAmt = Math.max(0, safeTotal - parsedBase);
        await FeeInvoice.create({
          invoiceId: resolvedInvoiceId,
          studentId,
          studentName,
          class: cls || 'Class 10',
          section: 'A',
          roll: roll || '01',
          month: new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' }),
          items: items || [{ name: 'Tuition Fee', amount: safeTotal }],
          totalAmount: safeTotal,
          paidAmount: parsedBase,
          dueAmount: dueAmt,
          status: dueAmt === 0 ? 'paid' : 'partial',
          dueDate: todayIso,
          lastPaymentDate: todayIso
        }).catch(() => {});
      }

      if (newDue === 0) {
        await Student.findOneAndUpdate({ id: studentId }, { $set: { feeStatus: 'paid' } });
      }
    }

    runtimeStore.payments.unshift(paymentPayload);
    if (runtimeInv) {
      runtimeInv.paidAmount = (runtimeInv.paidAmount || 0) + parsedBase;
      runtimeInv.dueAmount = Math.max(0, (runtimeInv.totalAmount || 0) - runtimeInv.paidAmount);
      runtimeInv.status = runtimeInv.dueAmount === 0 ? 'paid' : 'partial';
      runtimeInv.lastPaymentDate = todayIso;
    }
    if (newDue === 0) {
      const st = runtimeStore.students.find(s => s.id === studentId);
      if (st) st.feeStatus = 'paid';
    }

    await recordFinanceAudit(
      req,
      'PAYMENT_COLLECTED',
      'Payment',
      receiptNo,
      `Collected ৳${serverNetAmount} (Base ৳${parsedBase}) from ${studentName} (${studentId}) via ${method} [${finalTrxId}]`
    );

    res.status(201).json({ success: true, data: paymentPayload });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.getPayments = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const payments = await Payment.find().sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: payments });
    }
    res.json({ success: true, data: runtimeStore.payments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getExpenses = async (req, res) => {
  try {
    const { category, method } = req.query;
    if (runtimeStore.isDbConnected()) {
      const query = {};
      if (category && category !== 'all') query.category = category;
      if (method && method !== 'all') query.paymentMethod = method;
      const expenses = await Expense.find(query).sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: expenses });
    }

    const filtered = runtimeStore.expenses.filter(ex => {
      const matchCat = !category || category === 'all' || ex.category === category;
      const matchMethod = !method || method === 'all' || ex.paymentMethod === method;
      return matchCat && matchMethod;
    });
    res.json({ success: true, data: filtered });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createExpense = async (req, res) => {
  try {
    const {
      title,
      category,
      amount,
      paymentMethod = 'Cash',
      expenseDate,
      vendor,
      notes
    } = req.body;

    const rawNote = typeof notes === 'string' ? notes.trim() : '';
    const resolvedTitle = (typeof title === 'string' && title.trim()) || rawNote;
    if (!resolvedTitle) {
      return res.status(400).json({
        success: false,
        message: 'Expense note or title is required'
      });
    }

    const catLookup = {
      teacher: 'Teacher Salaries',
      'teacher salaries': 'Teacher Salaries',
      'staff salaries': 'Staff Salaries',
      staff: 'Staff Salaries',
      utilities: 'Utilities',
      events: 'Events & Exam',
      'events & exam': 'Events & Exam',
      maintenance: 'Maintenance',
      infrastructure: 'Infrastructure',
      'supplies & other': 'Supplies & Other'
    };
    const resolvedCategory = VALID_EXPENSE_CATEGORIES.includes(category)
      ? category
      : catLookup[String(category || resolvedTitle).trim().toLowerCase()] || 'Supplies & Other';

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 50000000) {
      return res.status(400).json({
        success: false,
        message: 'Expense amount must be a valid positive number'
      });
    }

    if (!['Cash', 'Bank', 'bKash', 'Nagad', 'Cheque'].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment method for expense'
      });
    }

    const dateVal = expenseDate || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
    const voucherNo = `EXP-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
    const recordedBy = req.user?.name || 'Authorized Officer';
    const recordedByRole = req.user?.role || 'Accountant';
    const recordedByUserId = req.user?.userId || req.user?.id || 'system';

    let nextSerial = 1;
    if (runtimeStore.isDbConnected()) {
      const latest = await Expense.findOne().sort({ serialNo: -1, createdAt: -1 }).select('serialNo').lean();
      const count = await Expense.countDocuments();
      nextSerial = Math.max((latest?.serialNo || 0) + 1, count + 1);
    } else {
      const maxExisting = runtimeStore.expenses.reduce((m, e) => Math.max(m, Number(e.serialNo) || 0), 0);
      nextSerial = Math.max(maxExisting + 1, runtimeStore.expenses.length + 1);
    }

    const integrityHash = runtimeStore.computeIntegrityHash({
      serialNo: nextSerial,
      voucherNo,
      title: resolvedTitle,
      category: resolvedCategory,
      amount: parsedAmount,
      expenseDate: dateVal,
      recordedByUserId
    });

    const expensePayload = {
      serialNo: nextSerial,
      voucherNo,
      title: resolvedTitle,
      category: resolvedCategory,
      amount: parsedAmount,
      paymentMethod,
      expenseDate: dateVal,
      vendor: typeof vendor === 'string' ? vendor.trim() : '',
      notes: (rawNote || resolvedTitle).slice(0, 300),
      recordedBy,
      recordedByRole,
      recordedByUserId,
      status: 'Verified',
      integrityHash
    };

    if (runtimeStore.isDbConnected()) {
      const doc = await Expense.create(expensePayload);
      runtimeStore.expenses.unshift(doc.toObject());
      await recordFinanceAudit(
        req,
        'EXPENSE_RECORDED',
        'Expense',
        voucherNo,
        `Recorded expense #${nextSerial} "${resolvedTitle}" (${resolvedCategory}) of ৳${parsedAmount} via ${paymentMethod}`
      );
      return res.status(201).json({ success: true, data: doc });
    }

    runtimeStore.expenses.unshift(expensePayload);
    await recordFinanceAudit(
      req,
      'EXPENSE_RECORDED',
      'Expense',
      voucherNo,
      `Recorded expense #${nextSerial} "${resolvedTitle}" (${resolvedCategory}) of ৳${parsedAmount} via ${paymentMethod}`
    );
    res.status(201).json({ success: true, data: expensePayload });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteExpense = async (req, res) => {
  try {
    const voucherNo = req.params.id;
    if (runtimeStore.isDbConnected()) {
      let deleted = await Expense.findOneAndDelete({ voucherNo });
      if (!deleted && /^[a-f0-9]{24}$/i.test(voucherNo)) {
        deleted = await Expense.findByIdAndDelete(voucherNo);
      }
      runtimeStore.expenses = runtimeStore.expenses.filter(e => e.voucherNo !== voucherNo);
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Expense voucher not found in database' });
      }
      await recordFinanceAudit(req, 'EXPENSE_DELETED', 'Expense', voucherNo, `Deleted expense voucher ${voucherNo}`);
      return res.json({ success: true, message: 'Expense removed from MongoDB successfully' });
    }

    const exists = runtimeStore.expenses.some(e => e.voucherNo === voucherNo);
    runtimeStore.expenses = runtimeStore.expenses.filter(e => e.voucherNo !== voucherNo);

    if (!exists) {
      return res.status(404).json({ success: false, message: 'Expense voucher not found' });
    }

    await recordFinanceAudit(req, 'EXPENSE_DELETED', 'Expense', voucherNo, `Deleted expense voucher ${voucherNo}`);
    res.json({ success: true, message: 'Expense removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getFinanceAuditLogs = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const dbLogs = await AuditLog.find({ resource: { $in: ['Payment', 'Expense', 'Student', 'FeeInvoice', 'FeeStructure'] } })
        .sort({ timestamp: -1 })
        .limit(50)
        .lean();
      return res.json({ success: true, data: dbLogs });
    }
    res.json({ success: true, data: runtimeStore.auditLogs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getFinanceStats = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const [totalPaymentsDb, totalExpensesDb, totalDueDb, paidStudentsCount] = await Promise.all([
        Payment.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
        Expense.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
        FeeInvoice.aggregate([{ $group: { _id: null, total: { $sum: '$dueAmount' } } }]),
        Student.countDocuments({ feeStatus: 'paid' })
      ]);

      const monthlyCollection = totalPaymentsDb[0]?.total ?? 0;
      const totalExpenses = totalExpensesDb[0]?.total ?? 0;
      const totalOutstandingDues = totalDueDb[0]?.total ?? 0;

      return res.json({
        success: true,
        data: {
          todayCollection: monthlyCollection,
          monthlyCollection,
          totalExpenses,
          netBalance: monthlyCollection - totalExpenses,
          totalOutstandingDues,
          paidStudentsCount
        }
      });
    }

    const monthlyCollection = runtimeStore.payments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
    const totalExpenses = runtimeStore.expenses.reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
    const totalOutstandingDues = runtimeStore.invoices.reduce((acc, i) => acc + (Number(i.dueAmount) || 0), 0);

    res.json({
      success: true,
      data: {
        todayCollection: monthlyCollection,
        monthlyCollection,
        totalExpenses,
        netBalance: monthlyCollection - totalExpenses,
        totalOutstandingDues,
        paidStudentsCount: runtimeStore.students.filter(s => s.feeStatus === 'paid').length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
