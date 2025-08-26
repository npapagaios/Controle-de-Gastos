import { createClient } from "@supabase/supabase-js"

const supabaseUrl = "https://ljbjclgxhvcadushoidy.supabase.co"
const supabaseKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxqYmpjbGd4aHZjYWR1c2hvaWR5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1NTE3MDI4NSwiZXhwIjoyMDcwNzQ2Mjg1fQ.68WMPx2jwQOI0Xy01kxqfxh78oqkfJDIWUVIwFPguQM"

export const supabase = createClient(supabaseUrl, supabaseKey)

// Database types
export interface Category {
  id: number
  name: string
  color: string
  created_at?: string
}

export interface Expense {
  id: number
  description: string
  amount: number
  category: string
  type: "expense" | "income"
  date: string
}

export interface Budget {
  id?: number
  category: string
  amount: number
  period: string
  created_at?: string
}

export interface BudgetScenario {
  id: number
  name: string
  description?: string
  timeframe: string
  created_at?: string
}

export interface SimulatedExpense {
  id: number
  scenario_id: number
  description: string
  amount: number
  category: string
  frequency: "daily" | "weekly" | "monthly" | "yearly"
  created_at?: string
}
