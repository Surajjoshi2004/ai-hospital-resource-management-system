import { query } from '../config/db.js';
import { evaluateEquipmentAlerts } from '../services/alertService.js';
import { cacheGet, cacheSet, invalidateCache } from '../services/redisService.js';
import { emitEvent } from '../services/socketService.js';

export async function listEquipment(_req, res) {
  const cached = await cacheGet('cache:equipment');
  if (cached) return res.json(cached);
  const { rows } = await query('SELECT e.*, w.name AS ward_name FROM equipment e LEFT JOIN wards w ON w.id=e.ward_id ORDER BY e.category, e.name');
  await cacheSet('cache:equipment', rows);
  res.json(rows);
}

export async function upsertEquipment(req, res) {
  const { id } = req.params;
  const b = req.body;
  const sql = id
    ? 'UPDATE equipment SET name=$1,category=$2,status=$3,ward_id=$4,quantity=$5,min_threshold=$6 WHERE id=$7 RETURNING *'
    : 'INSERT INTO equipment (name,category,status,ward_id,quantity,min_threshold) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *';
  const params = [b.name, b.category, b.status, b.ward_id, b.quantity, b.min_threshold, id].filter((v) => v !== undefined);
  const { rows } = await query(sql, params);
  await invalidateCache('cache:equipment');
  emitEvent('equipment:assigned', rows[0]);
  await evaluateEquipmentAlerts(rows[0].id);
  res.status(id ? 200 : 201).json(rows[0]);
}
