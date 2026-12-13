import { Region, Sensor } from './traffic';

/**
 * DEV MOCK DATA — not real sensor readings and not real METR-LA sensor positions.
 * Replaced by the seeded METR-LA / PEMS-BAY sensor table once Phase 2 (data) is done.
 */
export const MOCK_REGIONS: Region[] = [
  { id: 'la', name: 'Los Angeles', dataset: 'METR-LA', center: [34.07, -118.33], zoom: 10 },
  { id: 'bay', name: 'San Francisco Bay Area', dataset: 'PEMS-BAY', center: [37.5, -122.0], zoom: 9 },
];

const corridors: Record<string, { road: string; code: string; pts: [number, number][] }[]> = {
  la: [
    { road: 'I-405', code: '405', pts: [[34.02, -118.4165], [34.06, -118.448], [34.15, -118.47], [34.25, -118.46]] },
    { road: 'I-10', code: '10', pts: [[34.03, -118.47], [34.04, -118.36], [34.045, -118.25], [34.07, -118.1]] },
    { road: 'US-101', code: '101', pts: [[34.056, -118.24], [34.1, -118.33], [34.145, -118.42], [34.165, -118.53]] },
    { road: 'I-110', code: '110', pts: [[33.93, -118.28], [34.02, -118.275], [34.06, -118.26]] },
    { road: 'I-5', code: '5', pts: [[34.03, -118.21], [34.12, -118.22], [34.22, -118.3]] },
  ],
  bay: [
    { road: 'US-101', code: '101', pts: [[37.33, -121.9], [37.45, -122.15], [37.6, -122.38], [37.78, -122.4]] },
    { road: 'I-880', code: '880', pts: [[37.35, -121.92], [37.55, -122.0], [37.72, -122.15], [37.82, -122.28]] },
    { road: 'I-280', code: '280', pts: [[37.3, -122.05], [37.45, -122.25], [37.65, -122.45]] },
  ],
};

function along(pts: [number, number][], f: number): [number, number] {
  const seg = f * (pts.length - 1);
  const i = Math.min(Math.floor(seg), pts.length - 2);
  const k = seg - i;
  return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
}

export const MOCK_SENSORS: Sensor[] = Object.entries(corridors).flatMap(([regionId, roads]) =>
  roads.flatMap(r => Array.from({ length: 6 }, (_, i) => {
    const [lat, lng] = along(r.pts, i / 5);
    return {
      id: `MOCK-${regionId.toUpperCase()}-${r.code}-${i + 1}`,
      name: `${r.road} · Sensor ${i + 1}`, regionId, lat, lng, road: r.road, isMock: true,
    } satisfies Sensor;
  })));

function hash(s: string) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }

/** Plausible weekday speed curve (mph) for a mock sensor at a given time. */
export function mockSpeed(sensorId: string, ms: number): number {
  const d = new Date(ms);
  const hour = d.getHours() + d.getMinutes() / 60;
  const h = hash(sensorId);
  const sev = 0.5 + (h % 50) / 50;                 // how bad this sensor gets
  const dip = (c: number, w: number) => Math.exp(-((hour - c) ** 2) / (2 * w * w));
  const rush = 38 * sev * (dip(8, 1.1) + 1.15 * dip(17.2, 1.5));
  const noise = Math.sin(ms / 420000 + h) * 2.2 + Math.sin(ms / 130000 + h * 2) * 1.2;
  return Math.max(8, Math.min(70, 66 - rush + noise));
}
