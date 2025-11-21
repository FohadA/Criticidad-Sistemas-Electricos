// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface ElectricalSystem {
  id: string;
  power_kw: number;
  voltage_v: number;
  current_a: number;
  criticality_level: string;
  criticality_score: number;
  years_of_use: number;
  useful_life_years: number;
  useful_life_percentage: number;
  failure_probability: number | null;
  recommendation: string | null;
  created_at: string;
}
