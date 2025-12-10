import { useState, useEffect } from "react";
import { Brain, Plug, AlertTriangle, CheckCircle, Clock, BarChart as BarChartIcon, Info } from "lucide-react";
import { SmartCircuit } from "../utils/types";
import { calculateCriticality } from "../utils/calculations";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ReferenceLine, ResponsiveContainer, Cell 
} from 'recharts';

export function MachineLearning({ circuits }: { circuits: SmartCircuit[] }) {
  const [selectedId, setSelectedId] = useState("");
  const [device, setDevice] = useState({ name: "", power_kw: "", voltage: "110", current: "", years: "" });
  const [result, setResult] = useState<any>(null);

  const selectedCircuit = circuits.find(c => c.id === selectedId);
  const currentLoad = selectedCircuit?.logs[selectedCircuit.logs.length - 1]?.load_amps || 0;

  // Cargar años del circuito automáticamente
  useEffect(() => {
    if (selectedCircuit) {
        setDevice(prev => ({ ...prev, years: selectedCircuit.years_of_use.toString() }));
    } else {
        setDevice(prev => ({ ...prev, years: "" }));
    }
  }, [selectedCircuit]);

  const handleSimulate = () => {
    if (!selectedCircuit) return;
    if (!device.power_kw && !device.current) {
        alert("Ingresa Potencia o Corriente"); 
        return;
    }
    
    // Parseo de datos
    const yearsToSimulate = device.years !== "" ? parseFloat(device.years) : selectedCircuit.years_of_use;
    const volt = parseFloat(device.voltage) || 110;
    
    let addedAmps = 0;
    
    if (device.current) {
        addedAmps = parseFloat(device.current);
    } else {
        const power = parseFloat(device.power_kw);
        addedAmps = (power * 1000) / volt;
    }

    const totalSimulatedAmps = currentLoad + addedAmps;
    const totalSimulatedPower = (totalSimulatedAmps * volt) / 1000;
    const breakerCap = selectedCircuit.breaker_capacity;

    // Ejecutar Algoritmo Matemático
    const calc = calculateCriticality(
        totalSimulatedPower,
        volt,
        totalSimulatedAmps,
        yearsToSimulate,
        20, // Vida útil promedio
        breakerCap,
        totalSimulatedAmps 
    );

    // --- ANÁLISIS INTELIGENTE DE RESULTADOS ---
    const causes: string[] = [];
    const reasons: string[] = [];

    // 1. Análisis de Sobrecarga Física
    const loadPct = (totalSimulatedAmps / breakerCap) * 100;
    if (totalSimulatedAmps > breakerCap) {
        causes.push(`⛔ SOBRECARGA FÍSICA: La corriente simulada (${totalSimulatedAmps.toFixed(1)}A) supera la capacidad del breaker (${breakerCap}A).`);
        reasons.push("El dispositivo provocará el disparo inmediato de las protecciones.");
    } else if (loadPct > 90) {
        causes.push("⚠️ Operación en Límite Crítico: El circuito estará al >90% de su capacidad. Riesgo alto de calentamiento.");
    } else if (loadPct > 75) {
        causes.push("Operación en zona de estrés: Se supera el 75% de carga continua recomendada.");
    }

    // 2. Análisis de Envejecimiento (VALIDACIÓN MEJORADA)
    // Solo mostramos alerta si el envejecimiento es relevante (> 40% de vida consumida)
    if (calc.usefulLifePercentage > 90) {
        causes.push(`👴 Sistema Obsoleto: Con ${yearsToSimulate} años, el sistema ha superado su vida útil segura. Riesgo de falla de aislamiento.`);
    } else if (calc.usefulLifePercentage > 40) {
        causes.push(`El sistema tiene ${yearsToSimulate} años de uso, lo cual añade un factor moderado de riesgo por desgaste.`);
    } 
    // Si tiene 0 años o es bajo, NO agregamos nada negativo a "Causas", o agregamos algo positivo en "Razones"
    if (calc.usefulLifePercentage <= 40) {
        reasons.push(`El sistema es relativamente nuevo (${yearsToSimulate} años), lo que favorece su confiabilidad.`);
    }

    // 3. Análisis de Impacto de la Conexión
    const marginBefore = breakerCap - currentLoad;
    const marginAfter = breakerCap - totalSimulatedAmps;
    
    if (marginAfter < 0) {
        reasons.push(`No hay capacidad disponible. Faltan ${Math.abs(marginAfter).toFixed(1)} Amperios para soportar esta carga.`);
    } else {
        reasons.push(`Capacidad restante antes: ${marginBefore.toFixed(1)}A. Capacidad restante después: ${marginAfter.toFixed(1)}A.`);
    }

    // 4. Inconsistencias
    if (calc.details?.powerDiffPercentage && calc.details?.powerDiffPercentage > 15) {
        causes.push("Inconsistencia en datos: La relación Potencia/Voltaje no coincide con la corriente esperada.");
    }

    // Si no hay causas graves
    if (causes.length === 0) {
        reasons.push("La simulación muestra que el circuito puede manejar esta carga dentro de parámetros seguros.");
    }

    setResult({ 
        ...calc, 
        totalAmps: totalSimulatedAmps, 
        addedAmps, 
        yearsUsed: yearsToSimulate,
        causes,
        reasons
    });
  };

  const breakerCapacitySafe = selectedCircuit?.breaker_capacity ?? 0;
  const chartData = result ? [
    { name: 'Actual', amperios: currentLoad, fill: '#3b82f6' },
    { name: 'Simulado', amperios: result.totalAmps, fill: result.totalAmps > breakerCapacitySafe ? '#ef4444' : '#10b981' }
  ] : [];

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 space-y-6">
       <div className="border-b pb-4 flex gap-3 items-center">
          <Brain className="text-purple-600 w-8 h-8"/>
          <div>
            <h2 className="text-2xl font-bold">Simulador de Carga IA</h2>
            <p className="text-gray-500 text-sm">Predice el impacto de nuevos equipos.</p>
          </div>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* CONFIGURACIÓN */}
          <div className="space-y-4">
             <div className="bg-gray-50 p-4 rounded border">
                <label className="block font-bold mb-2">1. Seleccionar Circuito</label>
                <select className="w-full p-2 border rounded bg-white" value={selectedId} onChange={e => {setSelectedId(e.target.value); setResult(null);}}>
                   <option value="">-- Seleccionar --</option>
                   {circuits.map(c => <option key={c.id} value={c.id}>{c.name} ({c.breaker_capacity}A)</option>)}
                </select>
                {selectedCircuit && <p className="text-xs mt-2 text-gray-500">Carga actual: {currentLoad}A • Antigüedad: {selectedCircuit.years_of_use} años</p>}
             </div>

             <div className="bg-gray-50 p-4 rounded border">
                <label className="block font-bold mb-2">2. Nuevo Dispositivo</label>
                <input placeholder="Nombre (Ej: Horno)" className="w-full p-2 border rounded mb-2" 
                  value={device.name} onChange={e => setDevice({...device, name: e.target.value})} />
                
                <div className="grid grid-cols-2 gap-2 mb-2">
                   <input type="number" placeholder="Potencia (kW)" className="p-2 border rounded"
                     value={device.power_kw} onChange={e => setDevice({...device, power_kw: e.target.value})} />
                   
                   <select 
                     className="p-2 border rounded bg-white"
                     value={device.voltage} 
                     onChange={e => setDevice({...device, voltage: e.target.value})}
                   >
                     <option value="110">110 V</option>
                     <option value="220">220 V</option>
                   </select>
                </div>

                <input type="number" placeholder="Corriente (A) - Opcional" className="w-full p-2 border rounded bg-blue-50 border-blue-200 mb-2"
                   value={device.current} onChange={e => setDevice({...device, current: e.target.value})} />
                
                <div className="mt-3 pt-3 border-t border-gray-200">
                    <label className="block text-xs font-bold text-gray-500 mb-1">AÑOS DE USO (SIMULACIÓN)</label>
                    <div className="flex gap-2 items-center">
                        <Clock className="text-gray-400" size={16}/>
                        <input 
                            type="number" 
                            className="w-full p-2 border rounded text-sm"
                            placeholder="Años"
                            value={device.years} 
                            onChange={e => setDevice({...device, years: e.target.value})} 
                        />
                    </div>
                </div>
                
                <button onClick={handleSimulate} className="w-full mt-4 bg-purple-600 text-white py-3 rounded font-bold flex justify-center gap-2">
                   <Plug/> Simular
                </button>
             </div>
          </div>

          {/* RESULTADOS */}
          <div className="flex flex-col h-full">
             {!result ? (
                <div className="text-center text-gray-400 border-2 border-dashed p-10 rounded flex-1 flex items-center justify-center">
                   Ingresa datos para simular
                </div>
             ) : (
                <div className="bg-white border rounded-xl overflow-hidden shadow-lg animate-fadeIn flex flex-col h-full">
                   {/* Header Resultado */}
                   <div className={`p-4 text-white flex justify-between items-center ${result.criticalityLevel === 'Alta' ? 'bg-red-600' : result.criticalityLevel === 'Media' ? 'bg-orange-500' : 'bg-green-600'}`}>
                      <div>
                          <h3 className="font-bold text-lg">Predicción: {result.criticalityLevel}</h3>
                          <span className="text-xs opacity-90">Impacto Estimado</span>
                      </div>
                      <span className="font-black text-3xl">{result.criticalityScore}</span>
                   </div>

                   <div className="p-6 space-y-6 flex-1 overflow-y-auto">
                      
                      {/* GRÁFICO COMPARATIVO */}
                      <div className="h-48 w-full bg-gray-50 rounded-lg p-2 border border-gray-100">
                          <p className="text-xs font-bold text-gray-500 mb-2 text-center flex justify-center items-center gap-1">
                             <BarChartIcon size={14}/> Impacto en la Carga (Amperios)
                          </p>
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData} margin={{top: 10, right: 10, left: -20, bottom: 0}}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" tick={{fontSize: 12}} />
                                <YAxis />
                                <RechartsTooltip 
                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                />
                                <ReferenceLine y={selectedCircuit?.breaker_capacity} label={{ value: 'Límite', fill: 'red', fontSize: 10 }} stroke="red" strokeDasharray="3 3" />
                                <Bar dataKey="amperios" radius={[4, 4, 0, 0]}>
                                    {chartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.fill} />
                                    ))}
                                </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                      </div>

                      {/* ANÁLISIS DE CAUSAS Y RAZONES */}
                      <div className="grid grid-cols-1 gap-4 text-sm">
                          {/* Solo mostrar caja roja si hay causas negativas */}
                          {result.causes.length > 0 ? (
                             <div className="bg-red-50 p-3 rounded border border-red-100">
                                <h4 className="font-bold text-red-800 mb-1 flex items-center gap-1">
                                    <AlertTriangle size={14}/> Alertas de Riesgo Detectadas
                                </h4>
                                <ul className="list-disc list-inside text-red-700 space-y-1 text-xs">
                                    {result.causes.map((c: string, i: number) => <li key={i}>{c}</li>)}
                                </ul>
                             </div>
                          ) : (
                             <div className="bg-green-50 p-3 rounded border border-green-100">
                                <h4 className="font-bold text-green-800 mb-1 flex items-center gap-1">
                                    <CheckCircle size={14}/> Estado Óptimo
                                </h4>
                                <p className="text-green-700 text-xs">No se detectaron factores de riesgo críticos para esta conexión.</p>
                             </div>
                          )}

                          <div className="bg-blue-50 p-3 rounded border border-blue-100">
                             <h4 className="font-bold text-blue-800 mb-1 flex items-center gap-1">
                                <Info size={14}/> Análisis Técnico
                             </h4>
                             <ul className="list-disc list-inside text-blue-700 space-y-1 text-xs">
                                {result.reasons.map((r: string, i: number) => <li key={i}>{r}</li>)}
                             </ul>
                          </div>
                      </div>

                      {/* Desglose Numérico */}
                      <div className="bg-gray-100 p-3 rounded text-xs space-y-1 border border-gray-200">
                         <p className="font-bold border-b pb-1 mb-1 text-gray-500 uppercase">Detalle de Penalizaciones (Tesis)</p>
                         <div className="flex justify-between">
                            <span>Factor Carga:</span> 
                            <span className={`font-mono font-bold ${result.details?.loadFactorPenalty > 0 ? "text-red-600":"text-green-600"}`}>
                                +{result.details?.loadFactorPenalty} pts
                            </span>
                         </div>
                         <div className="flex justify-between">
                            <span>Inconsistencia Potencia:</span> 
                            <span className={`font-mono font-bold ${result.details?.powerPenalty > 0 ? "text-orange-600":"text-green-600"}`}>
                                +{result.details?.powerPenalty} pts
                            </span>
                         </div>
                         <div className="flex justify-between">
                            <span>Estrés Eléctrico:</span> 
                            <span className="font-mono font-bold text-gray-700">
                                +{result.details?.voltagePenalty + result.details?.currentPenalty} pts
                            </span>
                         </div>
                         <div className="flex justify-between">
                            <span>Envejecimiento ({result.usefulLifePercentage.toFixed(0)}%):</span> 
                            <span className={`font-mono font-bold ${result.details?.agingPenalty > 5 ? "text-orange-600":"text-gray-500"}`}>
                                +{result.details?.agingPenalty} pts
                            </span>
                         </div>
                      </div>

                   </div>
                </div>
             )}
          </div>
       </div>
    </div>
  );
}