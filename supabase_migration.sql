-- Migration to add missing 'amount' column to budgets table
-- Run this in your Supabase SQL Editor

-- First, check if the budgets table exists and create it if it doesn't
CREATE TABLE IF NOT EXISTS budgets (
  id SERIAL PRIMARY KEY,
  category TEXT NOT NULL,
  period TEXT NOT NULL DEFAULT 'monthly',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add the amount column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'budgets' AND column_name = 'amount'
  ) THEN
    ALTER TABLE budgets ADD COLUMN amount DECIMAL(10,2) NOT NULL DEFAULT 0;
  END IF;
END $$;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_budgets_category ON budgets(category);

-- Enable Row Level Security (RLS)
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations for authenticated users
CREATE POLICY IF NOT EXISTS "Allow all operations for authenticated users" ON budgets
  FOR ALL USING (auth.role() = 'authenticated');

-- Migration to add budget status

-- Create a new ENUM type for budget status
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'budget_status') THEN
        CREATE TYPE budget_status AS ENUM ('On Track', 'Over Budget', 'Under Budget');
    END IF;
END
$$;

-- Add the status column to the budgets table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'budgets' AND column_name = 'status'
  ) THEN
    ALTER TABLE budgets ADD COLUMN status budget_status NOT NULL DEFAULT 'On Track';
  END IF;
END $$;