import QRCode from 'qrcode';
import { query, withTransaction } from '../config/db.js';
import { ApiError } from '../middleware/errorHandler.js';
import { evaluateWardAlerts } from '../services/alertService.js';
import { cacheGet, cacheSet, invalidateCache, withLock } from '../services/redisService.js';
import { emitEvent } from '../services/socketService.js';

export async function listBeds(_req, res) {
  const cached = await cacheGet('cache:beds');
  if (cached) return res.json(cached);
  const { rows } = await query('SELECT b.*, w.name AS ward_name, w.floor FROM beds b JOIN wards w ON w.id=b.ward_id ORDER BY w.floor, w.name, b.bed_number');
  await cacheSet('cache:beds', rows);
  res.json(rows);
}

export async function updateBed(req, res) {
  const { id } = req.params;
  const { status } = req.body;
  const { rows } = await query('UPDATE beds SET status=$1,last_updated=NOW() WHERE id=$2 RETURNING *', [status, id]);
  if (!rows[0]) throw new ApiError(404, 'Bed not found');
  await invalidateCache('cache:beds');
  emitEvent('bed:updated', rows[0]);
  await evaluateWardAlerts(rows[0].ward_id);
  res.json(rows[0]);
}

export async function assignBed(patient, bedId) {
  return withLock(`bed:${bedId}`, 5000, () =>
    withTransaction(async (client) => {
      const bedResult = await client.query("SELECT * FROM beds WHERE id=$1 AND status <> 'occupied' FOR UPDATE", [bedId]);
      const bed = bedResult.rows[0];
      if (!bed) throw new ApiError(409, 'Bed is unavailable');
      const patientResult = await client.query(
        'INSERT INTO patients (name,age,gender,diagnosis,bed_id,doctor_id) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
        [patient.name, patient.age, patient.gender, patient.diagnosis, bedId, patient.doctor_id]
      );
      await client.query("UPDATE beds SET status='occupied', patient_id=$1,last_updated=NOW() WHERE id=$2", [patientResult.rows[0].id, bedId]);
      await client.query('UPDATE wards SET current_occupancy=current_occupancy+1 WHERE id=$1', [bed.ward_id]);
      return { patient: patientResult.rows[0], ward_id: bed.ward_id };
    })
  );
}

export async function bedQr(req, res) {
  const url = `${req.protocol}://${req.get('host')}/bed/${req.params.id}`;
  const dataUrl = await QRCode.toDataURL(url);
  res.json({ url, qr: dataUrl });
}
