import { query } from '../config/db.js';
import { emitEvent } from './socketService.js';
import { alertsFiredTotal } from '../server.js';

export async function createAlert({ type, severity, message, ward_id = null }) {
  const { rows } = await query(
    'INSERT INTO alerts (type, severity, message, ward_id) VALUES ($1,$2,$3,$4) RETURNING *',
    [type, severity, message, ward_id]
  );
  alertsFiredTotal.inc({ severity, type });
  emitEvent('alert:new', rows[0]);
  return rows[0];
}

export async function evaluateWardAlerts(wardId) {
  const { rows } = await query('SELECT * FROM wards WHERE id=$1', [wardId]);
  const ward = rows[0];
  if (!ward || ward.capacity === 0) return;
  const pct = (Number(ward.current_occupancy) / Number(ward.capacity)) * 100;
  if (pct > 95) await createAlert({ type: 'occupancy', severity: 'critical', message: `${ward.name} occupancy is above 95%`, ward_id: ward.id });
  else if (pct > 85) await createAlert({ type: 'occupancy', severity: 'warning', message: `${ward.name} occupancy is above 85%`, ward_id: ward.id });

  const staff = await query("SELECT COUNT(*)::int AS count FROM staff WHERE ward_id=$1 AND status='on_duty'", [ward.id]);
  const patients = await query(
    'SELECT COUNT(*)::int AS count FROM patients p JOIN beds b ON b.id=p.bed_id WHERE b.ward_id=$1',
    [ward.id]
  );
  if (patients.rows[0].count > 0 && staff.rows[0].count / patients.rows[0].count < 0.2) {
    await createAlert({ type: 'staffing', severity: 'warning', message: `${ward.name} staff-to-patient ratio below 1:5`, ward_id: ward.id });
  }
}

export async function evaluateEquipmentAlerts(equipmentId) {
  const { rows } = await query('SELECT * FROM equipment WHERE id=$1', [equipmentId]);
  const item = rows[0];
  if (item && item.quantity < item.min_threshold) {
    await createAlert({ type: 'equipment', severity: 'warning', message: `${item.name} is below minimum threshold`, ward_id: item.ward_id });
  }
}
