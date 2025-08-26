-- Fix budgets table structure
-- Run this script if you're getting "column budgets.id does not exist" error

-- Drop the existing budgets table if it exists without proper structure
DROP TABLE IF EXISTS budgets CASCADE;

-- Recreate budgets table with proper structure
CREATE TABLE budgets (
  id SERIAL PRIMARY KEY,
  category VARCHAR(100) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  period VARCHAR(20) DEFAULT 'monthly',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations
CREATE POLICY "Allow all operations on budgets" ON budgets FOR ALL USING (true);

-- Insert some example budgets (optional)
-- You can uncomment these lines if you want some sample data
-- INSERT INTO budgets (category, amount, period) VALUES
--   ('Cartão', 1000.00, 'monthly'),
--   ('Alimentação', 800.00, 'monthly'),
--   ('Transporte', 300.00, 'monthly'),
--   ('Lazer', 200.00, 'monthly');