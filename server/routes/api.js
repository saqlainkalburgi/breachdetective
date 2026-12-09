import express from 'express';
import { getDatabaseStatus } from '../config/db.js';
import {
  checkEmailBreaches,
  checkPasswordRange,
  fetchDomainBreaches,
  fetchLiveBreachCatalog,
  fetchVerifiedDomainBreaches,
  fetchXonMetrics,
  fetchXonPulse,
  isValidEmail,
  maskEmail,
} from '../services/xposedService.js';
import {
  clearScanHistory,
  deleteWatchlistEntry,
  getCachedBreaches,
  listScanHistory,
  listWatchlist,
  recordScanHistory,
  saveCachedBreaches,
  toggleWatchlistRemediation,
  upsertWatchlistEntry,
} from '../services/storageService.js';

let cachedMetrics = null;
let cachedMetricsAt = 0;
let cachedPulse = null;
let cachedPulseAt = 0;
const FEED_TTL_MS = 1000 * 60 * 10;

export function createApiRouter({ fetchImpl = fetch } = {}) {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    const db = getDatabaseStatus();
    res.json({
      ok: true,
      service: 'BreachDetective API',
      provider: 'XposedOrNot API v1 + Pwned Passwords k-Anonymity',
      stack: 'MERN (MongoDB, Express, React, Node.js)',
      hasServerApiKey: Boolean(String(process.env.XON_API_KEY || '').trim()),
      database: db,
      timestamp: new Date().toISOString(),
    });
  });

  router.post('/check-email', async (req, res, next) => {
    try {
      const { email } = req.body || {};
      const result = await checkEmailBreaches(email, { fetchImpl });

      await recordScanHistory({
        scanType: 'email',
        targetLabel: maskEmail(result.email),
        breachCount: result.breaches.length,
        pasteCount: result.pastes.length,
        pwnedOccurrences: 0,
        riskScore: result.riskScore,
        severity: result.severity,
        mode: result.mode,
        exposedClasses: result.exposedClasses,
      });

      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/domain-breaches/:domain', async (req, res, next) => {
    try {
      const result = await fetchDomainBreaches(req.params.domain, fetchImpl);

      await recordScanHistory({
        scanType: 'domain',
        targetLabel: result.domain,
        breachCount: result.breaches.length,
        pasteCount: 0,
        pwnedOccurrences: 0,
        riskScore: result.riskScore,
        severity: result.severity,
        mode: 'live',
        exposedClasses: result.exposedClasses,
      });

      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/verified-domains', async (req, res, next) => {
    try {
      const apiKey = req.header('x-api-key');
      const data = await fetchVerifiedDomainBreaches(apiKey, fetchImpl);
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  router.get('/metrics', async (_req, res, next) => {
    try {
      if (cachedMetrics && Date.now() - cachedMetricsAt < FEED_TTL_MS) {
        return res.json({ source: 'cache', metrics: cachedMetrics });
      }
      const metrics = await fetchXonMetrics(fetchImpl);
      cachedMetrics = metrics;
      cachedMetricsAt = Date.now();
      res.json({ source: 'xon-live', metrics });
    } catch (err) {
      next(err);
    }
  });

  router.get('/pulse', async (_req, res, next) => {
    try {
      if (cachedPulse && Date.now() - cachedPulseAt < FEED_TTL_MS) {
        return res.json({ source: 'cache', items: cachedPulse });
      }
      const items = await fetchXonPulse(fetchImpl);
      cachedPulse = items;
      cachedPulseAt = Date.now();
      res.json({ source: 'xon-live', items });
    } catch (err) {
      next(err);
    }
  });

  router.get('/password-range/:prefix', async (req, res, next) => {
    try {
      const mode = req.query.mode === 'ntlm' ? 'ntlm' : 'sha1';
      const result = await checkPasswordRange(req.params.prefix, { mode, fetchImpl });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/password-scan-log', async (req, res, next) => {
    try {
      const { prefix, pwnedOccurrences = 0, mode = 'sha1' } = req.body || {};
      const cleanPrefix = String(prefix || '').trim().toUpperCase();
      if (!/^[0-9A-F]{5}$/.test(cleanPrefix)) {
        return res.status(400).json({ error: 'Invalid hash prefix.' });
      }

      const occurrences = Math.max(0, Number(pwnedOccurrences) || 0);
      const riskScore = occurrences === 0 ? 0 : occurrences > 1000 ? 100 : occurrences > 20 ? 85 : 65;
      const severity =
        occurrences === 0 ? 'safe' : occurrences > 1000 ? 'critical' : occurrences > 20 ? 'high' : 'medium';

      const algo = mode === 'ntlm' ? 'NTLM' : 'SHA1';
      const saved = await recordScanHistory({
        scanType: 'password',
        targetLabel: `${algo}:${cleanPrefix}…`,
        breachCount: occurrences > 0 ? 1 : 0,
        pasteCount: 0,
        pwnedOccurrences: occurrences,
        riskScore,
        severity,
        mode: 'live',
        exposedClasses: occurrences > 0 ? ['Passwords'] : [],
      });

      res.status(201).json(saved);
    } catch (err) {
      next(err);
    }
  });

  router.get('/breaches', async (req, res, next) => {
    try {
      let source = 'mongodb-cache';
      let breaches = await getCachedBreaches();

      if (!breaches) {
        breaches = await fetchLiveBreachCatalog(fetchImpl);
        await saveCachedBreaches(breaches);
        source = 'xon-live';
      }

      const search = String(req.query.search || '').trim().toLowerCase();
      const dataClass = String(req.query.dataClass || '').trim();
      const verifiedOnly = req.query.verifiedOnly === 'true';

      let filtered = breaches;
      if (search) {
        filtered = filtered.filter(
          (b) =>
            b.Title?.toLowerCase().includes(search) ||
            b.Name?.toLowerCase().includes(search) ||
            b.Domain?.toLowerCase().includes(search) ||
            b.Industry?.toLowerCase().includes(search)
        );
      }
      if (dataClass) {
        filtered = filtered.filter(
          (b) => Array.isArray(b.DataClasses) && b.DataClasses.includes(dataClass)
        );
      }
      if (verifiedOnly) {
        filtered = filtered.filter((b) => b.IsVerified);
      }

      const sortBy = String(req.query.sortBy || 'pwnCount');
      filtered = [...filtered].sort((a, b) => {
        if (sortBy === 'date') {
          return String(b.BreachDate || '').localeCompare(String(a.BreachDate || ''));
        }
        return (b.PwnCount || 0) - (a.PwnCount || 0);
      });

      const allDataClasses = Array.from(
        new Set(breaches.flatMap((b) => (Array.isArray(b.DataClasses) ? b.DataClasses : [])))
      ).sort();

      const totalPwnedRecords = breaches.reduce((sum, b) => sum + (b.PwnCount || 0), 0);

      res.json({
        source,
        totalCatalogCount: breaches.length,
        totalPwnedRecords,
        filteredCount: filtered.length,
        dataClasses: allDataClasses,
        breaches: filtered.slice(0, 120),
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/scans', async (_req, res, next) => {
    try {
      const scans = await listScanHistory(25);
      res.json({ scans });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/scans', async (_req, res, next) => {
    try {
      await clearScanHistory();
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.get('/watchlist', async (_req, res, next) => {
    try {
      const items = await listWatchlist();
      res.json({ items });
    } catch (err) {
      next(err);
    }
  });

  router.post('/watchlist', async (req, res, next) => {
    try {
      const { email, label } = req.body || {};
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: 'Please provide a valid email address.' });
      }
      const lookupResult = await checkEmailBreaches(email, { fetchImpl });
      const saved = await upsertWatchlistEntry({ email, label, lookupResult });
      res.status(201).json({ item: saved, lookupResult });
    } catch (err) {
      next(err);
    }
  });

  router.post('/watchlist/:id/recheck', async (req, res, next) => {
    try {
      const items = await listWatchlist();
      const target = items.find((item) => String(item._id) === req.params.id);
      if (!target) {
        return res.status(404).json({ error: 'Watchlist entry not found.' });
      }
      const lookupResult = await checkEmailBreaches(target.email, { fetchImpl });
      const updated = await upsertWatchlistEntry({
        email: target.email,
        label: target.label,
        lookupResult,
      });
      res.json({ item: updated, lookupResult });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/watchlist/:id/remediation/:stepId', async (req, res, next) => {
    try {
      const updated = await toggleWatchlistRemediation(req.params.id, req.params.stepId);
      if (!updated) {
        return res.status(404).json({ error: 'Watchlist entry not found.' });
      }
      res.json({ item: updated });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/watchlist/:id', async (req, res, next) => {
    try {
      const deleted = await deleteWatchlistEntry(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Watchlist entry not found.' });
      }
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
