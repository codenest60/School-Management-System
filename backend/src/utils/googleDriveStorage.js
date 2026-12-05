const crypto = require('crypto');

function getDriveConfig() {
  return {
    clientId: String(process.env.GOOGLE_DRIVE_CLIENT_ID || '').trim(),
    clientSecret: String(process.env.GOOGLE_DRIVE_CLIENT_SECRET || '').trim(),
    refreshToken: String(process.env.GOOGLE_DRIVE_REFRESH_TOKEN || '').trim(),
    folderId: String(process.env.GOOGLE_DRIVE_FOLDER_ID || '').trim()
  };
}

function isGoogleDriveConfigured() {
  const { clientId, clientSecret, refreshToken } = getDriveConfig();
  return Boolean(clientId && clientSecret && refreshToken);
}

async function getDriveAccessToken() {
  const { clientId, clientSecret, refreshToken } = getDriveConfig();
  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Google Drive OAuth credentials are not configured in backend environment variables.');
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token'
  });

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) {
    throw new Error(json.error_description || json.error || 'Failed to exchange Google Drive refresh token.');
  }
  return json.access_token;
}

async function uploadPdfToGoogleDrive({ buffer, fileName, mimeType = 'application/pdf' }) {
  const { folderId } = getDriveConfig();
  const accessToken = await getDriveAccessToken();

  const safeName = String(fileName || `notice-${Date.now()}.pdf`).replace(/[^\w.\- ()]/g, '_');
  const metadata = {
    name: safeName,
    mimeType,
    ...(folderId ? { parents: [folderId] } : {})
  };

  const boundary = `----bornomala_drive_${crypto.randomBytes(12).toString('hex')}`;
  const preamble = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: ${mimeType}\r\n\r\n`,
    'utf8'
  );
  const epilogue = Buffer.from(`\r\n--${boundary}--`, 'utf8');
  const multipartBody = Buffer.concat([preamble, buffer, epilogue]);

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
        'Content-Length': String(multipartBody.length)
      },
      body: multipartBody
    }
  );

  const uploadJson = await uploadRes.json().catch(() => ({}));
  if (!uploadRes.ok || !uploadJson.id) {
    throw new Error(
      uploadJson?.error?.message || `Google Drive upload failed (HTTP ${uploadRes.status})`
    );
  }

  const fileId = uploadJson.id;

  // Set public read-only permission so parents/students can download from Homepage without Google sign-in
  const permRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/permissions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ role: 'reader', type: 'anyone' })
    }
  );
  if (!permRes.ok) {
    const permErr = await permRes.json().catch(() => ({}));
    console.warn('[Google Drive Permission Warning]:', permErr?.error?.message || permRes.status);
  }

  return {
    fileId,
    fileName: uploadJson.name || safeName,
    viewUrl: `https://drive.google.com/file/d/${fileId}/view`,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`
  };
}

async function deleteDriveFile(fileId) {
  if (!fileId || !isGoogleDriveConfigured()) return;
  try {
    const accessToken = await getDriveAccessToken();
    await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` }
    });
  } catch (err) {
    console.warn('[Google Drive Delete Warning]:', err.message);
  }
}

function extractGoogleDriveFileId(rawUrl) {
  if (!rawUrl) return null;
  const trimmed = String(rawUrl).trim();
  const matchPath = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (matchPath) return matchPath[1];
  const matchId = trimmed.match(/drive\.google\.com\/.*[?&]id=([a-zA-Z0-9_-]+)/);
  if (matchId) return matchId[1];
  return null;
}

module.exports = {
  getDriveConfig,
  isGoogleDriveConfigured,
  uploadPdfToGoogleDrive,
  deleteDriveFile,
  extractGoogleDriveFileId
};
