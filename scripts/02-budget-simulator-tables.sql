-- Budget Simulator Database Tables
-- Run this in your Supabase SQL Editor

-- Create budget_scenarios table
CREATE TABLE IF NOT EXISTS budget_scenarios (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  timeframe VARCHAR(20) DEFAULT 'monthly',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create simulated_expenses table
CREATE TABLE IF NOT EXISTS simulated_expenses (
  id BIGSERIAL PRIMARY KEY,
  scenario_id BIGINT REFERENCES budget_scenarios(id) ON DELETE CASCADE,
  description VARCHAR(255) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  category VARCHAR(100) NOT NULL,
  frequency VARCHAR(20) NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'yearly')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert a default scenario
INSERT INTO budget_scenarios (name, description, timeframe) VALUES
  ('Scenario Base', 'Simulazione delle spese mensili standard', 'monthly')
ON CONFLICT DO NOTHING;

-- Enable Row Level Security
ALTER TABLE budget_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulated_expenses ENABLE ROW LEVEL SECURITY;

-- Create policies to allow all operations
CREATE POLICY "Allow all operations on budget_scenarios" ON budget_scenarios FOR ALL USING (true);
CREATE POLICY "Allow all operations on simulated_expenses" ON simulated_expenses FOR ALL USING (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_simulated_expenses_scenario_id ON simulated_expenses(scenario_id);
CREATE INDEX IF NOT EXISTS idx_simulated_expenses_category ON simulated_expenses(category);
