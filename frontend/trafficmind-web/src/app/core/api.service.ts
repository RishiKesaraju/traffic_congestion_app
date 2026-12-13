import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { ModelInfo, PredictionResult, Region, Sensor, SeriesPoint } from './traffic';
import { MOCK_REGIONS, MOCK_SENSORS, mockSpeed } from './mock-data';

/**
 * Talks to the ASP.NET Core API. If the API is unreachable (e.g. backend not running yet),
 * falls back to clearly-labelled DEV MOCK data so the UI can still be developed.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  /** true while any screen is showing mock data */
  readonly demo = signal(false);

  private async get<T>(path: string, fallback: () => T): Promise<T> {
    try {
      const r = await firstValueFrom(this.http.get<T>(`${environment.apiUrl}${path}`));
      return r;
    } catch {
      this.demo.set(true);
      return fallback();
    }
  }

  regions() { return this.get<Region[]>('/regions', () => MOCK_REGIONS); }
  sensors(regionId: string) {
    return this.get<Sensor[]>(`/sensors?regionId=${regionId}`, () => MOCK_SENSORS.filter(s => s.regionId === regionId));
  }

  models() {
    return this.get<ModelInfo[]>('/models', () => MODEL_PLAN);
  }

  async predict(sensorId: string, model: string, horizonMinutes: number): Promise<PredictionResult> {
    try {
      return await firstValueFrom(this.http.post<PredictionResult>(`${environment.apiUrl}/predictions`,
        { sensorId, model, horizonMinutes }));
    } catch {
      this.demo.set(true);
      return mockPrediction(sensorId, model, horizonMinutes);
    }
  }
}

function mockPrediction(sensorId: string, model: string, horizon: number): PredictionResult {
  const now = Math.floor(Date.now() / 300000) * 300000;
  const history: SeriesPoint[] = Array.from({ length: 13 }, (_, i) => ({ t: now - (12 - i) * 300000, v: mockSpeed(sensorId, now - (12 - i) * 300000) }));
  const predicted: SeriesPoint[] = Array.from({ length: horizon / 5 }, (_, i) => ({ t: now + (i + 1) * 300000, v: mockSpeed(sensorId, now + (i + 1) * 300000) }));
  return { sensorId, model, modelVersion: 'dev-mock', horizonMinutes: horizon, history, predicted, isMock: true };
}

export const MODEL_PLAN: ModelInfo[] = [
  { id: 'persistence', name: 'Persistence baseline', kind: 'Baseline', status: 'available', note: 'Repeats the last observed speed. Every other model has to beat this.' },
  { id: 'lstm', name: 'LSTM', kind: 'Recurrent', status: 'planned', note: 'Learns temporal patterns per sensor.' },
  { id: 'gru', name: 'GRU', kind: 'Recurrent', status: 'planned', note: 'Lighter recurrent alternative to LSTM.' },
  { id: 'stgcn', name: 'STGCN', kind: 'Graph', status: 'planned', note: 'Graph convolutions over the sensor network plus temporal convolutions.' },
  { id: 'dcrnn', name: 'DCRNN', kind: 'Graph', status: 'planned', note: 'Diffusion convolution inside a recurrent encoder-decoder.' },
  { id: 'trafficmind-stgnn', name: 'TrafficMind-STGNN', kind: 'Custom', status: 'planned', note: 'Our own architecture. Judged against the others, not assumed better.' },
];
