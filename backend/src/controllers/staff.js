import { query } from '../config/db.js';
import { evaluateWardAlerts } from '../services/alertService.js';
import { cacheGet, cacheSet, invalidateCache } from '../services/redisService.js';
import { emitEvent } from '../services/socketService.js';

export async function listStaff(_req, res) {
  const cached = await cacheGet('cache:staff');
  if (cached) return res.json(cached);
  const { rows } = await query('SELECT s.*, u.name AS user_name, w.name AS ward_name FROM staff s LEFT JOIN users u ON u.id=s.user_id LEFT JOIN wards w ON w.id=s.ward_id ORDER BY w.name, s.shift');
  await cacheSet('cache:staff', rows);
  res.json(rows);
}

export async function upsertStaff(req, res) {
  const { id } = req.params;
  const body = req.body;
  const sql = id
    ? 'UPDATE staff SET role=$1,ward_id=$2,shift=$3,status=$4 WHERE id=$5 RETURNING *'
    : 'INSERT INTO staff (user_id,role,ward_id,shift,status) VALUES ($5,$1,$2,$3,$4) RETURNING *';
  const params = [body.role, body.ward_id, body.shift, body.status, id || body.user_id];
  const { rows } = await query(sql, params);
  await invalidateCache('cache:staff');
  emitEvent('staff:status_changed', rows[0]);
  if (rows[0]?.ward_id) await evaluateWardAlerts(rows[0].ward_id);
  res.status(id ? 200 : 201).json(rows[0]);
}
