import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Sensor, speedColor } from '../../core/traffic';
import { mockSpeed } from '../../core/mock-data';

interface Road { pts: [number, number][]; len: number[]; total: number; jamAt: number; jamAmp: number; }

const ROADS_RAW: { pts: [number, number][]; jamAt: number; jamAmp: number }[] = [
  { pts: [[.02, .78], [.25, .62], [.5, .55], [.75, .3], [.98, .22]], jamAt: .55, jamAmp: .9 },
  { pts: [[.02, .35], [.3, .4], [.55, .5], [.8, .72], [.98, .8]], jamAt: .7, jamAmp: .7 },
  { pts: [[.15, .02], [.3, .3], [.42, .55], [.5, .98]], jamAt: .4, jamAmp: .55 },
  { pts: [[.72, .02], [.66, .35], [.7, .6], [.88, .98]], jamAt: .6, jamAmp: .8 },
  { pts: [[.02, .12], [.35, .18], [.7, .12], [.98, .1]], jamAt: .3, jamAmp: .25 },
];

@Component({
  selector: 'tm-dashboard',
  imports: [RouterLink],
  template: `
    <section class="hero">
      <canvas #cv></canvas>
      <div class="veil"></div>
      <div class="copy">
        <span class="chip demo">Simulation · demo data</span>
        <h1>Where will traffic<br>be in {{ minutes() === 0 ? 'this moment' : minutes() + ' minutes' }}?</h1>
        <p class="muted">Drag the slider to push the road network forward in time.</p>
      </div>
      <div class="scrub">
        <div class="ticks"><span>Now</span><span>+15</span><span>+30</span><span>+45</span><span>+60 min</span></div>
        <input type="range" min="0" max="60" step="1" [value]="minutes()" (input)="setMinutes($any($event.target).valueAsNumber)" aria-label="Minutes into the future">
      </div>
    </section>

    <div class="page">
      <div class="grid">
        <article class="panel stat"><span class="muted">Network speed</span><b [style.color]="avgColor()">{{ avg() }}<small> mph</small></b></article>
        <article class="panel stat"><span class="muted">Jammed corridors</span><b [style.color]="jams() ? 'var(--jam)' : 'var(--flow)'">{{ jams() }}<small> of {{ roadsCount }}</small></b></article>
        <article class="panel stat"><span class="muted">Sensors online</span><b>{{ sensors().length }}</b></article>
      </div>

      <div class="panel slow">
        <div class="row"><h3>Slowest sensors right now</h3><a routerLink="/map" class="muted">Open map</a></div>
        @for (s of slowest(); track s.sensor.id) {
          <div class="item">
            <span class="dot" [style.background]="s.color"></span>
            <div><b>{{ s.sensor.name }}</b><div class="muted">{{ s.sensor.id }}</div></div>
            <div class="bar"><i [style.width.%]="s.mph / .7" [style.background]="s.color"></i></div>
            <b class="mph" [style.color]="s.color">{{ s.mph }}</b>
          </div>
        } @empty { <p class="muted">No sensors loaded.</p> }
      </div>
    </div>
  `,
  styles: `
    .hero { position: relative; height: min(66vh, 560px); min-height: 380px; overflow: hidden; border-bottom: 1px solid var(--line); }
    canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
    .veil { position: absolute; inset: 0; background: radial-gradient(120% 90% at 0% 100%, rgba(10,14,20,.92) 18%, transparent 62%); pointer-events: none; }
    .copy { position: absolute; left: clamp(18px, 4vw, 52px); bottom: 110px; max-width: 640px; display: flex; flex-direction: column; gap: 14px; animation: in .9s var(--ease); }
    @keyframes in { from { opacity: 0; transform: translateY(14px); } }
    .copy h1 { font-size: clamp(36px, 6vw, 72px); font-weight: 800; }
    .copy p { margin: 0; }
    .scrub { position: absolute; left: clamp(18px, 4vw, 52px); right: clamp(18px, 4vw, 52px); bottom: 24px; }
    .ticks { display: flex; justify-content: space-between; font-size: 12.5px; color: var(--muted); margin-bottom: 6px; }
    input[type=range] { width: 100%; appearance: none; height: 6px; border-radius: 6px; background: linear-gradient(90deg, var(--flow), var(--slow), var(--jam)); outline-offset: 8px; }
    input[type=range]::-webkit-slider-thumb { appearance: none; width: 26px; height: 26px; border-radius: 50%; background: var(--text); border: 5px solid var(--ink); box-shadow: 0 0 0 2px var(--text), 0 6px 20px rgba(0,0,0,.5); cursor: grab; transition: transform .2s var(--ease); }
    input[type=range]:active::-webkit-slider-thumb { transform: scale(1.18); cursor: grabbing; }
    input[type=range]::-moz-range-thumb { width: 18px; height: 18px; border-radius: 50%; background: var(--text); border: 5px solid var(--ink); }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; margin-bottom: 16px; }
    .stat { display: flex; flex-direction: column; gap: 6px; }
    .stat b { font-family: var(--display); font-size: 46px; line-height: 1; font-weight: 800; transition: color .4s; }
    .stat small { font-size: 16px; color: var(--muted); font-weight: 500; }
    .row { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px; }
    .item { display: grid; grid-template-columns: 12px 1fr minmax(80px, 220px) 44px; gap: 14px; align-items: center; padding: 12px 0; border-top: 1px solid var(--line); }
    .dot { width: 10px; height: 10px; border-radius: 50%; box-shadow: 0 0 12px currentColor; }
    .bar { height: 6px; background: var(--panel-2); border-radius: 6px; overflow: hidden; }
    .bar i { display: block; height: 100%; border-radius: 6px; transition: width .6s var(--ease); }
    .mph { text-align: right; font-family: var(--display); font-size: 20px; }
    @media (max-width: 600px) { .item { grid-template-columns: 12px 1fr 44px; } .bar { display: none; } .copy { bottom: 120px; } }
  `,
})
export class Dashboard implements AfterViewInit, OnDestroy {
  private api = inject(ApiService);
  @ViewChild('cv') cv!: ElementRef<HTMLCanvasElement>;

  minutes = signal(0);
  sensors = signal<Sensor[]>([]);
  roadsCount = ROADS_RAW.length;
  private tick = signal(Date.now());

  private roads: Road[] = ROADS_RAW.map(r => {
    const len = [0]; let total = 0;
    for (let i = 1; i < r.pts.length; i++) { total += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]); len.push(total); }
    return { ...r, len, total };
  });
  private cars: { r: number; s: number; lane: number; v: number }[] = [];
  private raf = 0; private ro?: ResizeObserver; private interval?: number;
  private w = 0; private h = 0; private d = 1;
  private bed = document.createElement('canvas'); private bedDirty = true;
  private visible = true; private io?: IntersectionObserver; private last = 0; private reduced = false;
  private onVis = () => this.syncLoop();

  /** speed (mph) at fraction s of road r, `m` minutes ahead. The jam drifts upstream and deepens. */
  private speed(r: Road, s: number, m: number) {
    const center = r.jamAt - 0.0022 * m;
    const amp = Math.min(1, r.jamAmp * (0.25 + m / 45));
    const j = amp * Math.exp(-((s - center) ** 2) / (2 * 0.075 ** 2));
    return 66 * (1 - 0.82 * j);
  }

  avg = computed(() => {
    const m = this.minutes(); let sum = 0, n = 0;
    for (const r of this.roads) for (let i = 0; i <= 20; i++) { sum += this.speed(r, i / 20, m); n++; }
    return Math.round(sum / n);
  });
  avgColor = computed(() => speedColor(this.avg()));
  jams = computed(() => { const m = this.minutes(); return this.roads.filter(r => Array.from({ length: 21 }, (_, i) => this.speed(r, i / 20, m)).some(v => v < 30)).length; });
  slowest = computed(() => {
    this.tick();
    return this.sensors().map(s => { const mph = Math.round(mockSpeed(s.id, Date.now())); return { sensor: s, mph, color: speedColor(mph) }; })
      .sort((a, b) => a.mph - b.mph).slice(0, 6);
  });

  setMinutes(v: number) { this.minutes.set(v); this.bedDirty = true; }

  async ngAfterViewInit() {
    const regions = await this.api.regions();
    this.sensors.set(await this.api.sensors(regions[0].id));
    this.interval = window.setInterval(() => this.tick.set(Date.now()), 30000);

    const c = this.cv.nativeElement;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(c); this.resize();
    this.roads.forEach((r, i) => { for (let k = 0; k < 34; k++) this.cars.push({ r: i, s: Math.random(), lane: (Math.random() - .5) * 10, v: .85 + Math.random() * .3 }); });
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.syncLoop(); });
    this.io.observe(c);
    document.addEventListener('visibilitychange', this.onVis);
    this.syncLoop();
  }

  /** Animate only while the hero is on screen and the tab is visible. */
  private syncLoop() {
    const run = this.visible && !document.hidden;
    if (run && !this.raf) {
      this.last = performance.now();
      const loop = (now: number) => {
        this.frame(Math.min(.05, (now - this.last) / 1000)); this.last = now;
        this.raf = this.reduced ? 0 : requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
    } else if (!run && this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
  }

  ngOnDestroy() { cancelAnimationFrame(this.raf); this.io?.disconnect(); document.removeEventListener('visibilitychange', this.onVis); this.ro?.disconnect(); clearInterval(this.interval); }

  private resize() {
    const c = this.cv.nativeElement, d = this.d = Math.min(devicePixelRatio || 1, 1.5);
    this.w = c.clientWidth; this.h = c.clientHeight;
    c.width = this.w * d; c.height = this.h * d;
    c.getContext('2d')!.setTransform(d, 0, 0, d, 0, 0);
    this.bed.width = this.w * d; this.bed.height = this.h * d;
    this.bedDirty = true;
  }

  private at(r: Road, s: number): [number, number, number] {
    const d = s * r.total; let i = 1;
    while (i < r.len.length - 1 && r.len[i] < d) i++;
    const k = (d - r.len[i - 1]) / (r.len[i] - r.len[i - 1] || 1);
    const [x0, y0] = r.pts[i - 1], [x1, y1] = r.pts[i];
    return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, Math.atan2((y1 - y0) * this.h, (x1 - x0) * this.w)];
  }

  private paintBed() {
    const g = this.bed.getContext('2d')!, m = this.minutes();
    g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, this.w, this.h);
    g.lineCap = 'round'; g.lineWidth = 16;
    for (const r of this.roads) for (let i = 0; i < 24; i++) {
      const [x0, y0] = this.at(r, i / 24), [x1, y1] = this.at(r, (i + 1) / 24);
      g.strokeStyle = speedColor(this.speed(r, (i + .5) / 24, m)); g.globalAlpha = .1;
      g.beginPath(); g.moveTo(x0 * this.w, y0 * this.h); g.lineTo(x1 * this.w, y1 * this.h); g.stroke();
    }
    this.bedDirty = false;
  }

  private frame(dt: number) {
    if (this.bedDirty) this.paintBed();
    const ctx = this.cv.nativeElement.getContext('2d')!, m = this.minutes();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(10,14,20,0.22)'; ctx.fillRect(0, 0, this.w, this.h);
    ctx.drawImage(this.bed, 0, 0, this.w, this.h);

    // Batch cars into speed buckets: one path + one stroke per bucket instead of one per car.
    const buckets = new Map<number, Path2D>();
    for (const car of this.cars) {
      const r = this.roads[car.r], mph = this.speed(r, car.s, m) * car.v;
      car.s += (mph / 66) * dt * 0.09 / (r.total || 1);
      if (car.s > 1) car.s = 0;
      const [x, y, a] = this.at(r, car.s);
      const px = x * this.w - Math.sin(a) * car.lane, py = y * this.h + Math.cos(a) * car.lane;
      const tail = 4 + mph * .22, k = Math.round(mph / 6);
      let path = buckets.get(k); if (!path) buckets.set(k, path = new Path2D());
      path.moveTo(px, py); path.lineTo(px - Math.cos(a) * tail, py - Math.sin(a) * tail);
    }
    ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (const [k, path] of buckets) { ctx.strokeStyle = speedColor(k * 6); ctx.stroke(path); }
  }
}
