import { useState } from "react";
import { Calculator } from "lucide-react";
import { calculateCriticality, CriticalityResult } from "../utils/calculations";
import { addSystem } from "../api/systems";

export interface CriticalityInput {
  power_kw: number;
  voltage_v: number;
  current_a: number;
  years_of_use: number;
  useful_life_years: number;
}

export function CriticalityCalculation({ onSystemSaved }) {
  const [form, setForm] = useState<CriticalityInput>({
    power_kw: 0,
    voltage_v: 0,
    current_a: 0,
    years_of_use: 0,
    useful_life_years: 20
  });

  const [result, setResult] = useState<CriticalityResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleChange = (field: keyof CriticalityInput, value: number) => {
    setForm({ ...form, [field]: value });
    setMessage("");
  };

  const fields: {
    label: string;
    key: keyof CriticalityInput;
    placeholder: string;
  }[] = [
    { label: "Potencia (kW)", key: "power_kw", placeholder: "Ej: 50" },
    { label: "Voltaje (V)", key: "voltage_v", placeholder: "Ej: 220" },
    { label: "Corriente (A)", key: "current_a", placeholder: "Ej: 25" },
    { label: "Años de uso", key: "years_of_use", placeholder: "Ej: 10" },
    { label: "Vida útil (años)", key: "useful_life_years", placeholder: "20" }
  ];

  const handleCalculate = async () => {
    try {
      setLoading(true);

      const res = calculateCriticality(
        form.power_kw,
        form.voltage_v,
        form.current_a,
        form.years_of_use,
        form.useful_life_years
      );

      setResult(res);

      await addSystem({
        ...form,
        criticality_level: res.criticalityLevel,
        criticality_score: res.criticalityScore,
        useful_life_percentage: res.usefulLifePercentage,
        failure_probability: null,
        recommendation: null
      });

      onSystemSaved();
    } catch (err: any) {
      setMessage(err.message);
    }

    setLoading(false);
  };

  const criticalityColor = {
    Alta: "text-red-600",
    Media: "text-orange-500",
    Baja: "text-green-600"
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Calculator className="w-7 h-7 text-blue-600" />
        <h2 className="text-xl font-bold text-gray-800">
          Cálculo de Criticidad
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {fields.map(({ label, key, placeholder }) => (
          <div key={key}>
            <label className="text-sm text-gray-600 font-medium">{label}</label>
            <input
              type="number"
              value={form[key]}
              onChange={(e) => handleChange(key, parseFloat(e.target.value))}
              placeholder={placeholder}
              className="w-full px-3 py-2 mt-1 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        ))}
      </div>

      {message && <p className="text-red-600 font-medium">{message}</p>}

      <button
        onClick={handleCalculate}
        disabled={loading}
        className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400"
      >
        {loading ? "Calculando..." : "Calcular"}
      </button>

      {result && !loading && (
        <div className="border-t pt-6 space-y-4">
          <p className="text-lg font-semibold">
            Criticidad:{" "}
            <span className={criticalityColor[result.criticalityLevel]}>
              {result.criticalityLevel}
            </span>
          </p>

          <div className="bg-gray-200 h-5 rounded-full overflow-hidden">
            <div
              style={{ width: `${result.criticalityScore}%` }}
              className="h-full bg-gradient-to-r from-green-400 via-orange-400 to-red-500"
            />
          </div>

          <p className="text-md text-gray-700 font-medium">
            Vida útil consumida:{" "}
            <span className="text-blue-600">
              {result.usefulLifePercentage.toFixed(1)}%
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
