import crypto from 'node:crypto';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export const SESSION_COOKIE_NAME = 'bd_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

// Ephemeral fallback secret per process when SESSION_SECRET isn't configured in .env
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret() {
  return process.env.SESSION_SECRET || EPHEMERAL_SECRET;
}

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function cleanEnv(val) {
  return String(val || '')
    .trim()
    .replace(/^["']|["']$/g, '');
}

export function getFirebaseClientConfig() {
  const apiKey = cleanEnv(process.env.FIREBASE_API_KEY);
  const authDomain = cleanEnv(process.env.FIREBASE_AUTH_DOMAIN);
  const projectId = cleanEnv(process.env.FIREBASE_PROJECT_ID);
  const appId = cleanEnv(process.env.FIREBASE_APP_ID);

  const configured = Boolean(apiKey && authDomain && projectId && appId);
  return {
    firebaseConfigured: configured,
    firebaseConfig: configured ? { apiKey, authDomain, projectId, appId } : null,
  };
}

function getFirebaseAdminAuth(projectId) {
  const appName = `breachdetective-${projectId}`;
  const existing = getApps().find((a) => a.name === appName);
  const app = existing || initializeApp({ projectId }, appName);
  return getAuth(app);
}

export function signSessionToken(user) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: String(user._id),
      email: user.email,
      name: user.name,
      picture: user.picture || '',
      provider: user.provider || 'firebase-google',
      iat: now,
      exp: now + SESSION_TTL_SECONDS,
    })
  );

  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${header}.${payload}`)
    .digest('base64url');

  return `${header}.${payload}.${signature}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [header, payload, signature] = parts;
  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${header}.${payload}`)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(base64UrlDecode(payload));
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader = '') {
  const map = {};
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      map[key] = decodeURIComponent(val);
    } catch {
      map[key] = val;
    }
  }
  return map;
}

export async function verifyFirebaseIdToken(idToken, { verifyIdTokenImpl } = {}) {
  const projectId = cleanEnv(process.env.FIREBASE_PROJECT_ID);
  if (!projectId) {
    const err = new Error('FIREBASE_PROJECT_ID is not configured on the server.');
    err.statusCode = 400;
    throw err;
  }
  if (!idToken || typeof idToken !== 'string') {
    const err = new Error('Missing Firebase ID token.');
    err.statusCode = 400;
    throw err;
  }

  let decoded;
  try {
    if (verifyIdTokenImpl) {
      decoded = await verifyIdTokenImpl(idToken, projectId);
    } else {
      const auth = getFirebaseAdminAuth(projectId);
      decoded = await auth.verifyIdToken(idToken);
    }
  } catch (verifyErr) {
    const err = new Error(`Invalid Firebase ID token: ${verifyErr.message}`);
    err.statusCode = 401;
    throw err;
  }

  const uid = decoded?.uid || decoded?.sub;
  if (!decoded || !uid || !decoded.email) {
    const err = new Error('Invalid Firebase token payload.');
    err.statusCode = 401;
    throw err;
  }

  if (decoded.email_verified === false) {
    const err = new Error('Firebase account email is not verified.');
    err.statusCode = 403;
    throw err;
  }

  return {
    firebaseUid: uid,
    email: decoded.email.toLowerCase(),
    name: decoded.name || decoded.email.split('@')[0],
    picture: decoded.picture || '',
    provider: 'firebase-google',
  };
}
