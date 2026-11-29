/**
 * securityMiddleware.js
 * Enterprise HTTP Security Headers, Input Sanitization (NoSQL & Prototype Pollution),
 * CORS Origin Allowlist Helper, and Sliding-Window Rate Limiting.
 */

const ALLOWED_ORIGINS = (process.env.CORS_ORIGIN || 'http://localhost:3000,http://127.0.0.1:3000')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

function isOriginAllowed(origin) {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.includes('*') || ALLOWED_ORIGINS.includes(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.netlify\.app$/i.test(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  return false;
}

/**
 * Apply hardened HTTP response headers without exposing server fingerprinting.
 */
exports.securityHeaders = (req, res, next) => {
  res.removeHeader('X-Powered-By');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  res.setHeader('Cache-Control', 'no-store');
  next();
};

/**
 * CORS options restricting cross-origin access to trusted origins.
 */
exports.corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser / same-origin requests without Origin header, and trusted origins
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} not allowed by CORS policy`), false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeValue(val, depth = 0) {
  if (depth > 12 || val === null || val === undefined) return val;
  if (Array.isArray(val)) {
    return val.map(item => sanitizeValue(item, depth + 1));
  }
  if (typeof val === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(val)) {
      if (DANGEROUS_KEYS.has(k) || k.startsWith('$') || k.includes('\0')) {
        continue;
      }
      clean[k] = sanitizeValue(v, depth + 1);
    }
    return clean;
  }
  return val;
}

/**
 * Mutates req.body, req.query, and req.params in-place to strip MongoDB $-operators
 * and prototype-pollution keys.
 */
exports.sanitizeInput = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    const sanitizedQuery = sanitizeValue(req.query);
    for (const k of Object.keys(req.query)) {
      if (!(k in sanitizedQuery)) {
        delete req.query[k];
      } else {
        req.query[k] = sanitizedQuery[k];
      }
    }
  }
  if (req.params && typeof req.params === 'object') {
    const sanitizedParams = sanitizeValue(req.params);
    for (const k of Object.keys(req.params)) {
      if (!(k in sanitizedParams)) {
        delete req.params[k];
      } else {
        req.params[k] = sanitizedParams[k];
      }
    }
  }
  next();
};

/**
 * In-memory sliding-window rate limiter factory.
 */
exports.createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 200, message = 'Too many requests. Please try again later.' } = {}) => {
  const hits = new Map();

  // Periodically prune expired buckets
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now - entry.start > windowMs) {
        hits.delete(key);
      }
    }
  }, Math.min(windowMs, 5 * 60 * 1000));
  if (timer.unref) timer.unref();

  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
    const key = `${req.baseUrl || ''}${req.path}:${ip}`;
    const now = Date.now();
    const record = hits.get(key);

    if (!record || now - record.start > windowMs) {
      hits.set(key, { count: 1, start: now });
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - 1)));
      return next();
    }

    record.count += 1;
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - record.count)));

    if (record.count > max) {
      return res.status(429).json({
        success: false,
        message
      });
    }

    next();
  };
};
