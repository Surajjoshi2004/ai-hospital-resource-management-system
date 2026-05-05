import { redis } from '../config/redis.js';

export function slidingWindowRateLimiter({ limit = 120, windowSeconds = 60 } = {}) {
  return async (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `rate:${ip}`;
    const now = Date.now();
    const min = now - windowSeconds * 1000;
    const count = await redis
      .multi()
      .zremrangebyscore(key, 0, min)
      .zadd(key, now, `${now}:${Math.random()}`)
      .zcard(key)
      .expire(key, windowSeconds)
      .exec();
    const current = count?.[2]?.[1] || 0;
    if (current > limit) return res.status(429).json({ error: 'Too many requests' });
    next();
  };
}
