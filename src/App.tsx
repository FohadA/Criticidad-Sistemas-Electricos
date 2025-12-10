// src/App.tsx
import { useState } from "react";
import { Zap, Home, Brain, Calculator } from "lucide-react";
import { HomeConfig } from "./utils/types";
import { MachineLearning } from "./components/MachineLearning";
import { CriticalityCalculation } from "./components/CriticalityCalculation";
import { HomeMonitoring } from "./components/HomeEnergyAnalysis";

function App() {
  const [tab, setTab] = useState<'home' | 'ml' | 'calc'>('home');
  const [config, setConfig] = useState<HomeConfig>({ circuits: [] });
  console.log("Configuración actual:", config);
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-10">
      {/* HEADER */}
      <div className="bg-white shadow mb-6">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
           <div className="flex items-center gap-2">
              <Zap className="text-blue-600" size={32} />
              <h1 className="text-xl font-bold">Análisis Eléctrico & Predicción</h1>
           </div>
           <div className="flex bg-slate-100 p-1 rounded-lg">
              <button onClick={() => setTab('home')} className={`px-4 py-2 rounded flex gap-2 ${tab==='home'?'bg-white shadow text-blue-600':''}`}>
                 <Home size={18}/> Circuitos
              </button>
              <button onClick={() => setTab('ml')} className={`px-4 py-2 rounded flex gap-2 ${tab==='ml'?'bg-white shadow text-purple-600':''}`}>
                 <Brain size={18}/> Simulador IA
              </button>
              {/* <button onClick={() => setTab('calc')} className={`px-4 py-2 rounded flex gap-2 ${tab==='calc'?'bg-white shadow text-green-600':''}`}>
                 <Calculator size={18}/> Manual
              </button> */}
           </div>
        </div>
      </div>

      {/* CONTENIDO */}
      <div className="container mx-auto px-4 max-w-5xl">
         {tab === 'home' && <HomeMonitoring config={config} setConfig={setConfig} />}
         {tab === 'ml' && <MachineLearning circuits={config.circuits} />}
         {/* {tab === 'calc' && <CriticalityCalculation />} */}
      </div>
    </div>
  );
}

export default App;