import request from 'supertest';
import crypto from 'crypto';
import { newDb } from 'pg-mem';
import Redis from 'ioredis-mock';
import { beforeAll, expect, it, jest } from '@jest/globals';

jest.unstable_mockModule('ioredis', () => ({ default: Redis }));
process.env.NODE_ENV = 'test';

const db = newDb();
db.public.registerFunction({ name: 'gen_random_uuid', returns: 'uuid', implementation: () => crypto.randomUUID() });
const pg = db.adapters.createPg();
jest.unstable_mockModule('pg', () => ({ default: pg }));

const { app } = await import('../src/server.js');
const { query } = await import('../src/config/db.js');

beforeAll(async () => {
  await query(`
    CREATE TABLE wards (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text, floor int, capacity int, current_occupancy int default 0);
    CREATE TABLE users (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text, email text unique, password_hash text, role text, ward_id uuid);
    CREATE TABLE beds (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), ward_id uuid, bed_number text, status text default 'available', patient_id uuid, last_updated timestamptz default now());
    CREATE TABLE patients (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text, age int, gender text, diagnosis text, bed_id uuid, admitted_at timestamptz default now(), doctor_id uuid);
    CREATE TABLE staff (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, role text, ward_id uuid, shift text, status text);
    CREATE TABLE equipment (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text, category text, status text, ward_id uuid, quantity int, min_threshold int);
    CREATE TABLE alerts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), type text, severity text, message text, ward_id uuid, resolved_at timestamptz, created_at timestamptz default now());
    CREATE TABLE audit_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, action text, entity text, entity_id uuid, metadata jsonb, created_at timestamptz default now());
  `);
});

async function seedAndLogin() {
  for (const table of ['audit_logs', 'alerts', 'equipment', 'staff', 'patients', 'beds', 'users', 'wards']) {
    await query(`DELETE FROM ${table}`);
  }
  const ward = await query("INSERT INTO wards (name,floor,capacity) VALUES ('ICU',3,10) RETURNING id");
  const bed = await query('INSERT INTO beds (ward_id,bed_number) VALUES ($1,$2) RETURNING id', [ward.rows[0].id, 'ICU-1']);
  await request(app).post('/api/auth/register').send({ name: 'Admin', email: 'admin@test.dev', password: 'secret123', role: 'ADMIN', ward_id: ward.rows[0].id });
  const login = await request(app).post('/api/auth/login').send({ email: 'admin@test.dev', password: 'secret123' });
  return { token: login.body.accessToken, wardId: ward.rows[0].id, bedId: bed.rows[0].id };
}

it('lists beds and admits a patient with distributed-lock guarded assignment', async () => {
  const { token, bedId } = await seedAndLogin();
  await request(app).get('/api/beds').set('Authorization', `Bearer ${token}`).expect(200);
  await request(app)
    .post('/api/patients')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Patient One', age: 47, gender: 'female', diagnosis: 'Observation', bed_id: bedId })
    .expect(201);
  const beds = await request(app).get('/api/beds').set('Authorization', `Bearer ${token}`).expect(200);
  expect(beds.body[0].status).toBe('occupied');
});

it('updates staff, equipment, alerts, analytics, and reports', async () => {
  const { token, wardId } = await seedAndLogin();
  await request(app).post('/api/staff').set('Authorization', `Bearer ${token}`).send({ role: 'NURSE', ward_id: wardId, shift: 'day', status: 'on_duty' }).expect(201);
  await request(app).post('/api/equipment').set('Authorization', `Bearer ${token}`).send({ name: 'Ventilator', category: 'critical', status: 'available', ward_id: wardId, quantity: 1, min_threshold: 3 }).expect(201);
  await request(app).get('/api/alerts').set('Authorization', `Bearer ${token}`).expect(200);
  await request(app).get('/api/analytics/dashboard').set('Authorization', `Bearer ${token}`).expect(200);
  await request(app).get('/api/reports/beds?format=pdf').set('Authorization', `Bearer ${token}`).expect(200);
  await request(app).get('/api/reports/staff?format=xlsx').set('Authorization', `Bearer ${token}`).expect(200);
});
