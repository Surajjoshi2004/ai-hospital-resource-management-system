import crypto from 'crypto';
import { redis } from '../config/redis.js';

export const REFRESH_TTL = Number(process.env.REFRESH_TOKEN_TTL_SECONDS || 60 * 60 * 24 * 7);

export async function cacheGet(key) {
  const value = await redis.get(key);
  return value ? JSON.parse(value) : null;
}

export async function cacheSet(key, value, ttlSeconds = 30) {
  await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
}

export async function invalidateCache(...keys) {
  if (keys.length) await redis.del(keys);
}

export async function saveRefreshSession(userId, token) {
  const sessionId = crypto.createHash('sha256').update(token).digest('hex');
  await redis.set(`session:${userId}:${sessionId}`, token, 'EX', REFRESH_TTL);
}

export async function refreshSessionExists(userId, token) {
  const sessionId = crypto.createHash('sha256').update(token).digest('hex');
  return Boolean(await redis.get(`session:${userId}:${sessionId}`));
}

export async function deleteRefreshSession(userId, token) {
  const sessionId = crypto.createHash('sha256').update(token).digest('hex');
  await redis.del(`session:${userId}:${sessionId}`);
}

export async function withLock(key, ttlMs, work) {
  const token = crypto.randomUUID();
  const lockKey = `lock:${key}`;
  const acquired = await redis.set(lockKey, token, 'PX', ttlMs, 'NX');
  if (!acquired) {
    const error = new Error('Resource is locked, retry shortly');
    error.status = 409;
    throw error;
  }
  try {
    return await work();
  } finally {
    const script = "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end";
    await redis.eval(script, 1, lockKey, token);
  }
}

export async function getUserTheme(userId) {
  return (await redis.get(`pref:${userId}:theme`)) || 'light';
}

export async function setUserTheme(userId, theme) {
  await redis.set(`pref:${userId}:theme`, theme);
}
