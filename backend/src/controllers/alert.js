import { query } from '../config/db.js';
import { emitEvent } from '../services/socketService.js';

export async function listAlerts(_req, res) {
  const { rows } = await query('SELECT a.*, w.name AS ward_name FROM alerts a LEFT JOIN wards w ON w.id=a.ward_id ORDER BY a.created_at DESC LIMIT 100');
  res.json(rows);
}

export async function resolveAlert(req, res) {
  const { rows } = await query('UPDATE alerts SET resolved_at=NOW() WHERE id=$1 RETURNING *', [req.params.id]);
  emitEvent('alert:resolved', rows[0]);
  res.json(rows[0]);
}
