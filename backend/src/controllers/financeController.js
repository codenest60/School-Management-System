const FeeInvoice = require('../models/FeeInvoice');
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
    ip: req.ip || req.headers['x-forwarded-for'] || null,
    timestamp: new Date().toISOString()
  };
  runtimeStore.auditLogs.unshift(entry);
  if (runtimeStore.auditLogs.length > 200) runtimeStore.auditLogs.pop();
  if (runtimeStore.isDbConnected()) {
    try {
      await AuditLog.create(entry);
    } catch (_) {
      /* silent fallback */
    }
  }
}

exports.getInvoices = async (req, res) => {
  try {
    const { status, class: classFilter } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;
    if (classFilter && classFilter !== 'all') query.class = classFilter;

    let invoices = runtimeStore.isDbConnected()
      ? await FeeInvoice.find(query).sort({ roll: 1 }).lean().catch(() => [])
      : [];
    if (!invoices || invoices.length === 0) {
      invoices = runtimeStore.invoices.filter(inv => {
        const matchStatus = !status || status === 'all' || inv.status === status;
        const matchCls = !classFilter || classFilter === 'all' || inv.class === classFilter;
        return matchStatus && matchCls;
      });
    }
    res.json({ success: true, data: invoices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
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
      items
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

    // Recompute authoritative net amount on server
    const serverNetAmount = parsedBase + parsedFine - parsedDiscount;
    if (serverNetAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Net payable amount after discount must be greater than zero'
      });
    }

    const trimmedTrxId = typeof trxId === 'string' ? trxId.trim() : '';
    if (method !== 'Cash' && trimmedTrxId.length < 4) {
      return res.status(400).json({
        success: false,
        message: `Transaction ID (minimum 4 characters) is required for ${method} payments`
      });
    }

    const dbOk = runtimeStore.isDbConnected();

    // Check duplicate Transaction ID for non-cash digital payments
    if (trimmedTrxId) {
      const existingDbTrx = dbOk ? await Payment.findOne({ trxId: trimmedTrxId }).lean().catch(() => null) : null;
      const existingRuntimeTrx = runtimeStore.payments.find(
        p => p.trxId && p.trxId.toLowerCase() === trimmedTrxId.toLowerCase()
      );
      if (existingDbTrx || existingRuntimeTrx) {
        return res.status(409).json({
          success: false,
          message: `Duplicate Transaction ID "${trimmedTrxId}" detected. This payment has already been recorded.`
        });
      }
    }

    // Lookup invoice in DB or runtimeStore and guard against overpayment
    let dbInv = null;
    if (dbOk && invoiceId) {
      dbInv = await FeeInvoice.findOne({ invoiceId }).catch(() => null);
    }
    const runtimeInv = runtimeStore.invoices.find(
      i => (invoiceId && i.invoiceId === invoiceId) || i.studentId === studentId
    );
    const targetInv = dbInv || runtimeInv;

    if (targetInv) {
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
    const receivedBy = req.user?.name
      ? `${req.user.name} (${req.user.role})`
      : 'Authorized Accountant';
    const createdByUserId = req.user?.userId || req.user?.id || 'system';
    const dateStr = new Date().toLocaleString('en-US', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    const finalTrxId =
      trimmedTrxId || `${method.toUpperCase()}-CTR-${Date.now().toString().slice(-6)}`;

    const integrityHash = runtimeStore.computeIntegrityHash({
      receiptNo,
      invoiceId: invoiceId || targetInv?.invoiceId || 'DIRECT',
      studentId,
      baseAmount: parsedBase,
      netAmount: serverNetAmount,
      trxId: finalTrxId,
      createdByUserId
    });

    const newDue = targetInv
      ? Math.max(0, (targetInv.dueAmount || 0) - parsedBase)
      : 0;

    const paymentPayload = {
      receiptNo,
      invoiceId: invoiceId || targetInv?.invoiceId || `INV-2026-${studentId.slice(-3)}`,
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
      remarks: typeof remarks === 'string' ? remarks.slice(0, 300) : '',
      receivedBy,
      createdByUserId,
      integrityHash,
      status: 'Confirmed',
      items: items || targetInv?.items || [{ name: 'Tuition Fee', amount: parsedBase }],
      dueRemaining: newDue
    };

    if (dbOk) {
      const payment = new Payment(paymentPayload);
      await payment.save().catch(() => {});
    }
    runtimeStore.payments.unshift(paymentPayload);

    // Update invoice in DB and runtimeStore
    const todayIso = new Date().toISOString().split('T')[0];
    if (dbOk && dbInv) {
      dbInv.paidAmount += parsedBase;
      dbInv.dueAmount = Math.max(0, dbInv.totalAmount - dbInv.paidAmount);
      dbInv.status = dbInv.dueAmount === 0 ? 'paid' : 'partial';
      dbInv.lastPaymentDate = todayIso;
      await dbInv.save().catch(() => {});
    }
    if (runtimeInv) {
      runtimeInv.paidAmount = (runtimeInv.paidAmount || 0) + parsedBase;
      runtimeInv.dueAmount = Math.max(0, (runtimeInv.totalAmount || 0) - runtimeInv.paidAmount);
      runtimeInv.status = runtimeInv.dueAmount === 0 ? 'paid' : 'partial';
      runtimeInv.lastPaymentDate = todayIso;
    }

    // Update student feeStatus if invoice cleared
    if (newDue === 0) {
      if (dbOk) {
        await Student.findOneAndUpdate({ id: studentId }, { $set: { feeStatus: 'paid' } }).catch(() => {});
      }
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
    let payments = runtimeStore.isDbConnected()
      ? await Payment.find().sort({ createdAt: -1 }).lean().catch(() => [])
      : [];
    if (!payments || payments.length === 0) {
      payments = runtimeStore.payments;
    }
    res.json({ success: true, data: payments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getExpenses = async (req, res) => {
  try {
    const { category, method } = req.query;
    let expenses = runtimeStore.isDbConnected()
      ? await Expense.find().sort({ createdAt: -1 }).lean().catch(() => [])
      : [];
    if (!expenses || expenses.length === 0) {
      expenses = runtimeStore.expenses;
    }
    const filtered = expenses.filter(ex => {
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
      category = 'Supplies & Other',
      amount,
      paymentMethod = 'Cash',
      expenseDate,
      vendor,
      notes
    } = req.body;

    if (!title || typeof title !== 'string' || title.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Expense title must be at least 3 characters'
      });
    }

    if (!VALID_EXPENSE_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Allowed: ${VALID_EXPENSE_CATEGORIES.join(', ')}`
      });
    }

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

    const dateVal = expenseDate || new Date().toISOString().split('T')[0];
    const voucherNo = `EXP-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
    const recordedBy = req.user?.name || 'Authorized Officer';
    const recordedByRole = req.user?.role || 'Accountant';
    const recordedByUserId = req.user?.userId || req.user?.id || 'system';

    const integrityHash = runtimeStore.computeIntegrityHash({
      voucherNo,
      title: title.trim(),
      category,
      amount: parsedAmount,
      expenseDate: dateVal,
      recordedByUserId
    });

    const expensePayload = {
      voucherNo,
      title: title.trim(),
      category,
      amount: parsedAmount,
      paymentMethod,
      expenseDate: dateVal,
      vendor: typeof vendor === 'string' ? vendor.trim() : '',
      notes: typeof notes === 'string' ? notes.trim().slice(0, 300) : '',
      recordedBy,
      recordedByRole,
      recordedByUserId,
      status: 'Verified',
      integrityHash
    };

    if (runtimeStore.isDbConnected()) {
      const doc = new Expense(expensePayload);
      await doc.save().catch(() => {});
    }
    runtimeStore.expenses.unshift(expensePayload);

    await recordFinanceAudit(
      req,
      'EXPENSE_RECORDED',
      'Expense',
      voucherNo,
      `Recorded expense "${title.trim()}" (${category}) of ৳${parsedAmount} via ${paymentMethod}`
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
      await Expense.findOneAndDelete({ voucherNo }).catch(() => null);
    }
    const exists = runtimeStore.expenses.some(e => e.voucherNo === voucherNo);
    runtimeStore.expenses = runtimeStore.expenses.filter(e => e.voucherNo !== voucherNo);

    if (!exists) {
      return res.status(404).json({ success: false, message: 'Expense voucher not found' });
    }

    await recordFinanceAudit(
      req,
      'EXPENSE_DELETED',
      'Expense',
      voucherNo,
      `Deleted expense voucher ${voucherNo}`
    );

    res.json({ success: true, message: 'Expense removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getFinanceAuditLogs = async (req, res) => {
  try {
    let dbLogs = runtimeStore.isDbConnected()
      ? await AuditLog.find({ resource: { $in: ['Payment', 'Expense', 'Student'] } })
          .sort({ timestamp: -1 })
          .limit(50)
          .lean()
          .catch(() => [])
      : [];
    const logs = dbLogs && dbLogs.length > 0 ? dbLogs : runtimeStore.auditLogs;
    res.json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getFinanceStats = async (req, res) => {
  try {
    const payments = runtimeStore.payments;
    const invoices = runtimeStore.invoices;
    const expenses = runtimeStore.expenses;

    const dbOk = runtimeStore.isDbConnected();
    const totalPaymentsDb = dbOk
      ? await Payment.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]).catch(() => [])
      : [];

    const totalExpensesDb = dbOk
      ? await Expense.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]).catch(() => [])
      : [];

    const totalDueDb = dbOk
      ? await FeeInvoice.aggregate([{ $group: { _id: null, total: { $sum: '$dueAmount' } } }]).catch(() => [])
      : [];

    const monthlyCollection =
      totalPaymentsDb[0]?.total ||
      payments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
    const totalExpenses =
      totalExpensesDb[0]?.total ||
      expenses.reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
    const totalOutstandingDues =
      totalDueDb[0]?.total ?? invoices.reduce((acc, i) => acc + (Number(i.dueAmount) || 0), 0);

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
