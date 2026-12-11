import express from 'express';
import {
  getFirebaseClientConfig,
  parseCookies,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyFirebaseIdToken,
  verifySessionToken,
} from '../services/authService.js';
import { findUserById, upsertFirebaseUser } from '../services/storageService.js';

function isSecureRequest(req) {
  return Boolean(req?.secure || req?.get?.('x-forwarded-proto') === 'https');
}

function setSessionCookie(req, res, token) {
  const secureFlag = isSecureRequest(req) ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}${secureFlag}`
  );
}

function clearSessionCookie(req, res) {
  const secureFlag = isSecureRequest(req) ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secureFlag}`
  );
}

export function createAuthRouter({ verifyIdTokenImpl } = {}) {
  const router = express.Router();

  router.get('/config', (_req, res) => {
    res.json(getFirebaseClientConfig());
  });

  router.get('/me', async (req, res) => {
    const cookies = parseCookies(req.headers.cookie || '');
    const token = cookies[SESSION_COOKIE_NAME];
    const claims = verifySessionToken(token);
    if (!claims) {
      return res.json({ authenticated: false, user: null });
    }

    const dbUser = await findUserById(claims.sub);
    const user = dbUser || {
      _id: claims.sub,
      email: claims.email,
      name: claims.name,
      picture: claims.picture || '',
      provider: claims.provider || 'firebase-google',
    };

    return res.json({ authenticated: true, user });
  });

  router.post('/firebase', async (req, res, next) => {
    try {
      const { idToken } = req.body || {};
      const profile = await verifyFirebaseIdToken(idToken, { verifyIdTokenImpl });
      const user = await upsertFirebaseUser(profile);
      const token = signSessionToken(user);
      setSessionCookie(req, res, token);
      res.json({ authenticated: true, user });
    } catch (err) {
      next(err);
    }
  });

  router.post('/demo-google', async (req, res, next) => {
    try {
      const { firebaseConfigured } = getFirebaseClientConfig();
      if (firebaseConfigured) {
        return res.status(403).json({
          error: 'Demo sign-in is disabled when Firebase Authentication is configured.',
        });
      }

      const { name, email } = req.body || {};
      const cleanEmail = String(email || 'alex.mercer@gmail.com').trim().toLowerCase();
      const cleanName = String(name || 'Alex Mercer').trim();
      const user = await upsertFirebaseUser({
        firebaseUid: `demo-google:${cleanEmail}`,
        email: cleanEmail,
        name: cleanName,
        picture: '',
        provider: 'demo-google',
      });
      const token = signSessionToken(user);
      setSessionCookie(req, res, token);
      res.json({ authenticated: true, user });
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  return router;
}
