-- Users table
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Apartments table
CREATE TABLE IF NOT EXISTS apartments (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  image_url TEXT,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Rooms table
CREATE TABLE IF NOT EXISTS rooms (
  id SERIAL PRIMARY KEY,
  apartment_id INTEGER REFERENCES apartments(id) ON DELETE CASCADE,
  room_no TEXT NOT NULL,
  occupant_name TEXT,
  monthly_rent NUMERIC(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Payments table
CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  room_id INTEGER REFERENCES rooms(id) ON DELETE CASCADE,
  month INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
  year INTEGER NOT NULL,
  paid_status BOOLEAN DEFAULT FALSE,
  amount_paid NUMERIC(10, 2) DEFAULT 0,
  payment_method TEXT,
  paid_to TEXT,
  paid_date DATE,
  balance NUMERIC(10, 2) DEFAULT 0,
  previous_month_due NUMERIC(10, 2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(room_id, month, year)
);

-- Revenue overrides table (for manual revenue editing)
CREATE TABLE IF NOT EXISTS revenue_overrides (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  override_type TEXT NOT NULL CHECK (override_type IN ('daily', 'monthly')),
  override_date DATE,
  month INTEGER CHECK (month >= 1 AND month <= 12),
  year INTEGER,
  revenue_amount NUMERIC(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Unique constraint for daily revenue (by date)
CREATE UNIQUE INDEX IF NOT EXISTS idx_revenue_overrides_daily 
ON revenue_overrides(user_id, override_type, override_date) 
WHERE override_type = 'daily' AND override_date IS NOT NULL;

-- Unique constraint for monthly revenue (by month/year)
CREATE UNIQUE INDEX IF NOT EXISTS idx_revenue_overrides_monthly 
ON revenue_overrides(user_id, override_type, month, year) 
WHERE override_type = 'monthly' AND month IS NOT NULL AND year IS NOT NULL;

-- Payment transactions table (stores individual payment entries)
CREATE TABLE IF NOT EXISTS payment_transactions (
  id SERIAL PRIMARY KEY,
  payment_id INTEGER REFERENCES payments(id) ON DELETE CASCADE,
  room_id INTEGER REFERENCES rooms(id) ON DELETE CASCADE,
  amount_paid NUMERIC(10, 2) NOT NULL,
  payment_method TEXT NOT NULL,
  paid_to TEXT NOT NULL,
  paid_date DATE NOT NULL,
  balance_before NUMERIC(10, 2),
  balance_after NUMERIC(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Audit log table (tracks all changes to payments and rooms)
CREATE TABLE IF NOT EXISTS audit_log (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('payment', 'room', 'previous_due')),
  entity_id INTEGER NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('create', 'update', 'delete', 'payment', 'edit_previous_due', 'edit_monthly_rent')),
  field_name TEXT,
  old_value TEXT,
  new_value TEXT,
  description TEXT,
  month INTEGER CHECK (month >= 1 AND month <= 12),
  year INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_payments_room_id ON payments(room_id);
CREATE INDEX IF NOT EXISTS idx_payments_month_year ON payments(month, year);
CREATE INDEX IF NOT EXISTS idx_payments_paid_date ON payments(paid_date);
CREATE INDEX IF NOT EXISTS idx_rooms_apartment_id ON rooms(apartment_id);
CREATE INDEX IF NOT EXISTS idx_apartments_user_id ON apartments(user_id);
CREATE INDEX IF NOT EXISTS idx_revenue_overrides_user_id ON revenue_overrides(user_id);
CREATE INDEX IF NOT EXISTS idx_revenue_overrides_type_date ON revenue_overrides(override_type, override_date, month, year);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_payment_id ON payment_transactions(payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_room_id ON payment_transactions(room_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_paid_date ON payment_transactions(paid_date);
CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_entity ON audit_log(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_month_year ON audit_log(month, year);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log(created_at);

