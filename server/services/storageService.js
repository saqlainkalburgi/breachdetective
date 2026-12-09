import crypto from 'node:crypto';
import { getDatabaseStatus } from '../config/db.js';
import { ScanHistory } from '../models/ScanHistory.js';
import { WatchlistEntry } from '../models/WatchlistEntry.js';
import { BreachCatalog } from '../models/BreachCatalog.js';
import { User } from '../models/User.js';

// In-memory fallback store used only when MongoDB is unreachable
const memoryStore = {
  users: [],
  scans: [],
  watchlist: [],
  breaches: [],
  breachesCachedAt: 0,
};

const CATALOG_TTL_MS = 1000 * 60 * 30; // 30 minutes

function useMongo() {
  return getDatabaseStatus().connected;
}

export async function recordScanHistory(entry) {
  if (useMongo()) {
    const doc = await ScanHistory.create(entry);
    return doc.toObject();
  }

  const record = {
    _id: crypto.randomUUID(),
    ...entry,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  memoryStore.scans.unshift(record);
  if (memoryStore.scans.length > 50) {
    memoryStore.scans.length = 50;
  }
  return record;
}

export async function listScanHistory(limit = 20) {
  if (useMongo()) {
    return ScanHistory.find().sort({ createdAt: -1 }).limit(limit).lean();
  }
  return memoryStore.scans.slice(0, limit);
}

export async function clearScanHistory() {
  if (useMongo()) {
    await ScanHistory.deleteMany({});
    return;
  }
  memoryStore.scans = [];
}

export async function listWatchlist() {
  if (useMongo()) {
    return WatchlistEntry.find().sort({ updatedAt: -1 }).lean();
  }
  return [...memoryStore.watchlist].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export async function upsertWatchlistEntry({ email, label, lookupResult }) {
  const normalizedEmail = email.trim().toLowerCase();
  const payload = {
    email: normalizedEmail,
    label: (label || 'Monitored Account').trim(),
    status: lookupResult.breaches.length > 0 || lookupResult.pastes.length > 0 ? 'breached' : 'clean',
    breachCount: lookupResult.breaches.length,
    pasteCount: lookupResult.pastes.length,
    riskScore: lookupResult.riskScore,
    severity: lookupResult.severity,
    breachNames: lookupResult.breaches.map((b) => b.Title || b.Name),
    remediationSteps: lookupResult.recommendations,
    mode: lookupResult.mode,
    lastCheckedAt: new Date(),
  };

  if (useMongo()) {
    const existing = await WatchlistEntry.findOne({ email: normalizedEmail });
    if (existing) {
      // Preserve completed status on matching remediation step IDs
      const completedIds = new Set(
        (existing.remediationSteps || []).filter((s) => s.completed).map((s) => s.id)
      );
      payload.remediationSteps = payload.remediationSteps.map((step) => ({
        ...step,
        completed: completedIds.has(step.id),
      }));
      Object.assign(existing, payload);
      await existing.save();
      return existing.toObject();
    }
    const created = await WatchlistEntry.create(payload);
    return created.toObject();
  }

  const idx = memoryStore.watchlist.findIndex((item) => item.email === normalizedEmail);
  const now = new Date().toISOString();
  if (idx >= 0) {
    const existing = memoryStore.watchlist[idx];
    const completedIds = new Set(
      (existing.remediationSteps || []).filter((s) => s.completed).map((s) => s.id)
    );
    payload.remediationSteps = payload.remediationSteps.map((step) => ({
      ...step,
      completed: completedIds.has(step.id),
    }));
    const updated = {
      ...existing,
      ...payload,
      lastCheckedAt: now,
      updatedAt: now,
    };
    memoryStore.watchlist[idx] = updated;
    return updated;
  }

  const created = {
    _id: crypto.randomUUID(),
    ...payload,
    lastCheckedAt: now,
    createdAt: now,
    updatedAt: now,
  };
  memoryStore.watchlist.unshift(created);
  return created;
}

export async function toggleWatchlistRemediation(id, stepId) {
  if (useMongo()) {
    const entry = await WatchlistEntry.findById(id);
    if (!entry) return null;
    const step = entry.remediationSteps.find((s) => s.id === stepId);
    if (!step) return entry.toObject();
    step.completed = !step.completed;
    await entry.save();
    return entry.toObject();
  }

  const entry = memoryStore.watchlist.find((item) => item._id === id);
  if (!entry) return null;
  entry.remediationSteps = entry.remediationSteps.map((step) =>
    step.id === stepId ? { ...step, completed: !step.completed } : step
  );
  entry.updatedAt = new Date().toISOString();
  return entry;
}

export async function deleteWatchlistEntry(id) {
  if (useMongo()) {
    const deleted = await WatchlistEntry.findByIdAndDelete(id).lean();
    return Boolean(deleted);
  }
  const initialLength = memoryStore.watchlist.length;
  memoryStore.watchlist = memoryStore.watchlist.filter((item) => item._id !== id);
  return memoryStore.watchlist.length < initialLength;
}

export async function getCachedBreaches() {
  if (useMongo()) {
    const count = await BreachCatalog.countDocuments();
    if (count === 0) return null;
    const sample = await BreachCatalog.findOne().lean();
    const isFresh = sample?.cachedAt && Date.now() - new Date(sample.cachedAt).getTime() < CATALOG_TTL_MS;
    if (!isFresh) return null;
    return BreachCatalog.find().sort({ PwnCount: -1 }).lean();
  }

  if (
    memoryStore.breaches.length > 0 &&
    Date.now() - memoryStore.breachesCachedAt < CATALOG_TTL_MS
  ) {
    return memoryStore.breaches;
  }
  return null;
}

export async function saveCachedBreaches(breaches) {
  const now = new Date();
  if (useMongo()) {
    const ops = breaches.map((b) => ({
      updateOne: {
        filter: { Name: b.Name },
        update: { $set: { ...b, cachedAt: now } },
        upsert: true,
      },
    }));
    if (ops.length > 0) {
      await BreachCatalog.bulkWrite(ops, { ordered: false });
    }
    return;
  }

  memoryStore.breaches = [...breaches].sort((a, b) => (b.PwnCount || 0) - (a.PwnCount || 0));
  memoryStore.breachesCachedAt = Date.now();
}

export async function upsertFirebaseUser({
  firebaseUid,
  email,
  name,
  picture,
  provider = 'firebase-google',
}) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const now = new Date();

  if (useMongo()) {
    const user = await User.findOneAndUpdate(
      { $or: [{ firebaseUid }, { email: normalizedEmail }] },
      {
        $set: {
          firebaseUid,
          email: normalizedEmail,
          name,
          picture: picture || '',
          provider,
          lastLoginAt: now,
        },
      },
      { upsert: true, new: true }
    ).lean();
    return user;
  }

  const existing = memoryStore.users.find(
    (u) => u.firebaseUid === firebaseUid || u.email === normalizedEmail
  );
  if (existing) {
    existing.firebaseUid = firebaseUid;
    existing.email = normalizedEmail;
    existing.name = name;
    existing.picture = picture || '';
    existing.provider = provider;
    existing.lastLoginAt = now.toISOString();
    existing.updatedAt = now.toISOString();
    return existing;
  }

  const created = {
    _id: crypto.randomUUID(),
    firebaseUid,
    email: normalizedEmail,
    name,
    picture: picture || '',
    provider,
    lastLoginAt: now.toISOString(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  memoryStore.users.push(created);
  return created;
}

export async function findUserById(id) {
  if (!id) return null;
  if (useMongo()) {
    try {
      return await User.findById(id).lean();
    } catch {
      return null;
    }
  }
  return memoryStore.users.find((u) => String(u._id) === String(id)) || null;
}
