const crypto = require('crypto');

const SESSION_SECRET = process.env.SESSION_SECRET || 'mabar-idx-local-dev-secret-change-in-prod';
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 hari

function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(8).toString('hex');
  const derived = crypto.scryptSync(plainPassword, salt, 32).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(plainPassword, storedHash) {
  if (!storedHash || !storedHash.startsWith('scrypt:')) {
    return false;
  }
  const parts = storedHash.split(':');
  if (parts.length !== 3) {
    return false;
  }
  const [, salt, originalHex] = parts;
  const candidate = crypto.scryptSync(plainPassword, salt, 32);
  const original = Buffer.from(originalHex, 'hex');
  if (candidate.length !== original.length) {
    return false;
  }
  return crypto.timingSafeEqual(candidate, original);
}

// Token sederhana bertanda tangan HMAC (tahan restart server, tanpa library JWT tambahan)
function createSessionToken(user) {
  const payloadObj = {
    uid: user.id,
    username: user.username,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [payload, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.uid || !data.exp || Date.now() > data.exp) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim();
}

function buildAuthMiddleware(db) {
  async function attachUser(req) {
    const token = extractBearerToken(req);
    const decoded = verifySessionToken(token);
    if (!decoded) {
      return null;
    }
    return db.getUserById(decoded.uid);
  }

  async function optionalAuth(req, _res, next) {
    try {
      req.user = await attachUser(req);
      next();
    } catch (err) {
      next(err);
    }
  }

  async function requireAuth(req, res, next) {
    try {
      const user = await attachUser(req);
      if (!user) {
        return res.status(401).json({ error: 'Sesi tidak valid atau sudah berakhir. Silakan login kembali.' });
      }
      req.user = user;
      next();
    } catch (err) {
      next(err);
    }
  }

  async function requireAdmin(req, res, next) {
    try {
      const user = await attachUser(req);
      if (!user) {
        return res.status(401).json({ error: 'Silakan login sebagai admin terlebih dahulu.' });
      }
      if (user.role !== 'admin') {
        return res.status(403).json({ error: 'Akses ditolak. Fitur pengaturan bobot SAW hanya untuk admin.' });
      }
      req.user = user;
      next();
    } catch (err) {
      next(err);
    }
  }

  return { optionalAuth, requireAuth, requireAdmin };
}

module.exports = {
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
  buildAuthMiddleware,
};
