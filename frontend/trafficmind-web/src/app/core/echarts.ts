import * as echarts from 'echarts/core';
import { LineChart, BarChart, HeatmapChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, MarkLineComponent, VisualMapComponent, LegendComponent, MarkAreaComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([LineChart, BarChart, HeatmapChart, GridComponent, TooltipComponent, MarkLineComponent, MarkAreaComponent, VisualMapComponent, LegendComponent, CanvasRenderer]);

export { echarts };

export const axisStyle = {
  axisLine: { lineStyle: { color: '#1f2b3b' } },
  axisLabel: { color: '#8497ad', fontFamily: 'Instrument Sans' },
  splitLine: { lineStyle: { color: '#1a2431' } },
};
export const tooltipStyle = { backgroundColor: '#151e2b', borderColor: '#1f2b3b', textStyle: { color: '#e8eef6', fontFamily: 'Instrument Sans' } };

/** Create a chart that resizes with its container and cleans up after itself. */
export function mountChart(el: HTMLElement) {
  const chart = echarts.init(el, undefined, { renderer: 'canvas' });
  const ro = new ResizeObserver(() => chart.resize());
  ro.observe(el);
  return { chart, dispose: () => { ro.disconnect(); chart.dispose(); } };
}
