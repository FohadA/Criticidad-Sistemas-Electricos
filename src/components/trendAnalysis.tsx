import { SmartCircuit } from "../utils/types";



export function analyzeCircuitTrend(circuit: SmartCircuit) {
  const logs = circuit.logs;
  
  // 1. Si no hay suficientes datos
  if (logs.length < 2) {
    return {
      probability: 0,
      trend: 'stable',
      message: "Faltan datos para calcular una tendencia. Registra más mediciones."
    };
  }

  // Ordenar logs por fecha
  const sortedLogs = [...logs].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const lastLog = sortedLogs[sortedLogs.length - 1];
  const prevLog = sortedLogs[sortedLogs.length - 2];

  // 2. Cálculo de ocupación actual
  const loadPercentage = (lastLog.load_amps / circuit.breaker_capacity) * 100;
  
  // 3. Detección de Tendencia (Regresión lineal simplificada)
  // Comparamos el promedio de los últimos 3 registros vs los 3 anteriores si existen,
  // o simplemente la pendiente entre el último y el penúltimo.
  const deltaAmps = lastLog.load_amps - prevLog.load_amps;
  let trend: 'stable' | 'increasing' | 'decreasing' = 'stable';
  
  if (deltaAmps > 0.5) trend = 'increasing';
  else if (deltaAmps < -0.5) trend = 'decreasing';

  // 4. Cálculo de Probabilidad de Falla Basada en Tiempo
  let failureProb = 0;
  let messages: string[] = [];

  // Regla A: Sobrecarga actual
  if (loadPercentage > 100) {
    failureProb = 100;
    messages.push("CRÍTICO: El circuito excede la capacidad del breaker hoy.");
  } else if (loadPercentage > 80) {
    failureProb += 40;
    messages.push("Advertencia: El circuito opera cerca de su límite.");
  }

  // Regla B: Tendencia de aumento
  if (trend === 'increasing' && loadPercentage > 60) {
    failureProb += 30;
    messages.push("Alerta Predictiva: El consumo está aumentando progresivamente. Riesgo de disparo futuro.");
  }

  // Regla C: Voltaje inestable (si el voltaje baja mientras la corriente sube)
  if (lastLog.voltage_v < 105 && circuit.breaker_capacity < 30) { // asumiendo sistema 110v
    failureProb += 20;
    messages.push("Posible caída de tensión detectada.");
  }

  return {
    probability: Math.min(100, failureProb),
    trend: trend,
    message: messages.join(" ") || "Comportamiento normal."
  };
}