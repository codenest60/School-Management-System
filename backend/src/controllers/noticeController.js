const Notice = require('../models/Notice');
const UrgentNotice = require('../models/UrgentNotice');
const AdmissionApplication = require('../models/AdmissionApplication');
const ContactMessage = require('../models/ContactMessage');
const Student = require('../models/Student');
const runtimeStore = require('../config/runtimeStore');
const {
  getDriveConfig,
  isGoogleDriveConfigured,
  uploadPdfToGoogleDrive,
  deleteDriveFile,
  extractGoogleDriveFileId
} = require('../utils/googleDriveStorage');

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB max

exports.getDriveStatus = (req, res) => {
  const cfg = getDriveConfig();
  res.json({
    success: true,
    data: {
      configured: isGoogleDriveConfigured(),
      folderConfigured: Boolean(cfg.folderId)
    }
  });
};

exports.getNotices = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const notices = await Notice.find({ isPublished: true }).sort({ id: -1, createdAt: -1 }).lean();
      return res.json({ success: true, data: notices });
    }
    res.json({ success: true, data: runtimeStore.notices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createNotice = async (req, res) => {
  try {
    const dbOk = runtimeStore.isDbConnected();
    let nextId;
    if (dbOk) {
      const latest = await Notice.findOne().sort({ id: -1 }).select('id').lean();
      nextId = (latest?.id || 0) + 1;
    } else {
      nextId = runtimeStore.notices.reduce((max, n) => Math.max(max, Number(n.id) || 0), 0) + 1;
    }

    const { pdfBase64, pdfFileName, pdfExternalUrl, ...noticeFields } = req.body;
    let pdfMeta = {
      pdfUrl: '',
      pdfViewUrl: '',
      pdfFileId: '',
      pdfFileName: '',
      pdfStorage: ''
    };
    let storedPdfData = '';

    if (typeof pdfBase64 === 'string' && pdfBase64.trim()) {
      const cleanB64 = pdfBase64.replace(/^data:application\/pdf;base64,/i, '').trim();
      const buffer = Buffer.from(cleanB64, 'base64');
      if (buffer.length < 5 || buffer.subarray(0, 5).toString('utf8') !== '%PDF-') {
        return res.status(400).json({
          success: false,
          message: 'Invalid PDF file. Only genuine PDF documents are allowed.'
        });
      }
      if (buffer.length > MAX_PDF_BYTES) {
        return res.status(400).json({
          success: false,
          message: 'PDF file is too large. Maximum allowed size is 10 MB.'
        });
      }

      const safeFileName = String(pdfFileName || `notice-${nextId}.pdf`).replace(/[^\w.\- ()]/g, '_');

      if (isGoogleDriveConfigured()) {
        const driveResult = await uploadPdfToGoogleDrive({
          buffer,
          fileName: safeFileName,
          mimeType: 'application/pdf'
        });
        pdfMeta = {
          pdfUrl: driveResult.downloadUrl,
          pdfViewUrl: driveResult.viewUrl,
          pdfFileId: driveResult.fileId,
          pdfFileName: driveResult.fileName,
          pdfStorage: 'google-drive'
        };
      } else {
        storedPdfData = cleanB64;
        if (!runtimeStore.noticePdfs) runtimeStore.noticePdfs = {};
        runtimeStore.noticePdfs[String(nextId)] = cleanB64;
        pdfMeta = {
          pdfUrl: `/notices/${nextId}/pdf`,
          pdfViewUrl: `/notices/${nextId}/pdf?inline=1`,
          pdfFileId: '',
          pdfFileName: safeFileName,
          pdfStorage: 'mongodb'
        };
      }
    } else if (typeof pdfExternalUrl === 'string' && pdfExternalUrl.trim()) {
      const trimmedUrl = pdfExternalUrl.trim();
      if (!/^https?:\/\//i.test(trimmedUrl)) {
        return res.status(400).json({
          success: false,
          message: 'External PDF / Google Drive link must start with https:// or http://'
        });
      }
      const driveId = extractGoogleDriveFileId(trimmedUrl);
      if (driveId) {
        pdfMeta = {
          pdfUrl: `https://drive.google.com/uc?export=download&id=${driveId}`,
          pdfViewUrl: `https://drive.google.com/file/d/${driveId}/view`,
          pdfFileId: '',
          pdfFileName: String(pdfFileName || `notice-${nextId}.pdf`).trim(),
          pdfStorage: 'google-drive'
        };
      } else {
        pdfMeta = {
          pdfUrl: trimmedUrl,
          pdfViewUrl: trimmedUrl,
          pdfFileId: '',
          pdfFileName: String(pdfFileName || `notice-${nextId}.pdf`).trim(),
          pdfStorage: 'external-link'
        };
      }
    }

    const basePayload = {
      ...noticeFields,
      ...pdfMeta,
      id: nextId,
      date: req.body.date || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      isPublished: req.body.isPublished !== undefined ? req.body.isPublished : true
    };

    if (dbOk) {
      const created = await Notice.create({
        ...basePayload,
        ...(storedPdfData ? { pdfData: storedPdfData } : {})
      });
      const safeObj = created.toObject();
      delete safeObj.pdfData;
      runtimeStore.notices.unshift(safeObj);
      return res.status(201).json({ success: true, data: safeObj });
    }

    runtimeStore.notices.unshift(basePayload);
    res.status(201).json({ success: true, data: basePayload });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.downloadNoticePdf = async (req, res) => {
  try {
    const rawId = String(req.params.id || '').trim();
    const numId = Number(rawId);
    const isInline = req.query.inline === '1' || req.query.inline === 'true';

    let notice = null;
    if (runtimeStore.isDbConnected()) {
      if (!Number.isNaN(numId)) {
        notice = await Notice.findOne({ id: numId }).select('+pdfData').lean();
      }
      if (!notice && /^[a-f0-9]{24}$/i.test(rawId)) {
        notice = await Notice.findById(rawId).select('+pdfData').lean();
      }
    } else {
      notice = (runtimeStore.notices || []).find(n => String(n.id) === rawId) || null;
    }

    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }

    const rawPdfData =
      notice.pdfData ||
      (runtimeStore.noticePdfs && runtimeStore.noticePdfs[String(notice.id || rawId)]) ||
      '';

    if (rawPdfData) {
      const buffer = Buffer.from(rawPdfData, 'base64');
      const fileName = String(notice.pdfFileName || `notice-${notice.id || rawId}.pdf`).replace(/[^\w.\- ()]/g, '_');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader(
        'Content-Disposition',
        `${isInline ? 'inline' : 'attachment'}; filename="${fileName}"`
      );
      return res.send(buffer);
    }

    if (notice.pdfUrl && /^https?:\/\//i.test(notice.pdfUrl)) {
      return res.redirect(isInline && notice.pdfViewUrl ? notice.pdfViewUrl : notice.pdfUrl);
    }

    res.status(404).json({ success: false, message: 'No PDF attached to this notice' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteNotice = async (req, res) => {
  try {
    const rawId = req.params.id;
    const numId = Number(rawId);

    if (runtimeStore.isDbConnected()) {
      let deleted = null;
      if (!Number.isNaN(numId)) {
        deleted = await Notice.findOneAndDelete({ id: numId });
      }
      if (!deleted && /^[a-f0-9]{24}$/i.test(rawId)) {
        deleted = await Notice.findByIdAndDelete(rawId);
      }
      runtimeStore.notices = runtimeStore.notices.filter(n => String(n.id) !== String(rawId));
      if (runtimeStore.noticePdfs) delete runtimeStore.noticePdfs[String(rawId)];
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Notice not found in database' });
      }
      if (deleted.pdfFileId && deleted.pdfStorage === 'google-drive') {
        await deleteDriveFile(deleted.pdfFileId);
      }
      return res.json({ success: true, message: 'Notice deleted from MongoDB successfully' });
    }

    const existing = runtimeStore.notices.find(n => String(n.id) === String(rawId));
    const prev = runtimeStore.notices.length;
    runtimeStore.notices = runtimeStore.notices.filter(n => String(n.id) !== String(rawId));
    if (runtimeStore.noticePdfs) delete runtimeStore.noticePdfs[String(rawId)];
    if (runtimeStore.notices.length === prev) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }
    if (existing?.pdfFileId && existing?.pdfStorage === 'google-drive') {
      await deleteDriveFile(existing.pdfFileId);
    }
    res.json({ success: true, message: 'Notice deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getUrgentNotices = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const items = await UrgentNotice.find({ isActive: { $ne: false } }).sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: items });
    }
    res.json({ success: true, data: runtimeStore.urgentNotices || [] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createUrgentNotice = async (req, res) => {
  try {
    const cleanText = String(req.body.text || '').trim();
    if (!cleanText) {
      return res.status(400).json({ success: false, message: 'Urgent notice text is required' });
    }
    const id = req.body.id || `URG-${Date.now().toString().slice(-6)}`;
    const payload = {
      id,
      text: cleanText,
      isActive: true,
      createdBy: req.user?.name || 'Administration'
    };

    if (runtimeStore.isDbConnected()) {
      const doc = await UrgentNotice.create(payload);
      runtimeStore.urgentNotices = [doc.toObject(), ...(runtimeStore.urgentNotices || [])];
      return res.status(201).json({ success: true, data: doc });
    }

    runtimeStore.urgentNotices = [payload, ...(runtimeStore.urgentNotices || [])];
    res.status(201).json({ success: true, data: payload });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteUrgentNotice = async (req, res) => {
  try {
    const rawId = req.params.id;
    if (runtimeStore.isDbConnected()) {
      let deleted = await UrgentNotice.findOneAndDelete({ id: rawId });
      if (!deleted && /^[a-f0-9]{24}$/i.test(rawId)) {
        deleted = await UrgentNotice.findByIdAndDelete(rawId);
      }
      runtimeStore.urgentNotices = (runtimeStore.urgentNotices || []).filter(
        n => String(n.id) !== String(rawId) && String(n._id || '') !== String(rawId)
      );
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Urgent notice not found' });
      }
      return res.json({ success: true, message: 'Urgent notice deleted successfully' });
    }

    const prev = (runtimeStore.urgentNotices || []).length;
    runtimeStore.urgentNotices = (runtimeStore.urgentNotices || []).filter(
      n => String(n.id) !== String(rawId)
    );
    if (runtimeStore.urgentNotices.length === prev) {
      return res.status(404).json({ success: false, message: 'Urgent notice not found' });
    }
    res.json({ success: true, message: 'Urgent notice deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAdmissions = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const applications = await AdmissionApplication.find().sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: applications });
    }
    res.json({ success: true, data: runtimeStore.admissions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createAdmission = async (req, res) => {
  try {
    const appId = req.body.appId || ('ADM-2026-' + Math.floor(1000 + Math.random() * 9000));
    const payload = {
      ...req.body,
      appId,
      studentName: req.body.studentName || req.body.name,
      applyingClass: req.body.applyingClass || (req.body.class ? `Class ${req.body.class}` : 'Class 6'),
      guardianName: req.body.guardianName || req.body.fatherName || req.body.motherName || 'Parent',
      date: req.body.date || new Date().toISOString().split('T')[0],
      status: req.body.status || 'Pending Verification'
    };

    if (runtimeStore.isDbConnected()) {
      const app = await AdmissionApplication.create(payload);
      runtimeStore.admissions = [app.toObject(), ...runtimeStore.admissions];
      return res.status(201).json({ success: true, trackingId: appId, data: app });
    }

    runtimeStore.admissions = [payload, ...runtimeStore.admissions];
    res.status(201).json({ success: true, trackingId: appId, data: payload });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.updateAdmissionStatus = async (req, res) => {
  try {
    const { status, skipStudentCreate, section, roll } = req.body;

    if (runtimeStore.isDbConnected()) {
      let app = await AdmissionApplication.findOneAndUpdate(
        { appId: req.params.id },
        { $set: { status, ...(section ? { section } : {}) } },
        { new: true }
      );
      if (!app && /^[a-f0-9]{24}$/i.test(req.params.id)) {
        app = await AdmissionApplication.findByIdAndUpdate(
          req.params.id,
          { $set: { status, ...(section ? { section } : {}) } },
          { new: true }
        );
      }
      if (!app) return res.status(404).json({ success: false, message: 'Admission application not found' });

      if (status === 'Approved' && !skipStudentCreate) {
        const existing = await Student.findOne({
          $or: [
            { enrolledFromAdmissionId: app.appId },
            ...(app.email ? [{ email: app.email }] : [])
          ]
        }).lean();

        if (!existing) {
          const allStudents = await Student.find({ id: { $regex: '^BIS-2026-' } }).select('id').lean();
          let maxNum = 0;
          for (const st of allStudents) {
            const tail = parseInt(String(st.id).replace('BIS-2026-', ''), 10);
            if (!Number.isNaN(tail) && tail > maxNum) maxNum = tail;
          }
          const classNum = String(app.class || app.applyingClass || '6').replace(/[^0-9]/g, '') || '6';
          const targetSec = section || app.section || 'A';
          const classCount = await Student.countDocuments({ class: classNum, section: targetSec });

          await Student.create({
            id: `BIS-2026-${String(maxNum + 1).padStart(3, '0')}`,
            name: app.studentName || app.name,
            class: classNum,
            section: targetSec,
            roll: roll || String(classCount + 1).padStart(2, '0'),
            gender: app.gender || 'Male',
            dob: app.dob || '2012-01-01',
            bloodGroup: app.bloodGroup || 'B+',
            religion: app.religion || 'Islam',
            nationality: app.nationality || 'Bangladeshi',
            birthRegNo: app.birthRegNo,
            prevSchool: app.prevSchool,
            photo: app.photo,
            email: app.email,
            phone: app.phone,
            secondaryPhone: app.secondaryPhone,
            fatherName: app.fatherName || app.guardianName,
            fatherPhone: app.fatherPhone || app.phone,
            fatherOccupation: app.fatherOccupation,
            motherName: app.motherName,
            motherPhone: app.motherPhone || app.secondaryPhone,
            motherOccupation: app.motherOccupation,
            address: app.address,
            permanentAddress: app.permanentAddress,
            enrolledFromAdmissionId: app.appId,
            guardian: {
              name: app.fatherName || app.guardianName,
              phone: app.phone,
              relation: 'Father',
              email: app.guardianEmail || app.email
            }
          });
        }
      }

      return res.json({ success: true, data: app });
    }

    let found = null;
    runtimeStore.admissions = runtimeStore.admissions.map(a => {
      if (a.appId === req.params.id) {
        found = { ...a, status };
        return found;
      }
      return a;
    });
    if (!found) return res.status(404).json({ success: false, message: 'Admission application not found' });
    res.json({ success: true, data: found });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteAdmission = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      let deleted = await AdmissionApplication.findOneAndDelete({ appId: req.params.id });
      if (!deleted && /^[a-f0-9]{24}$/i.test(req.params.id)) {
        deleted = await AdmissionApplication.findByIdAndDelete(req.params.id);
      }
      runtimeStore.admissions = runtimeStore.admissions.filter(a => a.appId !== req.params.id);
      if (!deleted) return res.status(404).json({ success: false, message: 'Admission application not found' });
      return res.json({ success: true, message: 'Admission application deleted from MongoDB successfully' });
    }

    const prev = runtimeStore.admissions.length;
    runtimeStore.admissions = runtimeStore.admissions.filter(a => a.appId !== req.params.id);
    if (runtimeStore.admissions.length === prev) {
      return res.status(404).json({ success: false, message: 'Admission application not found' });
    }
    res.json({ success: true, message: 'Admission application deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMessages = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const items = await ContactMessage.find().sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: items });
    }
    res.json({ success: true, data: runtimeStore.messages || [] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createMessage = async (req, res) => {
  try {
    const senderName = String(req.body.senderName || '').trim();
    const phone = String(req.body.phone || '').trim();
    const subject = String(req.body.subject || 'General Inquiry').trim() || 'General Inquiry';
    const message = String(req.body.message || '').trim();

    if (!senderName || !phone || !message) {
      return res.status(400).json({
        success: false,
        message: 'Name, mobile number/contact, and message are required.'
      });
    }

    const messageId = `MSG-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const submittedAt = new Date().toLocaleString('en-US', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    const payload = {
      messageId,
      senderName,
      phone,
      subject,
      message,
      submittedAt,
      status: 'Unread'
    };

    if (runtimeStore.isDbConnected()) {
      const doc = await ContactMessage.create(payload);
      runtimeStore.messages = [doc.toObject(), ...(runtimeStore.messages || [])];
      return res.status(201).json({ success: true, data: doc });
    }

    runtimeStore.messages = [payload, ...(runtimeStore.messages || [])];
    res.status(201).json({ success: true, data: payload });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteMessage = async (req, res) => {
  try {
    const rawId = req.params.id;
    if (runtimeStore.isDbConnected()) {
      let deleted = await ContactMessage.findOneAndDelete({ messageId: rawId });
      if (!deleted && /^[a-f0-9]{24}$/i.test(rawId)) {
        deleted = await ContactMessage.findByIdAndDelete(rawId);
      }
      runtimeStore.messages = (runtimeStore.messages || []).filter(
        m => String(m.messageId) !== String(rawId) && String(m._id || '') !== String(rawId)
      );
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Message not found in database' });
      }
      return res.json({ success: true, message: 'Message deleted from MongoDB successfully' });
    }

    const existing = runtimeStore.messages || [];
    const filtered = existing.filter(m => String(m.messageId) !== String(rawId));
    if (filtered.length === existing.length) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }
    runtimeStore.messages = filtered;
    res.json({ success: true, message: 'Message deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
