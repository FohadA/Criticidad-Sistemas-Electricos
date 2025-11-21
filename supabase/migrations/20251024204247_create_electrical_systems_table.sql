/*
  # Create Electrical Systems Table

  1. New Tables
    - `electrical_systems`
      - `id` (uuid, primary key) - Unique identifier for each system
      - `power_kw` (numeric) - Power in kilowatts
      - `voltage_v` (numeric) - Voltage in volts
      - `current_a` (numeric) - Current in amperes
      - `criticality_level` (text) - Calculated criticality level (Baja/Media/Alta)
      - `criticality_score` (numeric) - Numerical criticality score (0-100)
      - `useful_life_percentage` (numeric) - Estimated useful life percentage
      - `failure_probability` (numeric, nullable) - Predicted failure probability from ML model
      - `recommendation` (text, nullable) - System recommendation
      - `created_at` (timestamptz) - Record creation timestamp

  2. Security
    - Enable RLS on `electrical_systems` table
    - Add policy for public read access (viewing systems)
    - Add policy for public insert access (adding new systems)
*/

CREATE TABLE IF NOT EXISTS electrical_systems (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  power_kw numeric NOT NULL,
  voltage_v numeric NOT NULL,
  current_a numeric NOT NULL,
  criticality_level text NOT NULL,
  criticality_score numeric NOT NULL,
  useful_life_percentage numeric NOT NULL,
  failure_probability numeric,
  recommendation text,
  years_of_use numeric NOT NULL,
  useful_life_years numeric NOT NULL DEFAULT 20,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE electrical_systems ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view electrical systems"
  ON electrical_systems FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert electrical systems"
  ON electrical_systems FOR INSERT
  WITH CHECK (true);