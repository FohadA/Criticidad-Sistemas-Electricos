import { useState } from 'react';
import { Zap } from 'lucide-react';
import { CriticalityCalculation } from './components/CriticalityCalculation';
import { MachineLearning } from './components/MachineLearning';

function App() {
  const [activeTab, setActiveTab] = useState<'calculation' | 'ml'>('calculation');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleSystemSaved = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Zap className="w-12 h-12 text-blue-600 mr-3" />
            <h1 className="text-4xl font-bold text-gray-800">
              Análisis de Criticidad de Sistemas Eléctricos
            </h1>
          </div>
          <p className="text-gray-600">
            Evalúa la criticidad y predice fallas en sistemas eléctricos de baja tensión
          </p>
        </header>

        <div className="flex justify-center mb-6">
          <div className="bg-white rounded-lg shadow p-1 inline-flex">
            <button
              onClick={() => setActiveTab('calculation')}
              className={`px-6 py-2 rounded-md font-medium transition-colors ${
                activeTab === 'calculation'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Cálculo de Criticidad
            </button>

            <button
              onClick={() => setActiveTab('ml')}
              className={`px-6 py-2 rounded-md font-medium transition-colors ${
                activeTab === 'ml'
                  ? 'bg-green-600 text-white'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Aprendizaje Automático
            </button>
          </div>
        </div>

        <div className="max-w-5xl mx-auto">
          {activeTab === 'calculation' ? (
            <CriticalityCalculation onSystemSaved={handleSystemSaved} />
          ) : (
            <MachineLearning refreshTrigger={refreshTrigger} />
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
