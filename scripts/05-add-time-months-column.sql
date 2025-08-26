-- Migration: Add time_months column to compound_interest_calculations table
-- Run this script to add the new period-months field

-- Add the new time_months column
ALTER TABLE compound_interest_calculations 
ADD COLUMN IF NOT EXISTS time_months INTEGER DEFAULT 0;

-- Add a comment to explain the column
COMMENT ON COLUMN compound_interest_calculations.time_months IS 'Additional months for the investment period (0-11)';

-- Optional: Update existing records to extract months from time_years
-- This will convert decimal years to whole years + months
-- For example: 2.5 years becomes 2 years and 6 months
UPDATE compound_interest_calculations 
SET time_months = ROUND((time_years - FLOOR(time_years)) * 12)
WHERE time_months = 0 AND (time_years - FLOOR(time_years)) > 0;

-- Update time_years to be whole years only for existing records
UPDATE compound_interest_calculations 
SET time_years = FLOOR(time_years)
WHERE (time_years - FLOOR(time_years)) > 0;

-- Add a check constraint to ensure months are between 0-11
ALTER TABLE compound_interest_calculations 
ADD CONSTRAINT check_time_months_range 
CHECK (time_months >= 0 AND time_months <= 11);

-- Create an index for better performance when querying by time periods
CREATE INDEX IF NOT EXISTS idx_compound_interest_time_period 
ON compound_interest_calculations(time_years, time_months);