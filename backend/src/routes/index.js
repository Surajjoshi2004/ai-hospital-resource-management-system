import { Router } from 'express';
import * as auth from '../controllers/auth.js';
import * as beds from '../controllers/bed.js';
import * as patients from '../controllers/patient.js';
import * as staff from '../controllers/staff.js';
import * as equipment from '../controllers/equipment.js';
import * as alerts from '../controllers/alert.js';
import * as analytics from '../controllers/analytics.js';
import { bedsPdfReport, staffXlsxReport } from '../services/reportService.js';
import { assertWritable, permit, requireAuth } from '../middleware/auth.js';
import { query } from '../config/db.js';

const router = Router();

router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.post('/auth/refresh', auth.refresh);
router.post('/auth/logout', requireAuth, auth.logout);
router.get('/auth/me', requireAuth, auth.me);
router.put('/auth/theme', requireAuth, auth.updateTheme);

router.use(requireAuth);
router.use((req, res, next) => {
  res.on('finish', async () => {
    if (req.method !== 'GET' && res.statusCode < 400) {
      await query('INSERT INTO audit_logs (user_id,action,entity,entity_id,metadata) VALUES ($1,$2,$3,$4,$5)', [
        req.user.sub,
        req.method,
        req.path.split('/')[1] || 'api',
        req.params?.id || null,
        { path: req.path, body: req.body }
      ]).catch(() => {});
    }
  });
  next();
});
router.get('/beds', beds.listBeds);
router.patch('/beds/:id', permit('ADMIN', 'NURSE'), beds.updateBed);
router.get('/beds/:id/qr', beds.bedQr);
router.get('/patients', patients.listPatients);
router.post('/patients', permit('ADMIN', 'DOCTOR', 'NURSE'), patients.admitPatient);
router.delete('/patients/:id', permit('ADMIN', 'DOCTOR', 'NURSE'), patients.dischargePatient);
router.get('/staff', staff.listStaff);
router.post('/staff', permit('ADMIN'), staff.upsertStaff);
router.put('/staff/:id', permit('ADMIN', 'NURSE'), staff.upsertStaff);
router.get('/equipment', equipment.listEquipment);
router.post('/equipment', permit('ADMIN', 'NURSE'), equipment.upsertEquipment);
router.put('/equipment/:id', permit('ADMIN', 'NURSE'), equipment.upsertEquipment);
router.get('/alerts', alerts.listAlerts);
router.patch('/alerts/:id/resolve', permit('ADMIN', 'NURSE'), alerts.resolveAlert);
router.get('/analytics/dashboard', analytics.dashboardStats);
router.get('/reports/beds', permit('ADMIN'), (req, res) => bedsPdfReport(res, req.query));
router.get('/reports/staff', permit('ADMIN'), (_req, res) => staffXlsxReport(res));
router.get('/audit-logs', permit('ADMIN'), async (_req, res) => {
  const { rows } = await query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200');
  res.json(rows);
});

router.use(assertWritable);

export default router;
