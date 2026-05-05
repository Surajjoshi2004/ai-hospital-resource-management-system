import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { ApiError } from '../middleware/errorHandler.js';
import { signAccessToken } from '../middleware/auth.js';
import { deleteRefreshSession, getUserTheme, refreshSessionExists, saveRefreshSession, setUserTheme } from '../services/redisService.js';

function signRefreshToken(user) {
  return jwt.sign({ sub: user.id }, process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret', { expiresIn: '7d' });
}

export async function register(req, res) {
  const { name, email, password, role = 'VIEWER', ward_id = null } = req.body;
  const hash = await bcrypt.hash(password, 12);
  const { rows } = await query('INSERT INTO users (name,email,password_hash,role,ward_id) VALUES ($1,$2,$3,$4,$5) RETURNING id,name,email,role,ward_id', [name, email, hash, role, ward_id]);
  res.status(201).json(rows[0]);
}

export async function login(req, res, next) {
  const { email, password } = req.body;
  const { rows } = await query('SELECT * FROM users WHERE email=$1', [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) return next(new ApiError(401, 'Invalid credentials'));
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  await saveRefreshSession(user.id, refreshToken);
  res.json({ accessToken, refreshToken, user: { id: user.id, name: user.name, email: user.email, role: user.role, ward_id: user.ward_id } });
}

export async function refresh(req, res, next) {
  const { refreshToken } = req.body;
  try {
    const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret');
    if (!(await refreshSessionExists(payload.sub, refreshToken))) return next(new ApiError(401, 'Refresh session expired'));
    const { rows } = await query('SELECT id,name,email,role,ward_id FROM users WHERE id=$1', [payload.sub]);
    res.json({ accessToken: signAccessToken(rows[0]) });
  } catch {
    next(new ApiError(401, 'Invalid refresh token'));
  }
}

export async function logout(req, res) {
  await deleteRefreshSession(req.user.sub, req.body.refreshToken);
  res.status(204).end();
}

export async function me(req, res) {
  const { rows } = await query('SELECT id,name,email,role,ward_id FROM users WHERE id=$1', [req.user.sub]);
  res.json({ ...rows[0], theme: await getUserTheme(req.user.sub) });
}

export async function updateTheme(req, res) {
  const theme = req.body.theme === 'dark' ? 'dark' : 'light';
  await setUserTheme(req.user.sub, theme);
  res.json({ theme });
}
