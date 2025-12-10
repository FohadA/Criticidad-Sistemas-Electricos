// src/components/CriticalityCalculation.tsx
import { useState } from "react";
import { Calculator } from "lucide-react";
import { calculateCriticality } from "../utils/calculations";

export function CriticalityCalculation() {
  const [form, setForm] = useState({ 
    power: 0, volt: 0, current: 0, years: 0, life: 20, breaker: 0 
  });
  const [res, setRes] = useState<any>(null);

  const calc = () => {
    const r = calculateCriticality(
        form.power, form.volt, form.current, form.years, form.life, 
        form.breaker, // Capacidad
        0 // Sin historial
    );
    setRes(r);
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow space-y-4">
       <h2 className="text-xl font-bold flex gap-2"><Calculator className="text-blue-600"/> Calculadora Manual</h2>
       <div className="grid grid-cols-3 gap-4">
          <input type="number" placeholder="Potencia (kW)" className="p-2 border rounded" onChange={e=>setForm({...form, power: +e.target.value})}/>
          <input type="number" placeholder="Voltaje (V)" className="p-2 border rounded" onChange={e=>setForm({...form, volt: +e.target.value})}/>
          <input type="number" placeholder="Corriente (A)" className="p-2 border rounded" onChange={e=>setForm({...form, current: +e.target.value})}/>
          <input type="number" placeholder="Breaker (A)" className="p-2 border rounded border-blue-300" onChange={e=>setForm({...form, breaker: +e.target.value})}/>
          <input type="number" placeholder="Años Uso" className="p-2 border rounded" onChange={e=>setForm({...form, years: +e.target.value})}/>
          <button onClick={calc} className="bg-blue-600 text-white rounded font-bold">Calcular</button>
       </div>
       
       {res && (
         <div className="bg-gray-100 p-4 rounded mt-4">
            <h3 className={`text-2xl font-black ${res.criticalityLevel === 'Alta' ? 'text-red-600' : 'text-green-600'}`}>
               {res.criticalityScore}/100 ({res.criticalityLevel})
            </h3>
            <div className="text-xs mt-2 flex gap-4">
               <span>FactorCarga: +{res.details.loadFactorPenalty}</span>
               <span>Potencia: +{res.details.powerPenalty}</span>
            </div>
         </div>
       )}
    </div>
  );
}