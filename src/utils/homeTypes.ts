// utils/homeTypes.ts

export type WireMaterial = 'cobre' | 'aluminio';
export type WireGauge = 2 | 4 | 6 | 8 | 10 | 12 | 14;

export interface Circuit {
  id: string;
  name: string; // Ej: Iluminación, Cocina, Aire Acondicionado
  load_amps: number; // Consumo estimado
  breaker_capacity: number; // Capacidad del breaker individual (Ej: 20A)
  has_previous_failure: boolean;
  failure_type?: 'corto' | 'sobrecarga' | 'tierra' | 'otro';
}

export interface PanelConfig {
  voltage: number;
  main_breaker_amps: number;
  wire_material: WireMaterial;
  wire_gauge: WireGauge;
  circuits: Circuit[];
}

// Capacidad aproximada de amperaje según NEC (simplificado para el ejemplo)
export const AMPACITY_TABLE = {
  cobre: {
    14: 15, 12: 20, 10: 30, 8: 50, 6: 65, 4: 85, 2: 115
  },
  aluminio: {
    14: 10, 12: 15, 10: 25, 8: 40, 6: 50, 4: 65, 2: 90
  }
};