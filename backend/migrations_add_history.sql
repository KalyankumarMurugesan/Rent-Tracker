-- Migration: Add payment_transactions and audit_log tables
-- Run this migration to add transaction history and audit logging functionality
-- Execute: psql -d rentdb -f migrations_add_history.sql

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
CREATE INDEX IF NOT EXISTS idx_payment_transactions_payment_id ON payment_transactions(payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_room_id ON payment_transactions(room_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_paid_date ON payment_transactions(paid_date);
CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_entity ON audit_log(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_month_year ON audit_log(month, year);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log(created_at);

