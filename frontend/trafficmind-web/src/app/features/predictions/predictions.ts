import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService, MODEL_PLAN } from '../../core/api.service';
import { PredictionResult, Region, Sensor, congestionOf, speedColor } from '../../core/traffic';
import { axisStyle, mountChart, tooltipStyle } from '../../core/echarts';

@Component({
  selector: 'tm-predictions',
  imports: [FormsModule],
  template: `
    <div class="page">
      <div class="page-head"><div><span class="muted">Forecast</span><h1>Predict a sensor</h1></div>
        @if (result()?.isMock) { <span class="chip demo">Demo data · model {{ result()!.modelVersion }}</span> }
      </div>

      <div class="layout">
        <form class="panel controls" (ngSubmit)="run()">
          <label>Region
            <select class="field" [ngModel]="region()?.id" name="r" (ngModelChange)="pickRegion($event)">
              @for (r of regions(); track r.id) { <option [value]="r.id">{{ r.name }} ({{ r.dataset }})</option> }
            </select></label>
          <label>Sensor
            <select class="field" [(ngModel)]="sensorId" name="s">
              @for (s of sensors(); track s.id) { <option [value]="s.id">{{ s.name }}</option> }
            </select></label>
          <label>Horizon
            <div class="pills">
              @for (h of [15, 30, 60]; track h) { <button type="button" [class.on]="h === horizon()" (click)="horizon.set(h)">{{ h }} min</button> }
            </div></label>
          <label>Model
            <select class="field" [(ngModel)]="model" name="m">
              @for (m of models; track m.id) { <option [value]="m.id" [disabled]="m.status !== 'available'">{{ m.name }}{{ m.status !== 'available' ? ' (not trained yet)' : '' }}</option> }
            </select></label>
          <button class="btn model" [disabled]="busy() || !sensorId">{{ busy() ? 'Predicting…' : 'Generate prediction' }}</button>
        </form>

        <section class="panel chart-card">
          @if (result(); as r) {
            <div class="kpis">
              <div><span class="muted">Speed now</span><b [style.color]="col(last())">{{ last() }} mph</b></div>
              <div><span class="muted">In {{ r.horizonMinutes }} min</span><b [style.color]="col(end())">{{ end() }} mph</b></div>
              <div><span class="muted">Expected</span><b [style.color]="col(end())">{{ state() }}</b></div>
            </div>
          } @else { <p class="muted empty">Pick a sensor and generate a prediction to see the next hour.</p> }
          <div #chart class="chart" [class.hide]="!result()"></div>
        </section>
      </div>
    </div>
  `,
  styles: `
    .layout { display: grid; grid-template-columns: 320px 1fr; gap: 16px; align-items: start; }
    .controls { display: flex; flex-direction: column; gap: 16px; } label { display: flex; flex-direction: column; gap: 6px; color: var(--muted); font-size: 13.5px; }
    .pills { display: flex; gap: 6px; } .pills button { flex: 1; padding: 10px; border-radius: 10px; border: 1px solid var(--line); background: var(--panel-2); color: var(--muted); transition: all .25s var(--ease); }
    .pills button.on { background: var(--model); border-color: var(--model); color: #fff; transform: translateY(-1px); }
    .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 8px; }
    .kpis div { display: flex; flex-direction: column; } .kpis b { font-family: var(--display); font-size: 30px; animation: pop .5s var(--ease); }
    @keyframes pop { from { opacity: 0; transform: translateY(8px); } }
    .chart { height: 420px; } .chart.hide { height: 0; overflow: hidden; } .empty { margin: 40px 0; text-align: center; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } .chart { height: 320px; } }
  `,
})
export class Predictions implements AfterViewInit, OnDestroy {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  @ViewChild('chart') chartEl!: ElementRef<HTMLElement>;

  models = MODEL_PLAN;
  regions = signal<Region[]>([]); region = signal<Region | null>(null);
  sensors = signal<Sensor[]>([]); sensorId = '';
  horizon = signal(30); model = 'persistence';
  busy = signal(false); result = signal<PredictionResult | null>(null);

  last = computed(() => { const h = this.result()?.history; return h ? Math.round(h[h.length - 1].v) : 0; });
  end = computed(() => { const p = this.result()?.predicted; return p ? Math.round(p[p.length - 1].v) : 0; });
  state = computed(() => ({ flowing: 'Flowing', slowing: 'Slowing', jammed: 'Jammed' })[congestionOf(this.end())]);
  col = speedColor;

  private mc?: ReturnType<typeof mountChart>;

  async ngAfterViewInit() {
    this.mc = mountChart(this.chartEl.nativeElement);
    const rs = await this.api.regions(); this.regions.set(rs);
    const wanted = this.route.snapshot.queryParamMap.get('sensor');
    const startRegion = wanted ? (rs.find(r => wanted.toUpperCase().includes(`-${r.id.toUpperCase()}-`)) ?? rs[0]) : rs[0];
    await this.pickRegion(startRegion.id);
    if (wanted) { this.sensorId = wanted; this.run(); }
  }
  ngOnDestroy() { this.mc?.dispose(); }

  async pickRegion(id: string) {
    const r = this.regions().find(x => x.id === id)!; this.region.set(r);
    const ss = await this.api.sensors(id); this.sensors.set(ss); this.sensorId = ss[0]?.id ?? '';
  }

  async run() {
    this.busy.set(true);
    const r = await this.api.predict(this.sensorId, this.model, this.horizon());
    this.result.set(r); this.busy.set(false);
    setTimeout(() => this.draw(r));
  }

  private draw(r: PredictionResult) {
    const hist = r.history.map(p => [p.t, +p.v.toFixed(1)]);
    const pred = [hist[hist.length - 1], ...r.predicted.map(p => [p.t, +p.v.toFixed(1)])];
    this.mc!.chart.resize();
    this.mc!.chart.setOption({
      animationDuration: 900, animationEasing: 'cubicOut',
      grid: { left: 44, right: 20, top: 24, bottom: 36 },
      tooltip: { trigger: 'axis', ...tooltipStyle },
      xAxis: { type: 'time', ...axisStyle },
      yAxis: { type: 'value', min: 0, max: 80, name: 'mph', nameTextStyle: { color: '#8497ad' }, ...axisStyle },
      series: [
        { name: 'Observed', type: 'line', data: hist, smooth: true, showSymbol: false, lineStyle: { width: 3, color: '#e8eef6' },
          markLine: { silent: true, symbol: 'none', label: { formatter: 'now', color: '#8497ad' }, lineStyle: { color: '#8497ad', type: 'dashed' }, data: [{ xAxis: hist[hist.length - 1][0] }] } },
        { name: 'Predicted', type: 'line', data: pred, smooth: true, showSymbol: false, lineStyle: { width: 3, color: '#5b8cff', type: 'dashed' },
          areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(91,140,255,.35)' }, { offset: 1, color: 'rgba(91,140,255,0)' }] } } },
      ],
    }, true);
  }
}
