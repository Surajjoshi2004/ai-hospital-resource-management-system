CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS wards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  floor INTEGER NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity >= 0),
  current_occupancy INTEGER NOT NULL DEFAULT 0 CHECK (current_occupancy >= 0)
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('ADMIN', 'DOCTOR', 'NURSE', 'VIEWER')),
  ward_id UUID REFERENCES wards(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS beds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ward_id UUID NOT NULL REFERENCES wards(id) ON DELETE CASCADE,
  bed_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'cleaning', 'maintenance', 'reserved')),
  patient_id UUID,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (ward_id, bed_number)
);

CREATE TABLE IF NOT EXISTS patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 0),
  gender TEXT NOT NULL,
  diagnosis TEXT NOT NULL,
  bed_id UUID UNIQUE REFERENCES beds(id) ON DELETE SET NULL,
  admitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  doctor_id UUID REFERENCES users(id) ON DELETE SET NULL
);

ALTER TABLE beds
  ADD CONSTRAINT beds_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  ward_id UUID REFERENCES wards(id) ON DELETE SET NULL,
  shift TEXT NOT NULL CHECK (shift IN ('day', 'evening', 'night')),
  status TEXT NOT NULL DEFAULT 'off_duty' CHECK (status IN ('on_duty', 'off_duty', 'break', 'unavailable'))
);

CREATE TABLE IF NOT EXISTS equipment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'assigned', 'maintenance', 'retired')),
  ward_id UUID REFERENCES wards(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  min_threshold INTEGER NOT NULL DEFAULT 0 CHECK (min_threshold >= 0)
);

CREATE TABLE IF NOT EXISTS alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'warning', 'info')),
  message TEXT NOT NULL,
  ward_id UUID REFERENCES wards(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_beds_ward_status ON beds(ward_id, status);
CREATE INDEX IF NOT EXISTS idx_patients_doctor ON patients(doctor_id);
CREATE INDEX IF NOT EXISTS idx_alerts_active ON alerts(resolved_at, severity);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_created ON audit_logs(user_id, created_at DESC);

INSERT INTO wards (name, floor, capacity)
VALUES ('ICU', 3, 12), ('Emergency', 1, 20), ('General A', 2, 30)
ON CONFLICT DO NOTHING;

INSERT INTO beds (ward_id, bed_number)
SELECT w.id, CONCAT(w.name, '-', gs.n)
FROM wards w
JOIN LATERAL generate_series(1, LEAST(w.capacity, 12)) gs(n) ON TRUE
ON CONFLICT DO NOTHING;

INSERT INTO users (name, email, password_hash, role, ward_id)
SELECT 'System Admin', 'admin@hospital.local', '$2a$12$felyGSe6vqPrL0pcQlILJ.xFmvlZpS12FlK1jd5gYElCJlusEXrAm', 'ADMIN', id
FROM wards
WHERE name = 'ICU'
ON CONFLICT (email) DO NOTHING;

INSERT INTO equipment (name, category, status, ward_id, quantity, min_threshold)
SELECT 'Ventilator', 'critical care', 'available', id, 8, 5 FROM wards WHERE name = 'ICU'
ON CONFLICT DO NOTHING;
