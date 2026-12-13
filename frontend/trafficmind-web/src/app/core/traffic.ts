export type Congestion = 'flowing' | 'slowing' | 'jammed';

export interface Region { id: string; name: string; dataset: 'METR-LA' | 'PEMS-BAY'; center: [number, number]; zoom: number; }
export interface Sensor { id: string; name: string; regionId: string; lat: number; lng: number; road: string; isMock: boolean; }
export interface SeriesPoint { t: number; v: number; }
export interface PredictionResult {
  sensorId: string; model: string; modelVersion: string; horizonMinutes: number;
  history: SeriesPoint[]; predicted: SeriesPoint[]; isMock: boolean;
}
export interface ModelInfo {
  id: string; name: string; kind: string; status: 'available' | 'training' | 'planned';
  mae?: number; rmse?: number; mape?: number; latencyMs?: number; note: string;
}

export function congestionOf(mph: number): Congestion {
  return mph >= 50 ? 'flowing' : mph >= 30 ? 'slowing' : 'jammed';
}

/** Smoothly maps speed (mph) to the flow/slow/jam palette. */
export function speedColor(mph: number): string {
  const stops: [number, [number, number, number]][] = [
    [15, [255, 61, 110]], [35, [255, 181, 36]], [60, [46, 230, 166]],
  ];
  if (mph <= stops[0][0]) return rgb(stops[0][1]);
  for (let i = 1; i < stops.length; i++) {
    const [s0, c0] = stops[i - 1]; const [s1, c1] = stops[i];
    if (mph <= s1) {
      const f = (mph - s0) / (s1 - s0);
      return rgb(c0.map((c, k) => c + (c1[k] - c) * f) as [number, number, number]);
    }
  }
  return rgb(stops[2][1]);
}
function rgb(c: [number, number, number]) { return `rgb(${c.map(Math.round).join(',')})`; }
