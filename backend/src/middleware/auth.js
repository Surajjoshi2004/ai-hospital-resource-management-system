import jwt from 'jsonwebtoken';
import { ApiError } from './errorHandler.js';

const accessSecret = () => process.env.JWT_ACCESS_SECRET || 'dev-access-secret';

export function signAccessToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, ward_id: user.ward_id, name: user.name },
    accessSecret(),
    { expiresIn: process.env.ACCESS_TOKEN_TTL || '15m' }
  );
}

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new ApiError(401, 'Missing access token'));
  try {
    req.user = jwt.verify(token, accessSecret());
    next();
  } catch {
    next(new ApiError(401, 'Invalid or expired access token'));
  }
}

export function permit(...roles) {
  return (req, _res, next) => {
    if (!roles.includes(req.user.role)) return next(new ApiError(403, 'Insufficient role'));
    next();
  };
}

export function assertWritable(req, _res, next) {
  if (req.user.role === 'VIEWER') return next(new ApiError(403, 'Read-only role'));
  next();
}
