// src/utils/types.ts

export interface CriticalityDetails {
  powerPenalty: number;
  loadFactorPenalty: number;
  voltagePenalty: number;
  currentPenalty: number;
  agingPenalty: number;
  powerDiffPercentage: number;
  loadFactorPercentage: number;
}

export interface CriticalityResult {
  criticalityScore: number;
  criticalityLevel: "Alta" | "Media" | "Baja";
  usefulLifePercentage: number;
  details?: CriticalityDetails;
}

export interface LogEntry {
  id: string;
  date: string;       
  load_amps: number;  
  voltage_v: number;  
  notes?: string;     
}

export interface SmartCircuit {
  id: string;
  name: string;             
  breaker_capacity: number; 
  years_of_use: number;     // <--- NUEVO CAMPO
  logs: LogEntry[];         
  
  last_prediction?: {       
    probability: number;    
    message: string;        
    trend: 'stable' | 'increasing' | 'decreasing'; 
    details?: CriticalityDetails; 
  };
}

export interface HomeConfig {
  circuits: SmartCircuit[];
}