import { query, withTransaction } from '../config/db.js';
import { ApiError } from '../middleware/errorHandler.js';
import { assignBed } from './bed.js';
import { evaluateWardAlerts } from '../services/alertService.js';
import { invalidateCache } from '../services/redisService.js';
import { emitEvent } from '../services/socketService.js';

export async function listPatients(req, res) {
  const params = [];
  let where = '';
  if (req.user.role === 'DOCTOR') {
    params.push(req.user.sub);
    where = 'WHERE p.doctor_id=$1';
  }
  const { rows } = await query(`SELECT p.*, b.bed_number, w.name AS ward_name FROM patients p LEFT JOIN beds b ON b.id=p.bed_id LEFT JOIN wards w ON w.id=b.ward_id ${where} ORDER BY p.admitted_at DESC`, params);
  res.json(rows);
}

export async function admitPatient(req, res) {
  const result = await assignBed({ ...req.body, doctor_id: req.body.doctor_id || req.user.sub }, req.body.bed_id);
  await invalidateCache('cache:beds');
  emitEvent('patient:admitted', result.patient);
  emitEvent('bed:updated', { id: req.body.bed_id, status: 'occupied' });
  await evaluateWardAlerts(result.ward_id);
  res.status(201).json(result.patient);
}

export async function dischargePatient(req, res) {
  const { id } = req.params;
  const result = await withTransaction(async (client) => {
    const patientResult = await client.query('SELECT p.*, b.ward_id FROM patients p LEFT JOIN beds b ON b.id=p.bed_id WHERE p.id=$1', [id]);
    const patient = patientResult.rows[0];
    if (!patient) throw new ApiError(404, 'Patient not found');
    await client.query("UPDATE beds SET status='cleaning', patient_id=NULL,last_updated=NOW() WHERE id=$1", [patient.bed_id]);
    await client.query('DELETE FROM patients WHERE id=$1', [id]);
    await client.query('UPDATE wards SET current_occupancy=GREATEST(current_occupancy-1,0) WHERE id=$1', [patient.ward_id]);
    return patient;
  });
  await invalidateCache('cache:beds');
  emitEvent('patient:discharged', result);
  emitEvent('bed:updated', { id: result.bed_id, status: 'cleaning' });
  res.status(204).end();
}
