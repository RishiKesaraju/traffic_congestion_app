import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, inject } from '@angular/core';
import { ApiService } from '../../core/api.service';
import { mockSpeed } from '../../core/mock-data';
import { speedColor } from '../../core/traffic';
import { axisStyle, mountChart, tooltipStyle } from '../../core/echarts';

@Component({
  selector: 'tm-analytics',
  template: `
    <div class="page">
      <div class="page-head"><div><span class="muted">Analytics</span><h1>How the day unfolds</h1></div><span class="chip demo">Demo data</span></div>
      <div class="grid">
        <section class="panel wide"><h3>Average speed across the day</h3><div #hourly class="chart"></div></section>
        <section class="panel"><h3>Average speed by road</h3><div #roads class="chart"></div></section>
        <section class="panel"><h3>Prediction accuracy</h3>
          <p class="muted empty">Appears once a model is trained and its predictions can be compared with what actually happened.</p></section>
        <section class="panel wide"><h3>Every sensor, every hour</h3><div #heat class="chart tall"></div></section>
      </div>
    </div>
  `,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; } .wide { grid-column: 1 / -1; }
    h3 { font-size: 20px; margin-bottom: 10px; } .chart { height: 300px; } .tall { height: 420px; }
    .empty { padding: 60px 10px; text-align: center; }
    @media (max-width: 900px) { .grid { grid-template-columns: 1fr; } }
  `,
})
export class Analytics implements AfterViewInit, OnDestroy {
  private api = inject(ApiService);
  @ViewChild('hourly') hourly!: ElementRef<HTMLElement>;
  @ViewChild('roads') roads!: ElementRef<HTMLElement>;
  @ViewChild('heat') heat!: ElementRef<HTMLElement>;
  private charts: ReturnType<typeof mountChart>[] = [];

  async ngAfterViewInit() {
    const region = (await this.api.regions())[0];
    const sensors = await this.api.sensors(region.id);
    const day0 = new Date(); day0.setHours(0, 0, 0, 0);
    const at = (id: string, h: number) => mockSpeed(id, day0.getTime() + h * 3600000);
    const hours = Array.from({ length: 24 }, (_, h) => h);
    const mk = (el: ElementRef<HTMLElement>) => { const c = mountChart(el.nativeElement); this.charts.push(c); return c.chart; };

    mk(this.hourly).setOption({
      grid: { left: 44, right: 16, top: 16, bottom: 30 }, tooltip: { trigger: 'axis', ...tooltipStyle },
      xAxis: { type: 'category', data: hours.map(h => `${h}:00`), boundaryGap: false, ...axisStyle },
      yAxis: { type: 'value', min: 0, max: 80, ...axisStyle },
      series: [{ type: 'line', smooth: true, showSymbol: false, lineStyle: { width: 3, color: '#2ee6a6' },
        areaStyle: { color: 'rgba(46,230,166,.15)' },
        data: hours.map(h => +(sensors.reduce((a, s) => a + at(s.id, h), 0) / sensors.length).toFixed(1)) }],
    });

    const byRoad = [...new Set(sensors.map(s => s.road))].map(r => {
      const ss = sensors.filter(s => s.road === r);
      return { r, v: +(ss.reduce((a, s) => a + hours.reduce((b, h) => b + at(s.id, h), 0) / 24, 0) / ss.length).toFixed(1) };
    });
    mk(this.roads).setOption({
      grid: { left: 70, right: 24, top: 10, bottom: 24 }, tooltip: { ...tooltipStyle },
      xAxis: { type: 'value', min: 0, max: 80, ...axisStyle }, yAxis: { type: 'category', data: byRoad.map(b => b.r), ...axisStyle },
      series: [{ type: 'bar', barWidth: 18, itemStyle: { borderRadius: 6 }, data: byRoad.map(b => ({ value: b.v, itemStyle: { color: speedColor(b.v) } })) }],
    });

    const ids = sensors.map(s => s.id);
    mk(this.heat).setOption({
      grid: { left: 8, right: 16, top: 8, bottom: 56 }, tooltip: { ...tooltipStyle, position: 'top' },
      xAxis: { type: 'category', data: hours.map(h => `${h}`), splitArea: { show: false }, ...axisStyle },
      yAxis: { type: 'category', data: ids, show: false },
      visualMap: { min: 10, max: 66, calculable: false, orient: 'horizontal', left: 'center', bottom: 0, textStyle: { color: '#8497ad' }, inRange: { color: ['#ff3d6e', '#ffb524', '#2ee6a6'] } },
      series: [{ type: 'heatmap', data: ids.flatMap((id, y) => hours.map(h => [h, y, +at(id, h).toFixed(1)])), itemStyle: { borderColor: '#0a0e14', borderWidth: 1 } }],
    });
  }
  ngOnDestroy() { this.charts.forEach(c => c.dispose()); }
}
