// components/MachineLearning.tsx
import { useState, useEffect, useMemo } from "react";
import { Brain, AlertTriangle } from "lucide-react";
import { getSystems, addSystem } from "../api/systems";
import {
  calculateCriticality,
  predictFailure,
  FailurePrediction
} from "../utils/calculations";

import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from "recharts";

type CriticalityLevel = "Alta" | "Media" | "Baja";

export interface ElectricalSystem {
  id: number | string;
  created_at?: string;
  power_kw: number;
  voltage_v: number;
  current_a: number;
  years_of_use?: number;
  useful_life_years?: number;
  criticality_level?: CriticalityLevel;
  criticality_score?: number;
  useful_life_percentage?: number;
  failure_probability?: number | null;
  recommendation?: string | null;
}

interface MachineLearningProps {
  refreshTrigger?: number;
}

export function MachineLearning({ refreshTrigger }: MachineLearningProps) {
  const [systems, setSystems] = useState<ElectricalSystem[]>([]);
  const [powerKw, setPowerKw] = useState<string>("");
  const [voltageV, setVoltageV] = useState<string>("");
  const [currentA, setCurrentA] = useState<string>("");
  const [yearsOfUse, setYearsOfUse] = useState<string>("0");
  const [usefulLifeYears, setUsefulLifeYears] = useState<string>("20");

  const [prediction, setPrediction] = useState<FailurePrediction | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [modelTrained, setModelTrained] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    loadSystems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTrigger]);

  const loadSystems = async () => {
    try {
      const data = await getSystems();
      setSystems(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error loading systems:", err);
      setSystems([]);
    }
  };

  const handleTrainModel = () => {
    if (systems.length === 0) {
      alert("No hay datos suficientes para entrenar el modelo");
      return;
    }
    setModelTrained(true);
    alert(`Modelo entrenado exitosamente con ${systems.length} sistemas`);
  };

  const resetMessages = () => {
    setMessage("");
    setPrediction(null);
  };

  const handlePredict = async () => {
    resetMessages();

    if (!modelTrained) {
      alert("Primero debes entrenar el modelo");
      return;
    }

    if (!powerKw || !voltageV || !currentA) {
      setMessage("Por favor, completa Potencia, Voltaje y Corriente.");
      return;
    }

    // parse values
    const power = parseFloat(powerKw);
    const voltage = parseFloat(voltageV);
    const current = parseFloat(currentA);
    const years = parseInt(yearsOfUse || "0", 10);
    const useful = parseInt(usefulLifeYears || "20", 10);

    // validations
    if (isNaN(power) || isNaN(voltage) || isNaN(current) || isNaN(years) || isNaN(useful)) {
      setMessage("Valores inválidos. Revisa que todos sean numéricos.");
      return;
    }
    if (power < 0.1 || power > 200) {
      setMessage("La potencia debe estar entre 0.1 y 200 kW para baja tensión.");
      return;
    }
    if (voltage <= 0 || voltage > 440) {
      setMessage("El voltaje debe ser > 0 y <= 440 V para sistemas de baja tensión.");
      return;
    }
    if (current < 1 || current > 300) {
      setMessage("La corriente debe estar entre 1 A y 300 A.");
      return;
    }
    if (years < 0 || years > 100) {
      setMessage("Años de uso inválidos. Rango razonable: 0 - 100.");
      return;
    }
    if (useful < 1 || useful > 100) {
      setMessage("Vida útil promedio inválida. Rango razonable: 1 - 100 años.");
      return;
    }

    setLoading(true);

    try {
      // calculate criticity for this single system
      const calc = calculateCriticality(power, voltage, current, years, useful);

      const thisSystemData = {
        power_kw: power,
        voltage_v: voltage,
        current_a: current,
        criticality_score: calc.criticalityScore
      };

      // build dataset for predictFailure using existing systems' criticality (or 0 if missing)
      const systemsData = systems.map((s) => ({
        power_kw: s.power_kw,
        voltage_v: s.voltage_v,
        current_a: s.current_a,
        criticality_score: s.criticality_score ?? 0
      }));

      systemsData.push(thisSystemData);

      // predict failure probability using your predictFailure()
      const predictionResult = predictFailure(systemsData);
      setPrediction(predictionResult);

      // save the new system to local backend
      const saved = await addSystem({
        power_kw: power,
        voltage_v: voltage,
        current_a: current,
        years_of_use: years,
        useful_life_years: useful,
        criticality_level: calc.criticalityLevel,
        criticality_score: calc.criticalityScore,
        useful_life_percentage: calc.usefulLifePercentage,
        failure_probability: predictionResult.failureProbability,
        recommendation: predictionResult.recommendation
      });

      if (saved && saved.id) {
        await loadSystems();
      } else {
        console.warn("Insert returned unexpected result:", saved);
      }
    } catch (err: any) {
      console.error("Prediction error:", err);
      setMessage(err?.message ?? "Error inesperado durante la predicción.");
    } finally {
      setLoading(false);
    }
  };

  // ---------- PREPARAR DATOS PARA GRÁFICOS ----------

  // límites para normalizar a 0-100 en el radar
  const MAX = {
    power_kw: 200, // kW
    voltage_v: 440, // V
    current_a: 300, // A
    criticality: 100, // %
    life_pct: 100 // %
  };

  // último sistema (el más reciente en systems) - usado en comparación
  const lastSystem = useMemo(() => {
    if (systems.length === 0) return null;
    return systems[0]; // asumimos que la API devuelve más recientes primero
  }, [systems]);

  // media histórica (sobre todos los sistemas)
  const historicalAverage = useMemo(() => {
    if (!systems || systems.length === 0) return null;
    const count = systems.length;
    const sum = systems.reduce(
      (acc, s) => {
        acc.power_kw += s.power_kw ?? 0;
        acc.voltage_v += s.voltage_v ?? 0;
        acc.current_a += s.current_a ?? 0;
        acc.criticality += s.criticality_score ?? 0;
        acc.life_pct += s.useful_life_percentage ?? 0;
        return acc;
      },
      { power_kw: 0, voltage_v: 0, current_a: 0, criticality: 0, life_pct: 0 }
    );
    return {
      power_kw: sum.power_kw / count,
      voltage_v: sum.voltage_v / count,
      current_a: sum.current_a / count,
      criticality: sum.criticality / count,
      life_pct: sum.life_pct / count
    };
  }, [systems]);

  // normalizar para radar: devuelve valor 0..100
  const normalize = (value: number, max: number) => {
    const v = (value / max) * 100;
    return Math.min(100, Math.max(0, Number(v.toFixed(1))));
  };

  // data para radar (usa lastSystem y promedio histórico en tooltips aparte)
  const radarData = useMemo(() => {
    if (!lastSystem) return [];
    const ls = lastSystem;
    const life_pct = ls.useful_life_percentage ?? 0;
    return [
      { subject: "Potencia (kW)", A: normalize(ls.power_kw, MAX.power_kw), full: 100, raw: ls.power_kw },
      { subject: "Voltaje (V)", A: normalize(ls.voltage_v, MAX.voltage_v), full: 100, raw: ls.voltage_v },
      { subject: "Corriente (A)", A: normalize(ls.current_a, MAX.current_a), full: 100, raw: ls.current_a },
      { subject: "Criticidad (%)", A: normalize(ls.criticality_score ?? 0, MAX.criticality), full: 100, raw: ls.criticality_score ?? 0 },
      { subject: "Vida útil (%)", A: normalize(life_pct, MAX.life_pct), full: 100, raw: life_pct }
    ];
  }, [lastSystem]);

  // data para comparación (bar chart): cada objeto = un metric con valores [histAvg, last]
  const comparisonData = useMemo(() => {
    if (!lastSystem || !historicalAverage) return [];
    return [
      {
        metric: "Potencia (kW)",
        historical: Number(historicalAverage.power_kw.toFixed(2)),
        current: Number(lastSystem.power_kw ?? 0)
      },
      {
        metric: "Voltaje (V)",
        historical: Number(historicalAverage.voltage_v.toFixed(1)),
        current: Number(lastSystem.voltage_v ?? 0)
      },
      {
        metric: "Corriente (A)",
        historical: Number(historicalAverage.current_a.toFixed(1)),
        current: Number(lastSystem.current_a ?? 0)
      },
      {
        metric: "Criticidad (%)",
        historical: Number(historicalAverage.criticality.toFixed(1)),
        current: Number((lastSystem.criticality_score ?? 0).toFixed(1))
      },
      {
        metric: "Vida útil (%)",
        historical: Number(historicalAverage.life_pct.toFixed(1)),
        current: Number((lastSystem.useful_life_percentage ?? 0).toFixed(1))
      }
    ];
  }, [lastSystem, historicalAverage]);

  // ---------- RENDER ----------
  return (
    <div className="bg-white rounded-lg shadow-lg p-8">
      <div className="flex items-center mb-6">
        <Brain className="w-8 h-8 text-green-600 mr-3" />
        <h2 className="text-2xl font-bold text-gray-800">Módulo de Aprendizaje Automático</h2>
      </div>

      <div className="mb-6">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-semibold text-gray-800">Sistemas Analizados</h3>
          <button
            onClick={handleTrainModel}
            className="bg-green-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-green-700 transition-colors"
          >
            Entrenar Modelo
          </button>
        </div>

        {modelTrained && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
            <p className="text-green-800 text-sm font-medium">
              Modelo entrenado con {systems.length} sistemas
            </p>
          </div>
        )}

        <div className="overflow-x-auto mb-6">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Potencia (kW)</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Voltaje (V)</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Corriente (A)</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Criticidad</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vida Útil %</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {systems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-4 text-center text-gray-500">No hay sistemas registrados</td>
                </tr>
              ) : (
                systems.slice(0, 10).map((system) => (
                  <tr key={system.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">{system.power_kw}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{system.voltage_v}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{system.current_a}</td>
                    <td className="px-4 py-3 text-sm">
                      <span
                        className={`font-medium ${
                          system.criticality_level === "Alta"
                            ? "text-red-600"
                            : system.criticality_level === "Media"
                            ? "text-orange-500"
                            : "text-green-600"
                        }`}
                      >
                        {system.criticality_level ?? "-"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {typeof system.useful_life_percentage === "number"
                        ? system.useful_life_percentage.toFixed(1) + "%"
                        : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Inputs & Predict button */}
        <div className="border-t pt-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Predicción de Falla</h3>

          <div className="space-y-4 mb-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Potencia (kW)</label>
                <input
                  type="number"
                  value={powerKw}
                  onChange={(e) => setPowerKw(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="Ej: 50"
                  step="0.1"
                  min={0.1}
                  max={200}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Voltaje (V)</label>
                <input
                  type="number"
                  value={voltageV}
                  onChange={(e) => setVoltageV(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="Ej: 220"
                  step="0.1"
                  min={1}
                  max={440}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Corriente (A)</label>
                <input
                  type="number"
                  value={currentA}
                  onChange={(e) => setCurrentA(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="Ej: 25"
                  step="0.1"
                  min={1}
                  max={300}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Años de uso</label>
                <input
                  type="number"
                  value={yearsOfUse}
                  onChange={(e) => setYearsOfUse(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="Ej: 10"
                  step="1"
                  min={0}
                  max={100}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Vida útil promedio (años)</label>
                <input
                  type="number"
                  value={usefulLifeYears}
                  onChange={(e) => setUsefulLifeYears(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="20"
                  step="1"
                  min={1}
                  max={100}
                />
              </div>
            </div>

            {message && <p className="text-red-600">{message}</p>}

            <button
              onClick={handlePredict}
              disabled={loading || !modelTrained}
              className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:bg-gray-400"
            >
              {loading ? "Prediciendo..." : "Predecir Posible Falla"}
            </button>
          </div>
        </div>

        {/* PREDICTION (textual) */}
        {prediction && !loading && (
          <div className="bg-white border border-gray-200 rounded-xl p-6 mt-6 shadow-sm space-y-6">

            {/* Probabilidad */}
            <div className="flex items-start">
              <AlertTriangle className="w-7 h-7 text-orange-600 mr-4 mt-1" />
              <div>
                <h4 className="text-xl font-bold text-gray-800">Resultado de Predicción</h4>
                <p className="text-4xl font-extrabold text-orange-600 mt-1">
                  {prediction.failureProbability.toFixed(1)}%
                </p>
                <p className="text-gray-600 text-sm">
                  Probabilidad estimada de falla del sistema eléctrico.
                </p>
              </div>
            </div>

            {/* Causas probables */}
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <h5 className="text-lg font-semibold text-red-700 mb-2">Causas Probables</h5>
              <ul className="list-disc list-inside text-red-800 space-y-1">
                {prediction.causes.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>

            {/* Razones numéricas */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h5 className="text-lg font-semibold text-blue-700 mb-2">Razones del Cálculo</h5>
              <ul className="list-disc list-inside text-blue-900 space-y-1">
                {prediction.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>

            {/* Recomendación final */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h5 className="text-lg font-semibold text-green-700 mb-2">Recomendación Técnica</h5>
              <p className="text-green-800 leading-relaxed">
                {prediction.recommendation}
              </p>
            </div>

            {/* --- GRÁFICOS: Radar + Comparativa --- */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
              {/* Radar Chart */}
              <div className="bg-white border border-gray-100 rounded-lg p-4">
                <h6 className="text-md font-semibold mb-3">Estado del Sistema (Radar)</h6>
                <div style={{ width: "100%", height: 320 }}>
                  <ResponsiveContainer>
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="subject" />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} />
                      <Radar name="Sistema" dataKey="A" stroke="#EA580C" fill="#FB923C" fillOpacity={0.5} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  Radar normalizado (0-100). Valores comparados contra límites de diseño.
                </p>
              </div>

              {/* Comparison Bar Chart */}
              <div className="bg-white border border-gray-100 rounded-lg p-4">
                <h6 className="text-md font-semibold mb-3">Comparativa vs Media Histórica</h6>
                <div style={{ width: "100%", height: 320 }}>
                  <ResponsiveContainer>
                    <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: -10, bottom: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="metric" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="historical" name="Media histórica" fill="#60A5FA" />
                      <Bar dataKey="current" name="Último sistema" fill="#F97316" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  La gráfica compara los valores del último sistema con la media registrada en la base local.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default MachineLearning;
