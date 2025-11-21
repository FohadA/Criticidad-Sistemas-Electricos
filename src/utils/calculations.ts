export interface CriticalityResult {
  criticalityScore: number;
  criticalityLevel: "Alta" | "Media" | "Baja";
  usefulLifePercentage: number;
}

export interface FailurePrediction {
  failureProbability: number;
  causes: string[];
  reasons: string[];
  recommendation: string;
}

export function calculateCriticality(
  power_kw: number,
  voltage_v: number,
  current_a: number,
  years_of_use: number,
  useful_life_years: number = 20
): CriticalityResult {

  if (voltage_v > 440) {
    throw new Error("El voltaje excede el rango permitido para sistemas de baja tensión (< 440V).");
  }
  if (current_a < 1 || current_a > 300) {
    throw new Error("La corriente debe estar entre 1A y 300A para sistemas de baja tensión.");
  }
  if (power_kw < 0.1 || power_kw > 200) {
    throw new Error("La potencia debe estar entre 0.1 y 200 kW para sistemas de baja tensión.");
  }

  const theoreticalPower = (voltage_v * current_a) / 1000;
  const powerDifference = Math.abs(power_kw - theoreticalPower);
  const powerDifferencePercentage = (powerDifference / theoreticalPower) * 100;

  const loadFactor = (power_kw * 1000) / (voltage_v * current_a);

  let criticalityScore = 0;

  if (powerDifferencePercentage > 15) criticalityScore += 30;
  else if (powerDifferencePercentage > 10) criticalityScore += 20;
  else if (powerDifferencePercentage > 5) criticalityScore += 10;

  if (loadFactor > 0.9) criticalityScore += 40;
  else if (loadFactor > 0.75) criticalityScore += 25;
  else if (loadFactor > 0.6) criticalityScore += 15;

  const voltageStress = voltage_v > 440 ? 15 : voltage_v > 220 ? 10 : 5;
  const currentStress = current_a > 100 ? 15 : current_a > 50 ? 10 : 5;

  criticalityScore += voltageStress + currentStress;

  const usefulLifePercentage = (years_of_use / useful_life_years) * 100;

  let agingScore = 0;

  if (usefulLifePercentage <= 40) agingScore = 5;
  else if (usefulLifePercentage <= 70) agingScore = 15;
  else if (usefulLifePercentage <= 90) agingScore = 30;
  else agingScore = 45;

  const finalScore = Math.min(100, criticalityScore + agingScore);

  let criticalityLevel: "Alta" | "Media" | "Baja" = "Baja";
  if (finalScore >= 70) criticalityLevel = "Alta";
  else if (finalScore >= 40) criticalityLevel = "Media";

  return {
    criticalityScore: finalScore,
    criticalityLevel,
    usefulLifePercentage
  };
}

export function predictFailure(systems: any[]): FailurePrediction {
  const lastSystem = systems[systems.length - 1];

  const { power_kw, voltage_v, current_a, criticality_score } = lastSystem;

  // ---------------------------
  // BASE DE CÁLCULO
  // ---------------------------
  const baseProb =
    criticality_score * 0.55 +
    (current_a / 300) * 20 + 
    (power_kw / 200) * 10;

  const failureProbability = Math.min(100, baseProb);

  // ---------------------------
  // CAUSAS DETALLADAS
  // ---------------------------
  const causes: string[] = [];

  if (criticality_score > 70) {
    causes.push("El sistema presenta una criticidad elevada debido a sobrecarga eléctrica o capacidad insuficiente.");
  }
  if (current_a > (power_kw * 1000) / voltage_v) {
    causes.push("La corriente medida es superior a la esperada según potencia y voltaje, indicio de mal dimensionamiento o deterioro.");
  }
  if (criticality_score < 40 && failureProbability > 50) {
    causes.push("Existe un desbalance entre criticidad baja y probabilidad alta, posiblemente por envejecimiento o conexiones defectuosas.");
  }
  if (power_kw > 100) {
    causes.push("La potencia instalada es elevada para un sistema de baja tensión, aumentando la carga térmica.");
  }
  if (voltage_v < 200) {
    causes.push("El voltaje es bajo para la potencia medida, lo cual incrementa la corriente y el calentamiento de conductores.");
  }

  if (causes.length === 0) {
    causes.push("Parámetros dentro de rangos normales, pero existen patrones que sugieren riesgo moderado.");
  }

  // ---------------------------
  // RAZONES DEL POR QUÉ SE OBTUVO ESE VALOR
  // ---------------------------
  const reasons: string[] = [
    `La criticidad del sistema contribuye con ${(
      criticality_score * 0.55
    ).toFixed(1)}% del riesgo.`,
    `El nivel de corriente (${current_a} A) representa un ${(
      (current_a / 300) * 20
    ).toFixed(1)}% adicional del riesgo estimado.`,
    `La relación potencia/voltaje aporta ${(power_kw / 200 * 10).toFixed(
      1
    )}% al riesgo final.`
  ];

  // ---------------------------
  // RECOMENDACIONES
  // ---------------------------
  let recommendation = "";

  if (failureProbability >= 80) {
    recommendation =
      "Revisión urgente. Se recomienda inspección termográfica, verificación de aprietes, revisión de protecciones y análisis de carga. Es posible que el sistema esté operando por encima de su capacidad de diseño.";
  } else if (failureProbability >= 60) {
    recommendation =
      "Programar mantenimiento preventivo. Revisa conexiones, protecciones mecánicas y posibles sobrecargas en circuitos específicos.";
  } else if (failureProbability >= 40) {
    recommendation =
      "Monitoreo regular. El sistema está dentro de parámetros aceptables, pero se recomienda verificar el estado físico de los conductores y las condiciones ambientales.";
  } else {
    recommendation =
      "Riesgo bajo. Mantener rutina de mantenimiento anual y verificar que el sistema no opere cerca de los límites de carga.";
  }

  return {
    failureProbability,
    causes,
    reasons,
    recommendation
  };
}
