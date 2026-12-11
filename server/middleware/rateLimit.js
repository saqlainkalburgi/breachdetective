export function createRateLimiter({ windowMs = 60_000, max = 60 } = {}) {
  const hits = new Map();

  return function rateLimitMiddleware(req, res, next) {
    const ip = req.ip || req.socket?.remoteAddress || 'local';
    const now = Date.now();
    const bucket = hits.get(ip);

    if (!bucket || now - bucket.windowStart >= windowMs) {
      hits.set(ip, { windowStart: now, count: 1 });
      return next();
    }

    bucket.count += 1;
    if (bucket.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((bucket.windowStart + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: `Rate limit exceeded (${max} requests per ${Math.round(windowMs / 1000)}s). Retry after ${retryAfterSec}s.`,
        retryAfter: retryAfterSec,
      });
    }

    return next();
  };
}
