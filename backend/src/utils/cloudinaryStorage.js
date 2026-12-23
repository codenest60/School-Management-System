const crypto = require('crypto');

const MEDIA_FOLDER_MAP = {
  banner: 'bornomala/banner',
  gallery: 'bornomala/gallery',
  committee: 'bornomala/committee',
  teacher: 'bornomala/teachers',
  logo: 'bornomala/logos'
};

function getCloudinaryConfig() {
  return {
    cloudName: String(process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: String(process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: String(process.env.CLOUDINARY_API_SECRET || '').trim()
  };
}

function isCloudinaryConfigured() {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  return Boolean(cloudName && apiKey && apiSecret);
}

function getFolderForCategory(category) {
  return MEDIA_FOLDER_MAP[category] || null;
}

function signCloudinaryParams(params, apiSecret) {
  const sorted = Object.keys(params)
    .filter(k => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map(k => `${k}=${params[k]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${sorted}${apiSecret}`).digest('hex');
}

function createSignedUploadParams(category) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('Cloudinary environment variables are not configured on the backend.');
  }

  const folder = getFolderForCategory(category);
  if (!folder) {
    throw new Error('Invalid media category.');
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign = { folder, timestamp };
  const signature = signCloudinaryParams(paramsToSign, apiSecret);

  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`
  };
}

function isValidCloudinaryUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' && parsed.hostname === 'res.cloudinary.com';
  } catch {
    return false;
  }
}

function optimizeCloudinaryUrl(url) {
  if (!isValidCloudinaryUrl(url)) return url;
  if (/\/upload\/[^/]*f_auto/.test(url)) return url;
  return url.replace('/upload/', '/upload/f_auto,q_auto/');
}

async function deleteCloudinaryImage(publicId) {
  if (!publicId || !isCloudinaryConfigured()) {
    return { skipped: true };
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams({ public_id: publicId, timestamp }, apiSecret);

  const body = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: apiKey,
    signature
  });

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    }
  );

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error?.message || `Cloudinary delete failed (HTTP ${res.status})`);
  }
  return json;
}

module.exports = {
  MEDIA_FOLDER_MAP,
  getCloudinaryConfig,
  isCloudinaryConfigured,
  getFolderForCategory,
  createSignedUploadParams,
  isValidCloudinaryUrl,
  optimizeCloudinaryUrl,
  deleteCloudinaryImage
};
