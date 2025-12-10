// src/components/HomeMonitoring.tsx
import React, { useState } from "react";
import { 
  Plus, Activity, ArrowLeft, 
  LineChart as LineChartIcon, Clock 
} from "lucide-react";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine 
} from "recharts";
import { HomeConfig, SmartCircuit, LogEntry } from "../utils/types";
import { calculateCriticality } from "../utils/calculations";

interface HomeMonitoringProps {
  config: HomeConfig;
  setConfig: React.Dispatch<React.SetStateAction<HomeConfig>>;
}

export function HomeMonitoring({ config, setConfig }: HomeMonitoringProps) {
  const [selectedCircuitId, setSelectedCircuitId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  
  // FORMULARIO NUEVO LOG
  const [newLog, setNewLog] = useState({ load_amps: "", voltage_v: "110", notes: "" });
  
  // FORMULARIO NUEVO CIRCUITO (Ahora incluye Años)
  const [newCircuitData, setNewCircuitData] = useState({ name: "", breaker: "20", years: "5" });

  // --- CREAR CIRCUITO ---
  const addCircuit = () => {
    if (!newCircuitData.name) return;
    const newCircuit: SmartCircuit = {
      id: Math.random().toString(36).substr(2, 9),
      name: newCircuitData.name,
      breaker_capacity: Number(newCircuitData.breaker),
      years_of_use: Number(newCircuitData.years), // Guardamos la antigüedad
      logs: []
    };
    setConfig(prev => ({ ...prev, circuits: [...prev.circuits, newCircuit] }));
    setNewCircuitData({ name: "", breaker: "20", years: "5" });
    setIsCreating(false);
  };

  // --- AGREGAR MEDICIÓN ---
  const addLogToCircuit = () => {
    if (!selectedCircuitId || !newLog.load_amps) return;

    const logEntry: LogEntry = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString().split('T')[0],
      load_amps: Number(newLog.load_amps),
      voltage_v: Number(newLog.voltage_v),
      notes: newLog.notes
    };

    setConfig(prev => {
      const updatedCircuits = prev.circuits.map(c => {
        if (c.id === selectedCircuitId) {
          const updatedLogs = [...c.logs, logEntry];
          const historicalMaxDemand = updatedLogs.reduce((max, log) => Math.max(max, log.load_amps), 0);
          

          const currentPower = (logEntry.voltage_v * logEntry.load_amps) / 1000;
          console.log("──────── DEBUG CRITICIDAD ────────");
          console.log("Breaker:", c.breaker_capacity);
          console.log("Demanda Máxima Histórica:", historicalMaxDemand);
          console.log("Amperios actuales:", logEntry.load_amps);
          console.log("loadFactor esperado:", (historicalMaxDemand / c.breaker_capacity) * 100);

          console.log("Datos enviados a calculateCriticality:", {
              power_kw: currentPower,
              voltage_v: logEntry.voltage_v,
              current_a: logEntry.load_amps,
              years_of_use: c.years_of_use,
              breaker_capacity: c.breaker_capacity,
              max_demand_a: historicalMaxDemand,
          });

          // CÁLCULO USANDO LOS AÑOS REALES DEL CIRCUITO
          const result = calculateCriticality(
            currentPower,
            logEntry.voltage_v,
            logEntry.load_amps,
            c.years_of_use, // <--- Usamos el dato real aquí
            20,             // Vida útil promedio (20 años estándar)
            c.breaker_capacity,
            historicalMaxDemand
          );
          console.log("Resultado del cálculo:", result);
          console.log("loadFactor devuelto:", result.details?.loadFactorPercentage);
          console.log("───────────────────────────────");

          // Tendencia
          let trend: 'stable' | 'increasing' | 'decreasing' = 'stable';
          if (updatedLogs.length >= 2) {
             const prev = updatedLogs[updatedLogs.length - 2].load_amps;
             if (logEntry.load_amps > prev * 1.05) trend = 'increasing';
             else if (logEntry.load_amps < prev * 0.95) trend = 'decreasing';
          }

          return { 
            ...c, 
            logs: updatedLogs,
            last_prediction: {
                probability: result.criticalityScore,
                message: `Criticidad ${result.criticalityLevel}. Pico Histórico: ${historicalMaxDemand}A`,
                trend: trend,
                details: result.details
            }
          };
        }
        return c;
      });
      return { ...prev, circuits: updatedCircuits };
    });
    setNewLog({ load_amps: "", voltage_v: "110", notes: "" });
  };

  const activeCircuit = config.circuits.find(c => c.id === selectedCircuitId);

  // VISTA LISTA
  if (!selectedCircuitId) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6 animate-fadeIn">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Mis Circuitos</h2>
          <button onClick={() => setIsCreating(!isCreating)} className="text-blue-600 font-bold flex gap-2 items-center">
            <Plus size={18} /> {isCreating ? "Cancelar" : "Nuevo Circuito"}
          </button>
        </div>

        {isCreating && (
          <div className="bg-blue-50 p-4 rounded-lg mb-6 border border-blue-200">
            <h4 className="font-bold text-blue-900 mb-2">Configuración del Circuito</h4>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <input 
                placeholder="Nombre (Ej: Cocina)" 
                className="p-2 border rounded"
                value={newCircuitData.name}
                onChange={e => setNewCircuitData({...newCircuitData, name: e.target.value})}
              />
              <div className="flex flex-col">
                 <select 
                    className="p-2 border rounded h-full"
                    value={newCircuitData.breaker}
                    onChange={e => setNewCircuitData({...newCircuitData, breaker: e.target.value})}
                 >
                    {[15, 20, 30, 40, 50, 60, 100].map(v => <option key={v} value={v}>{v} A (Breaker)</option>)}
                 </select>
              </div>
              <input 
                type="number"
                placeholder="Años de uso" 
                className="p-2 border rounded"
                value={newCircuitData.years}
                onChange={e => setNewCircuitData({...newCircuitData, years: e.target.value})}
              />
              <button onClick={addCircuit} className="bg-blue-600 text-white px-4 rounded font-bold">Guardar</button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {config.circuits.map(c => {
            const score = c.last_prediction?.probability || 0;
            const isHigh = score >= 70;
            return (
              <div key={c.id} onClick={() => setSelectedCircuitId(c.id)}
                className={`p-4 rounded-xl border-2 cursor-pointer hover:shadow-lg transition-all ${
                  isHigh ? 'border-red-200 bg-red-50' : 'border-gray-100 bg-white'
                }`}
              >
                <div className="flex justify-between">
                  <h3 className="font-bold text-lg">{c.name}</h3>
                  <div className="text-right">
                     <span className="text-xs bg-gray-200 px-2 py-1 rounded block">{c.breaker_capacity}A</span>
                     <span className="text-[10px] text-gray-500 mt-1">{c.years_of_use} años</span>
                  </div>
                </div>
                <div className="mt-4 flex justify-between items-end">
                   <span className="text-sm text-gray-500">Último: {c.logs[c.logs.length-1]?.load_amps || 0}A</span>
                   <span className={`text-2xl font-black ${isHigh ? 'text-red-600' : 'text-green-600'}`}>
                     {score}
                   </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // VISTA DETALLE
  const chartData = activeCircuit?.logs.map(l => ({ date: l.date, consumo: l.load_amps })) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => setSelectedCircuitId(null)} className="p-2 hover:bg-gray-200 rounded-full">
          <ArrowLeft />
        </button>
        <div>
           <h2 className="text-2xl font-bold">{activeCircuit?.name}</h2>
           <p className="text-sm text-gray-500">Breaker: {activeCircuit?.breaker_capacity}A • Antigüedad: {activeCircuit?.years_of_use} años</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow h-fit">
          <h3 className="font-bold mb-4 flex gap-2"><Plus className="text-blue-600"/> Registrar Medición</h3>
          <div className="space-y-3">
             <label className="block text-xs font-bold text-gray-500">CORRIENTE (A)</label>
             <input type="number" className="w-full p-2 border rounded text-lg" 
               value={newLog.load_amps} onChange={e => setNewLog({...newLog, load_amps: e.target.value})} />
             
             <label className="block text-xs font-bold text-gray-500">VOLTAJE (V)</label>
             <input type="number" className="w-full p-2 border rounded" 
               value={newLog.voltage_v} onChange={e => setNewLog({...newLog, voltage_v: e.target.value})} />
             
             <button onClick={addLogToCircuit} className="w-full py-3 bg-blue-600 text-white rounded font-bold mt-2">
               Guardar
             </button>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
           <div className={`p-6 rounded-xl border shadow-sm ${
             (activeCircuit?.last_prediction?.probability || 0) >= 70 ? 'bg-red-50 border-red-200' : 'bg-white'
           }`}>
              <div className="flex justify-between items-center">
                 <h3 className="font-bold text-lg flex gap-2"><Activity/> Diagnóstico</h3>
                 <span className="text-3xl font-black">{activeCircuit?.last_prediction?.probability || 0}/100</span>
              </div>
              <p className="mt-2 text-gray-600">{activeCircuit?.last_prediction?.message}</p>
              
              {activeCircuit?.last_prediction?.details && (
                <div className="mt-4 pt-4 border-t flex flex-wrap gap-4 text-xs font-mono text-gray-600">
                   <span>FactorCarga: +{activeCircuit.last_prediction.details.loadFactorPenalty}</span>
                   <span>Potencia: +{activeCircuit.last_prediction.details.powerPenalty}</span>
                   <span>Estrés: +{activeCircuit.last_prediction.details.voltagePenalty + activeCircuit.last_prediction.details.currentPenalty}</span>
                   <span>Vejez: +{activeCircuit.last_prediction.details.agingPenalty}</span>
                </div>
              )}
           </div>

           <div className="bg-white p-4 rounded-xl shadow h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <ReferenceLine y={activeCircuit?.breaker_capacity} stroke="red" label="Límite" />
                  <Line type="monotone" dataKey="consumo" stroke="#2563eb" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
           </div>
        </div>
      </div>
    </div>
  );
}