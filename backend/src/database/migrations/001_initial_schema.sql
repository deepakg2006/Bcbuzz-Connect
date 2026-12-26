-- BCBUZZ Connect - Initial PostgreSQL Schema
-- Plain SQL migration using pg. Requires PostgreSQL 14+.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- 1. Roles
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(30) NOT NULL UNIQUE CHECK (name IN ('customer', 'host', 'admin')),
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id INTEGER NOT NULL REFERENCES roles(id),
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  phone VARCHAR(40),
  company VARCHAR(150),
  job_title VARCHAR(120),
  timezone VARCHAR(80) NOT NULL DEFAULT 'UTC',
  bio TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role_id ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 3. Products (Three company products)
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  tagline VARCHAR(255),
  description TEXT NOT NULL,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  default_duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (default_duration_minutes >= 15 AND default_duration_minutes <= 240),
  buffer_minutes INTEGER NOT NULL DEFAULT 10 CHECK (buffer_minutes >= 0 AND buffer_minutes <= 120),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active, display_order);

-- 4. Host-Product assignments
CREATE TABLE IF NOT EXISTS host_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_host_product UNIQUE (host_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_host_products_host ON host_products(host_id);
CREATE INDEX IF NOT EXISTS idx_host_products_product ON host_products(product_id);

-- 5. Host Weekly Availability
CREATE TABLE IF NOT EXISTS host_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_availability_time CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_host_availability_host_day ON host_availability(host_id, day_of_week);

-- 6. Availability Exceptions (Blocked dates or custom hours)
CREATE TABLE IF NOT EXISTS availability_exceptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exception_date DATE NOT NULL,
  is_unavailable BOOLEAN NOT NULL DEFAULT TRUE,
  start_time TIME,
  end_time TIME,
  reason VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_host_exception_date UNIQUE (host_id, exception_date),
  CONSTRAINT chk_exception_times CHECK (
    is_unavailable = TRUE OR (start_time IS NOT NULL AND end_time IS NOT NULL AND end_time > start_time)
  )
);

CREATE INDEX IF NOT EXISTS idx_availability_exceptions_host_date ON availability_exceptions(host_id, exception_date);

-- 7. Bookings
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code VARCHAR(20) NOT NULL UNIQUE,
  product_id UUID NOT NULL REFERENCES products(id),
  host_id UUID NOT NULL REFERENCES users(id),
  customer_id UUID NOT NULL REFERENCES users(id),
  customer_name VARCHAR(120) NOT NULL,
  customer_email VARCHAR(255) NOT NULL,
  customer_company VARCHAR(150),
  customer_phone VARCHAR(40),
  notes TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes >= 5 AND duration_minutes <= 360),
  buffer_minutes INTEGER NOT NULL DEFAULT 10 CHECK (buffer_minutes >= 0 AND buffer_minutes <= 120),
  timezone VARCHAR(80) NOT NULL DEFAULT 'UTC',
  status VARCHAR(30) NOT NULL DEFAULT 'confirmed' CHECK (
    status IN ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show')
  ),
  cancellation_reason TEXT,
  cancelled_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_booking_time_range CHECK (end_time > start_time)
);

-- Exclusion constraint prevents double bookings / overlapping active meetings for the same host at the DB level
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'excl_host_booking_overlap'
  ) THEN
    ALTER TABLE bookings
      ADD CONSTRAINT excl_host_booking_overlap
      EXCLUDE USING gist (
        host_id WITH =,
        tstzrange(start_time, end_time, '[)') WITH &&
      )
      WHERE (status IN ('pending', 'confirmed', 'in_progress'));
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_bookings_host_start ON bookings(host_id, start_time);
CREATE INDEX IF NOT EXISTS idx_bookings_customer_start ON bookings(customer_id, start_time);
CREATE INDEX IF NOT EXISTS idx_bookings_product_id ON bookings(product_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);

-- 8. Meeting Details (Provider link & metadata)
CREATE TABLE IF NOT EXISTS meeting_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  provider VARCHAR(30) NOT NULL CHECK (provider IN ('mock', 'google_meet', 'zoom', 'teams')),
  external_meeting_id VARCHAR(255),
  join_url TEXT NOT NULL,
  host_url TEXT,
  passcode VARCHAR(60),
  is_mock BOOLEAN NOT NULL DEFAULT TRUE,
  provider_status VARCHAR(30) NOT NULL DEFAULT 'ready' CHECK (provider_status IN ('ready', 'failed', 'pending')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  actual_started_at TIMESTAMPTZ,
  actual_ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_email VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (
    type IN (
      'booking_confirmed',
      'booking_cancelled',
      'booking_rescheduled',
      'meeting_extended',
      'meeting_reduced',
      'meeting_started',
      'meeting_ended',
      'meeting_reminder'
    )
  ),
  subject VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  channel VARCHAR(20) NOT NULL DEFAULT 'email' CHECK (channel IN ('email', 'in_app')),
  delivery_mode VARCHAR(20) NOT NULL DEFAULT 'log' CHECK (delivery_mode IN ('smtp', 'log', 'in_app')),
  status VARCHAR(20) NOT NULL DEFAULT 'logged' CHECK (status IN ('sent', 'logged', 'failed', 'pending')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  error_message TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_booking ON notifications(booking_id);

-- 10. Meeting Activity Logs (Audit trail for host & customer actions)
CREATE TABLE IF NOT EXISTS meeting_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(60) NOT NULL,
  description TEXT NOT NULL,
  previous_state JSONB,
  new_state JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_booking ON meeting_activity_logs(booking_id, created_at DESC);

-- 11. System Settings
CREATE TABLE IF NOT EXISTS system_settings (
  key VARCHAR(100) PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
