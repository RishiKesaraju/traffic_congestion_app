import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import * as L from 'leaflet';
import { ApiService } from '../../core/api.service';
import { Region, Sensor, congestionOf, speedColor } from '../../core/traffic';
import { mockSpeed } from '../../core/mock-data';

@Component({
  selector: 'tm-traffic-map',
  imports: [RouterLink],
  template: `
    <div class="wrap">
      <div #map class="map"></div>

      <div class="top panel">
        <div class="seg">
          @for (r of regions(); track r.id) {
            <button [class.on]="r.id === region()?.id" (click)="pickRegion(r)">{{ r.name }}</button>
          }
        </div>
        <div class="seg">
          @for (h of horizons; track h) {
            <button [class.on]="h === offset()" (click)="setOffset(h)">{{ h === 0 ? 'Now' : '+' + h + ' min' }}</button>
          }
        </div>
      </div>

      <div class="legend panel">
        <span><i style="background:var(--flow)"></i>Flowing</span>
        <span><i style="background:var(--slow)"></i>Slowing</span>
        <span><i style="background:var(--jam)"></i>Jammed</span>
        <span class="chip demo">Demo data</span>
      </div>

      @if (selected(); as s) {
        <aside class="detail panel">
          <button class="x" (click)="select(null)" aria-label="Close">×</button>
          <span class="muted">{{ s.road }}</span>
          <h2>{{ s.name }}</h2>
          <div class="big" [style.color]="color()">{{ mph() }}<small> mph</small></div>
          <div class="state" [style.color]="color()">{{ label() }}</div>
          <p class="muted">{{ offset() === 0 ? 'Current' : 'Predicted +' + offset() + ' min' }} · {{ s.id }}</p>
          <a class="btn model" routerLink="/predict" [queryParams]="{ sensor: s.id }">Open forecast</a>
        </aside>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .wrap { position: relative; height: 100vh; }
    .map { position: absolute; inset: 0; }
    .top { position: absolute; z-index: 500; top: 16px; left: 16px; display: flex; gap: 10px; padding: 8px; flex-wrap: wrap; background: rgba(16,23,34,.82); backdrop-filter: blur(12px); border-radius: 16px; }
    .seg { display: flex; gap: 2px; background: var(--ink); padding: 3px; border-radius: 12px; }
    .seg button { border: 0; background: none; color: var(--muted); padding: 7px 12px; border-radius: 9px; transition: all .25s var(--ease); }
    .seg button.on { background: var(--text); color: var(--ink); font-weight: 600; }
    .legend { position: absolute; z-index: 500; left: 16px; bottom: 16px; display: flex; gap: 14px; align-items: center; padding: 10px 14px; border-radius: 14px; font-size: 13px; background: rgba(16,23,34,.82); backdrop-filter: blur(12px); }
    .legend i { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 6px; }
    .detail { position: absolute; z-index: 500; right: 16px; top: 16px; width: 290px; display: flex; flex-direction: column; gap: 6px; background: rgba(16,23,34,.9); backdrop-filter: blur(14px); animation: slide .45s var(--ease); }
    @keyframes slide { from { opacity: 0; transform: translateX(24px); } }
    .detail h2 { font-size: 24px; } .x { position: absolute; right: 14px; top: 10px; background: none; border: 0; font-size: 24px; color: var(--muted); }
    .big { font-family: var(--display); font-weight: 800; font-size: 64px; line-height: 1; margin-top: 8px; transition: color .4s; }
    .big small { font-size: 18px; color: var(--muted); font-weight: 500; }
    .state { font-weight: 600; } .detail p { margin: 4px 0 10px; font-size: 13px; }
    .detail .btn { text-align: center; }
    @media (max-width: 820px) { .wrap { height: calc(100vh - 76px); } .detail { top: auto; bottom: 74px; left: 12px; right: 12px; width: auto; } .legend { display: none; } }
  `,
})
export class TrafficMap implements AfterViewInit, OnDestroy {
  private api = inject(ApiService);
  @ViewChild('map') mapEl!: ElementRef<HTMLDivElement>;

  horizons = [0, 15, 30, 60];
  regions = signal<Region[]>([]);
  region = signal<Region | null>(null);
  offset = signal(0);
  selected = signal<Sensor | null>(null);

  private map!: L.Map;
  private markers = new Map<string, L.Marker>();
  private sensors: Sensor[] = [];

  mph = computed(() => { const s = this.selected(); return s ? Math.round(this.speedOf(s)) : 0; });
  color = computed(() => speedColor(this.mph()));
  label = computed(() => ({ flowing: 'Flowing freely', slowing: 'Slowing down', jammed: 'Heavy congestion' })[congestionOf(this.mph())]);

  /** Demo: derived from the mock curve. With the live API this becomes the model prediction for the horizon. */
  private speedOf(s: Sensor) { return mockSpeed(s.id, Date.now() + this.offset() * 60000); }

  async ngAfterViewInit() {
    this.map = L.map(this.mapEl.nativeElement, { zoomControl: false, attributionControl: true });
    L.control.zoom({ position: 'bottomright' }).addTo(this.map);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png', {
      attribution: '© OpenStreetMap contributors © CARTO', maxZoom: 18,
    }).addTo(this.map);
    const rs = await this.api.regions();
    this.regions.set(rs);
    await this.pickRegion(rs[0]);
  }

  async pickRegion(r: Region) {
    this.region.set(r); this.select(null);
    this.map.flyTo(r.center, r.zoom, { duration: 1.4 });
    this.markers.forEach(m => m.remove()); this.markers.clear();
    this.sensors = await this.api.sensors(r.id);
    for (const s of this.sensors) {
      const m = L.marker([s.lat, s.lng], { icon: this.icon(s, false) }).addTo(this.map);
      m.on('click', () => this.select(s));
      this.markers.set(s.id, m);
    }
  }

  setOffset(h: number) { this.offset.set(h); this.refresh(); }
  select(s: Sensor | null) { this.selected.set(s); this.refresh(); }

  private refresh() {
    const sel = this.selected()?.id;
    for (const s of this.sensors) this.markers.get(s.id)?.setIcon(this.icon(s, s.id === sel));
  }
  private icon(s: Sensor, selected: boolean) {
    const v = this.speedOf(s), c = speedColor(v);
    return L.divIcon({ className: '', iconSize: [16, 16], html: `<div class="tm-dot ${congestionOf(v) === 'jammed' ? 'jam' : ''} ${selected ? 'sel' : ''}" style="--c:${c}"><i></i></div>` });
  }

  ngOnDestroy() { this.map?.remove(); }
}
