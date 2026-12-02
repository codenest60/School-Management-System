const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const BCRYPT_COST = 12;
const BCRYPT_REGEX = /^\$2[aby]\$\d{2}\$/;

const RAW_KEY_SOURCE =
  process.env.CREDENTIAL_ENCRYPTION_KEY ||
  process.env.JWT_SECRET ||
  'bornomala_secret_jwt_key_2026';

// Derive a fixed 32-byte AES-256 key once per process
const AES_KEY = crypto.scryptSync(RAW_KEY_SOURCE, 'bornomala-credential-vault-v1', 32);

function isBcryptHash(value) {
  return typeof value === 'string' && BCRYPT_REGEX.test(value);
}

async function hashPassword(plainText) {
  if (typeof plainText !== 'string' || !plainText) {
    throw new Error('Password must be a non-empty string');
  }
  const salt = await bcrypt.genSalt(BCRYPT_COST);
  return bcrypt.hash(plainText, salt);
}

function hashPasswordSync(plainText) {
  if (typeof plainText !== 'string' || !plainText) {
    throw new Error('Password must be a non-empty string');
  }
  const salt = bcrypt.genSaltSync(BCRYPT_COST);
  return bcrypt.hashSync(plainText, salt);
}

async function verifyPassword(candidatePassword, storedHash) {
  if (typeof candidatePassword !== 'string' || !candidatePassword || typeof storedHash !== 'string' || !storedHash) {
    return false;
  }
  if (isBcryptHash(storedHash)) {
    return bcrypt.compare(candidatePassword, storedHash);
  }
  return false;
}

function encryptPassword(plainText) {
  if (typeof plainText !== 'string' || !plainText) {
    return '';
  }
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', AES_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v1:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptPassword(payload) {
  if (typeof payload !== 'string' || !payload.startsWith('v1:')) {
    return '';
  }
  try {
    const parts = payload.split(':');
    if (parts.length !== 4) return '';
    const [, ivHex, tagHex, dataHex] = parts;
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(tagHex, 'hex');
    const encrypted = Buffer.from(dataHex, 'hex');
    if (iv.length !== 12 || authTag.length !== 16) return '';

    const decipher = crypto.createDecipheriv('aes-256-gcm', AES_KEY, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}

/**
 * Strip sensitive cryptographic fields before sending user data to non-SuperAdmin endpoints.
 */
function sanitizeUser(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete obj.password;
  delete obj.encryptedPassword;
  delete obj.visiblePassword;
  delete obj.__v;
  return obj;
}

/**
 * Serialize a user specifically for the SuperAdmin console, revealing decrypted password only there.
 */
function serializeUserForSuperAdmin(doc) {
  const safe = sanitizeUser(doc);
  if (!safe) return null;
  const rawObj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const decrypted = decryptPassword(rawObj.encryptedPassword);
  safe.visiblePassword = decrypted || '';
  return safe;
}

module.exports = {
  BCRYPT_COST,
  isBcryptHash,
  hashPassword,
  hashPasswordSync,
  verifyPassword,
  encryptPassword,
  decryptPassword,
  sanitizeUser,
  serializeUserForSuperAdmin
};
