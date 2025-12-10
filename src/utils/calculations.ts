// src/utils/calculations.ts
import { CriticalityResult } from "./types";

// --- TABLAS DE PENALIZACIÓN (Exactas de la Tesis) ---

// Tabla de Diferencia de Potencia
const getPowerDiffPenalty = (percentage: number): number => {
  if (percentage > 15) return 30;
  if (percentage >= 10) return 20;
  if (percentage >= 5) return 10;
  return 0; 
};

// Tabla de Factor de Carga (Saturación)
function getLoadFactorPenalty(loadFactorPercentage: number): number {
    if (loadFactorPercentage <= 40) return 0;
    if (loadFactorPercentage <= 60) return 5;
    if (loadFactorPercentage <= 75) return 15;
    if (loadFactorPercentage <= 90) return 30;
    if (loadFactorPercentage <= 100) return 40;
    return 60; // >100%
}


// Tabla de Estrés de Voltaje
const getVoltagePenalty = (voltage: number): number => {
  if (voltage > 220 && voltage <= 440) return 10; 
  if (voltage <= 220) return 5;
  return 15; // Caso extremo
};

// Tabla de Estrés de Corriente
const getCurrentPenalty = (current: number): number => {
  if (current > 100) return 15;
  if (current >= 50) return 10;
  if (current >= 0) return 5;
  return 0;
};

// Tabla de Envejecimiento
const getAgingPenalty = (percentageUsed: number): number => {
  if (percentageUsed > 90) return 45;
  if (percentageUsed >= 70) return 30;
  if (percentageUsed >= 40) return 15;
  return 5; // <= 40%
};


// --- FUNCIÓN PRINCIPAL ---

export function calculateCriticality(
  power_kw: number,           
  voltage_v: number,          
  current_a: number,          
  years_of_use: number,       
  useful_life_years: number = 20,
  breakerCapacity: number = 0, 
  max_demand_a: number = 0     
): CriticalityResult {

  // 1. Validaciones básicas
  if (voltage_v > 440) throw new Error("Voltaje excede rango (> 440V).");
  if (current_a > 300) throw new Error("Corriente excede límite (300A).");

  // 2. Diferencia de Potencia (Coherencia)
  const PF = 0.90;
  const theoreticalPower_kw = (voltage_v * current_a * PF) / 1000;
  let powerDiffPercentage = 0;
  if (theoreticalPower_kw > 0) {
    powerDiffPercentage = Math.abs((power_kw - theoreticalPower_kw) / theoreticalPower_kw) * 100;
  }

  // 3. Factor de Carga (CORREGIDO)
  // Fórmula Tesis: FC = Demanda / Capacidad (Adaptado a contexto de circuito)
  let loadFactorPercentage = 0;

  if (breakerCapacity > 0) {
    // Usamos la Demanda Máxima Histórica o la actual si es la primera vez
    const demandToUse = max_demand_a > 0 ? max_demand_a : current_a;
    loadFactorPercentage = (demandToUse / breakerCapacity) * 100;
  } else {
    // Modo Manual (sin breaker): Relación Potencia Real vs Teórica
    if (theoreticalPower_kw > 0) {
      loadFactorPercentage = (power_kw / theoreticalPower_kw) * 100;
    }
  }

  // 4. Vida Útil
  const usefulLifePercentage = (years_of_use / useful_life_years) * 100;

  // 5. Obtener Puntos de Penalización
  const powerPenalty = getPowerDiffPenalty(powerDiffPercentage);
  const loadFactorPenalty = getLoadFactorPenalty(loadFactorPercentage);
  const voltagePenalty = getVoltagePenalty(voltage_v);
  const currentPenalty = getCurrentPenalty(current_a);
  const agingPenalty = getAgingPenalty(usefulLifePercentage);

  // 6. Sumatoria Final
  const initialCriticality = powerPenalty + loadFactorPenalty + voltagePenalty + currentPenalty;
  const finalScore = Math.min(100, initialCriticality + agingPenalty);

  // Nivel de Criticidad
  let level: "Alta" | "Media" | "Baja" = "Baja";
  if (finalScore >= 70) level = "Alta";
  else if (finalScore >= 40) level = "Media";

  return {
    criticalityScore: parseFloat(finalScore.toFixed(2)),
    criticalityLevel: level,
    usefulLifePercentage: parseFloat(usefulLifePercentage.toFixed(2)),
    details: {
      powerPenalty,
      loadFactorPenalty,
      voltagePenalty,
      currentPenalty,
      agingPenalty,
      powerDiffPercentage,
      loadFactorPercentage
    }
  };
}