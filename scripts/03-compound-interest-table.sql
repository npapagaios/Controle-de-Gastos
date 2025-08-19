-- Tabela para armazenar cálculos de juros compostos
CREATE TABLE IF NOT EXISTS compound_interest_calculations (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    principal_amount DECIMAL(20,2) NOT NULL, -- Increased from 15,2 to 20,2 for larger amounts
    annual_rate DECIMAL(8,4) NOT NULL, -- Increased from 5,4 to 8,4 to allow rates up to 9999.9999%
    compound_frequency INTEGER NOT NULL DEFAULT 12, -- vezes por ano (12 = mensal, 4 = trimestral, 1 = anual)
    time_years INTEGER NOT NULL,
    monthly_contribution DECIMAL(20,2) DEFAULT 0, -- Increased from 15,2 to 20,2
    calculation_date DATE NOT NULL DEFAULT CURRENT_DATE, -- Added calculation_date field for user-specified calculation date
    final_amount DECIMAL(25,2) NOT NULL, -- Increased from 15,2 to 25,2 for very large compound results
    total_interest DECIMAL(25,2) NOT NULL, -- Increased from 15,2 to 25,2 for very large interest amounts
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_compound_interest_user_id ON compound_interest_calculations(user_id);
CREATE INDEX IF NOT EXISTS idx_compound_interest_created_at ON compound_interest_calculations(created_at);
CREATE INDEX IF NOT EXISTS idx_compound_interest_calculation_date ON compound_interest_calculations(calculation_date); -- Added index for calculation_date for better performance when filtering by date

-- RLS (Row Level Security)
ALTER TABLE compound_interest_calculations ENABLE ROW LEVEL SECURITY;

-- Política para usuários verem apenas seus próprios cálculos
CREATE POLICY "Users can view own calculations" ON compound_interest_calculations
    FOR SELECT USING (auth.uid() = user_id);

-- Política para usuários inserirem seus próprios cálculos
CREATE POLICY "Users can insert own calculations" ON compound_interest_calculations
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Política para usuários atualizarem seus próprios cálculos
CREATE POLICY "Users can update own calculations" ON compound_interest_calculations
    FOR UPDATE USING (auth.uid() = user_id);

-- Política para usuários excluírem seus próprios cálculos
CREATE POLICY "Users can delete own calculations" ON compound_interest_calculations
    FOR DELETE USING (auth.uid() = user_id);
