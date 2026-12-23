const MediaItem = require('../models/MediaItem');
const Teacher = require('../models/Teacher');
const runtimeStore = require('../config/runtimeStore');
const {
  MEDIA_FOLDER_MAP,
  getCloudinaryConfig,
  isCloudinaryConfigured,
  getFolderForCategory,
  createSignedUploadParams,
  isValidCloudinaryUrl,
  optimizeCloudinaryUrl,
  deleteCloudinaryImage
} = require('../utils/cloudinaryStorage');

const VALID_CATEGORIES = Object.keys(MEDIA_FOLDER_MAP);

function makeMediaId(category) {
  return `MED-${category.slice(0, 3).toUpperCase()}-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function sortMediaItems(items) {
  return [...items].sort((a, b) => {
    const orderDiff = (Number(a.order) || 0) - (Number(b.order) || 0);
    if (orderDiff !== 0) return orderDiff;
    const tA = new Date(a.createdAt || 0).getTime();
    const tB = new Date(b.createdAt || 0).getTime();
    return tB - tA;
  });
}

exports.getStatus = (req, res) => {
  const { cloudName } = getCloudinaryConfig();
  res.json({
    success: true,
    data: {
      configured: isCloudinaryConfigured(),
      cloudName: cloudName || '',
      folders: MEDIA_FOLDER_MAP
    }
  });
};

exports.getSignature = (req, res) => {
  try {
    const category = String(req.body?.category || '').trim().toLowerCase();
    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category. Allowed: banner, gallery, committee, teacher, logo.'
      });
    }

    if (!isCloudinaryConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Cloudinary is not configured yet. Please add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to backend environment variables.'
      });
    }

    const signed = createSignedUploadParams(category);
    return res.json({ success: true, data: signed });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMedia = async (req, res) => {
  try {
    const category = String(req.query?.category || '').trim().toLowerCase();
    const filter = {};
    if (category) {
      if (!VALID_CATEGORIES.includes(category)) {
        return res.status(400).json({ success: false, message: 'Invalid media category filter.' });
      }
      filter.category = category;
    }

    if (runtimeStore.isDbConnected()) {
      const items = await MediaItem.find(filter).sort({ order: 1, createdAt: -1 }).lean();
      return res.json({ success: true, data: items });
    }

    const fallback = (runtimeStore.media || []).filter(item => !category || item.category === category);
    return res.json({ success: true, data: sortMediaItems(fallback) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.createMedia = async (req, res) => {
  try {
    const category = String(req.body?.category || '').trim().toLowerCase();
    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid media category.'
      });
    }

    const rawUrl = String(req.body?.url || '').trim();
    const publicId = String(req.body?.publicId || '').trim();
    const expectedFolder = getFolderForCategory(category);
    const { cloudName } = getCloudinaryConfig();

    if (!isValidCloudinaryUrl(rawUrl)) {
      return res.status(400).json({
        success: false,
        message: 'Only valid https://res.cloudinary.com/ URLs are allowed.'
      });
    }

    if (cloudName && !rawUrl.includes(`/${cloudName}/`)) {
      return res.status(400).json({
        success: false,
        message: 'Uploaded URL does not belong to the configured Cloudinary cloud.'
      });
    }

    if (!publicId || !publicId.startsWith(`${expectedFolder}/`)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Cloudinary publicId for category "${category}".`
      });
    }

    const optimizedUrl = optimizeCloudinaryUrl(rawUrl);
    const title = String(req.body?.title || '').trim();
    const rawSubtitle = String(req.body?.subtitle || '').trim();
    const subtitle = category === 'logo' ? rawSubtitle.toLowerCase() : rawSubtitle;
    const teacherId = category === 'teacher' ? String(req.body?.teacherId || '').trim() : '';
    const order = Number.isFinite(Number(req.body?.order)) ? Number(req.body.order) : 0;

    if (category === 'logo' && !['school', 'shomity'].includes(subtitle)) {
      return res.status(400).json({
        success: false,
        message: 'Logo subtitle must be "school" or "shomity".'
      });
    }

    const payload = {
      id: makeMediaId(category),
      category,
      title,
      subtitle,
      url: optimizedUrl,
      publicId,
      width: Number(req.body?.width) || 0,
      height: Number(req.body?.height) || 0,
      bytes: Number(req.body?.bytes) || 0,
      format: String(req.body?.format || '').trim(),
      order,
      teacherId,
      uploadedBy: req.user?.name || req.user?.role || 'Admin'
    };

    if (runtimeStore.isDbConnected()) {
      // If replacing an existing teacher photo, remove old media item & Cloudinary asset cleanly
      if (category === 'teacher' && teacherId) {
        const existingTeacherMedia = await MediaItem.find({ category: 'teacher', teacherId }).lean();
        for (const old of existingTeacherMedia) {
          await deleteCloudinaryImage(old.publicId).catch(err =>
            console.warn('[Cloudinary] Old teacher photo delete warning:', err.message)
          );
          await MediaItem.deleteOne({ id: old.id });
        }
        await Teacher.findOneAndUpdate(
          { id: teacherId },
          { $set: { photoUrl: optimizedUrl, photoPublicId: publicId } }
        );
      }

      // If replacing an existing school/shomity logo, remove old logo & Cloudinary asset cleanly
      if (category === 'logo' && subtitle) {
        const existingLogoMedia = await MediaItem.find({ category: 'logo', subtitle }).lean();
        for (const old of existingLogoMedia) {
          await deleteCloudinaryImage(old.publicId).catch(err =>
            console.warn('[Cloudinary] Old logo delete warning:', err.message)
          );
          await MediaItem.deleteOne({ id: old.id });
        }
      }

      const created = await MediaItem.create(payload);
      if (!runtimeStore.media) runtimeStore.media = [];
      runtimeStore.media = runtimeStore.media.filter(
        item =>
          !(category === 'teacher' && teacherId && item.category === 'teacher' && item.teacherId === teacherId) &&
          !(category === 'logo' && subtitle && item.category === 'logo' && item.subtitle === subtitle)
      );
      runtimeStore.media.push(created.toObject());
      return res.status(201).json({ success: true, data: created });
    }

    if (!runtimeStore.media) runtimeStore.media = [];
    if (category === 'teacher' && teacherId) {
      runtimeStore.media = runtimeStore.media.filter(
        item => !(item.category === 'teacher' && item.teacherId === teacherId)
      );
      const tIdx = runtimeStore.teachers.findIndex(t => t.id === teacherId);
      if (tIdx !== -1) {
        runtimeStore.teachers[tIdx] = {
          ...runtimeStore.teachers[tIdx],
          photoUrl: optimizedUrl,
          photoPublicId: publicId
        };
      }
    }
    if (category === 'logo' && subtitle) {
      runtimeStore.media = runtimeStore.media.filter(
        item => !(item.category === 'logo' && item.subtitle === subtitle)
      );
    }
    runtimeStore.media.push(payload);
    return res.status(201).json({ success: true, data: payload });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

exports.updateMedia = async (req, res) => {
  try {
    const id = req.params.id;
    const allowedUpdates = {};

    if (req.body.title !== undefined) allowedUpdates.title = String(req.body.title).trim();
    if (req.body.subtitle !== undefined) allowedUpdates.subtitle = String(req.body.subtitle).trim();
    if (req.body.order !== undefined && Number.isFinite(Number(req.body.order))) {
      allowedUpdates.order = Number(req.body.order);
    }

    if (req.body.url !== undefined || req.body.publicId !== undefined) {
      const rawUrl = String(req.body.url || '').trim();
      const publicId = String(req.body.publicId || '').trim();
      if (!isValidCloudinaryUrl(rawUrl) || !publicId) {
        return res.status(400).json({ success: false, message: 'Invalid Cloudinary replacement url/publicId.' });
      }
      allowedUpdates.url = optimizeCloudinaryUrl(rawUrl);
      allowedUpdates.publicId = publicId;
      if (req.body.width !== undefined) allowedUpdates.width = Number(req.body.width) || 0;
      if (req.body.height !== undefined) allowedUpdates.height = Number(req.body.height) || 0;
      if (req.body.bytes !== undefined) allowedUpdates.bytes = Number(req.body.bytes) || 0;
      if (req.body.format !== undefined) allowedUpdates.format = String(req.body.format || '').trim();
    }

    if (runtimeStore.isDbConnected()) {
      const existing = await MediaItem.findOne({ id }).lean();
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Media item not found.' });
      }

      if (allowedUpdates.publicId && existing.publicId && allowedUpdates.publicId !== existing.publicId) {
        const expectedFolder = getFolderForCategory(existing.category);
        if (!allowedUpdates.publicId.startsWith(`${expectedFolder}/`)) {
          return res.status(400).json({
            success: false,
            message: `Replacement publicId must belong to folder "${expectedFolder}".`
          });
        }
        await deleteCloudinaryImage(existing.publicId).catch(err =>
          console.warn('[Cloudinary] Replaced image delete warning:', err.message)
        );
      }

      const updated = await MediaItem.findOneAndUpdate(
        { id },
        { $set: allowedUpdates },
        { new: true, runValidators: true }
      ).lean();

      if (updated.category === 'teacher' && updated.teacherId && allowedUpdates.url) {
        await Teacher.findOneAndUpdate(
          { id: updated.teacherId },
          { $set: { photoUrl: updated.url, photoPublicId: updated.publicId } }
        );
      }

      if (runtimeStore.media) {
        const idx = runtimeStore.media.findIndex(m => m.id === id);
        if (idx !== -1) runtimeStore.media[idx] = updated;
      }

      return res.json({ success: true, data: updated });
    }

    if (!runtimeStore.media) runtimeStore.media = [];
    const idx = runtimeStore.media.findIndex(m => m.id === id);
    if (idx === -1) return res.status(404).json({ success: false, message: 'Media item not found.' });
    runtimeStore.media[idx] = { ...runtimeStore.media[idx], ...allowedUpdates };
    return res.json({ success: true, data: runtimeStore.media[idx] });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

exports.reorderMedia = async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (items.length === 0) {
      return res.status(400).json({ success: false, message: 'No items provided for reorder.' });
    }

    if (runtimeStore.isDbConnected()) {
      const ops = items
        .filter(item => item && typeof item.id === 'string' && Number.isFinite(Number(item.order)))
        .map(item => ({
          updateOne: {
            filter: { id: item.id },
            update: { $set: { order: Number(item.order) } }
          }
        }));
      if (ops.length > 0) {
        await MediaItem.bulkWrite(ops);
      }
      return res.json({ success: true, message: 'Media order updated.' });
    }

    if (runtimeStore.media) {
      const map = new Map(items.map(i => [String(i.id), Number(i.order) || 0]));
      runtimeStore.media = runtimeStore.media.map(m =>
        map.has(m.id) ? { ...m, order: map.get(m.id) } : m
      );
    }
    return res.json({ success: true, message: 'Media order updated.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteMedia = async (req, res) => {
  try {
    const id = req.params.id;
    let deleted = null;

    if (runtimeStore.isDbConnected()) {
      deleted = await MediaItem.findOneAndDelete({ id }).lean();
    } else if (runtimeStore.media) {
      const idx = runtimeStore.media.findIndex(m => m.id === id);
      if (idx !== -1) {
        deleted = runtimeStore.media[idx];
        runtimeStore.media.splice(idx, 1);
      }
    }

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Media item not found.' });
    }

    if (deleted.publicId) {
      await deleteCloudinaryImage(deleted.publicId).catch(err =>
        console.warn('[Cloudinary] Delete warning:', err.message)
      );
    }

    if (deleted.category === 'teacher' && deleted.teacherId) {
      if (runtimeStore.isDbConnected()) {
        await Teacher.findOneAndUpdate(
          { id: deleted.teacherId, photoPublicId: deleted.publicId },
          { $set: { photoUrl: '', photoPublicId: '' } }
        );
      }
      const tIdx = runtimeStore.teachers.findIndex(t => t.id === deleted.teacherId);
      if (tIdx !== -1 && runtimeStore.teachers[tIdx].photoPublicId === deleted.publicId) {
        runtimeStore.teachers[tIdx] = {
          ...runtimeStore.teachers[tIdx],
          photoUrl: '',
          photoPublicId: ''
        };
      }
    }

    if (runtimeStore.media) {
      runtimeStore.media = runtimeStore.media.filter(m => m.id !== id);
    }

    return res.json({ success: true, message: 'Media deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
