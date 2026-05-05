import request from 'supertest';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { newDb } from 'pg-mem';
import Redis from 'ioredis-mock';
import { beforeAll, beforeEach, expect, it, jest } from '@jest/globals';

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

beforeEach(async () => {
  for (const table of ['audit_logs', 'alerts', 'equipment', 'staff', 'patients', 'beds', 'users', 'wards']) {
    await query(`DELETE FROM ${table}`);
  }
});

it('registers and logs in with access and refresh tokens', async () => {
  await request(app).post('/api/auth/register').send({ name: 'Admin', email: 'admin@test.dev', password: 'secret123', role: 'ADMIN' }).expect(201);
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@test.dev', password: 'secret123' }).expect(200);
  expect(res.body.accessToken).toBeTruthy();
  expect(res.body.refreshToken).toBeTruthy();
});

it('rejects invalid login', async () => {
  const hash = await bcrypt.hash('right', 4);
  await query("INSERT INTO users (name,email,password_hash,role) VALUES ('Nurse','n@test.dev',$1,'NURSE')", [hash]);
  await request(app).post('/api/auth/login').send({ email: 'n@test.dev', password: 'wrong' }).expect(401);
});
