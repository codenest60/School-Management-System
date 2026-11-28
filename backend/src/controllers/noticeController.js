const Notice = require('../models/Notice');
const AdmissionApplication = require('../models/AdmissionApplication');
const Student = require('../models/Student');

exports.getNotices = async (req, res) => {
  try {
    const notices = await Notice.find({ isPublished: true }).sort({ id: -1 }).catch(() => []);
    res.json({ success: true, data: notices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createNotice = async (req, res) => {
  try {
    const count = await Notice.countDocuments().catch(() => 5);
    const notice = new Notice({ ...req.body, id: count + 1 });
    await notice.save();
    res.status(201).json({ success: true, data: notice });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteNotice = async (req, res) => {
  try {
    await Notice.findOneAndDelete({ id: req.params.id });
    res.json({ success: true, message: 'Notice deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

let inMemoryAdmissions = [];

exports.getAdmissions = async (req, res) => {
  try {
    const applications = await AdmissionApplication.find().sort({ createdAt: -1 }).catch(() => []);
    const merged = applications.length > 0 ? applications : inMemoryAdmissions;
    res.json({ success: true, data: merged });
  } catch (error) {
    res.json({ success: true, data: inMemoryAdmissions });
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
      date: new Date().toISOString().split('T')[0],
      status: req.body.status || 'Pending Verification'
    };
    inMemoryAdmissions = [payload, ...inMemoryAdmissions];
    const app = new AdmissionApplication(payload);
    await app.save().catch(() => {});
    res.status(201).json({ success: true, trackingId: appId, data: payload });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.updateAdmissionStatus = async (req, res) => {
  try {
    const { status } = req.body;
    inMemoryAdmissions = inMemoryAdmissions.map(a =>
      a.appId === req.params.id ? { ...a, status } : a
    );
    const app = await AdmissionApplication.findOneAndUpdate(
      { appId: req.params.id },
      { status },
      { new: true }
    ).catch(() => null);

    if (status === 'Approved' && app) {
      const existing = await Student.findOne({ email: app.email }).catch(() => null);
      if (!existing) {
        const count = await Student.countDocuments().catch(() => 25);
        const classNum = String(app.class || app.applyingClass || '6').replace(/[^0-9]/g, '') || '6';
        await Student.create({
          id: `BIS-2026-${String(count + 1).padStart(3, '0')}`,
          name: app.studentName || app.name,
          class: classNum,
          section: app.section || 'A',
          roll: String(count + 1).padStart(2, '0'),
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
          guardian: {
            name: app.fatherName || app.guardianName,
            phone: app.phone,
            relation: 'Father',
            email: app.guardianEmail || app.email
          }
        }).catch(() => {});
      }
    }

    const updated = app || inMemoryAdmissions.find(a => a.appId === req.params.id) || { appId: req.params.id, status };
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
