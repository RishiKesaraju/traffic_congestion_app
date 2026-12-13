import { Component, inject, signal } from '@angular/core';
import { ApiService } from '../../core/api.service';
import { ModelInfo } from '../../core/traffic';

@Component({
  selector: 'tm-model-center',
  template: `
    <div class="page">
      <div class="page-head"><div><span class="muted">Model center</span><h1>Every model, on the record</h1></div></div>
      <p class="muted lead">No result here is filled in until an experiment has produced it. Metrics come from MLflow after training and evaluation on the held-out test split.</p>
      <div class="cards">
        @for (m of models(); track m.id; let i = $index) {
          <article class="panel card" [style.--d]="i * 70 + 'ms'">
            <div class="top"><h3>{{ m.name }}</h3><span class="status" [class]="m.status">{{ label(m.status) }}</span></div>
            <span class="muted">{{ m.kind }}</span>
            <p>{{ m.note }}</p>
            <dl>
              <div><dt>MAE</dt><dd>{{ m.mae ?? '—' }}</dd></div>
              <div><dt>RMSE</dt><dd>{{ m.rmse ?? '—' }}</dd></div>
              <div><dt>MAPE</dt><dd>{{ m.mape ?? '—' }}</dd></div>
              <div><dt>Latency</dt><dd>{{ m.latencyMs ? m.latencyMs + ' ms' : '—' }}</dd></div>
            </dl>
          </article>
        }
      </div>
    </div>
  `,
  styles: `
    .lead { max-width: 640px; margin: -8px 0 22px; }
    .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
    .card { display: flex; flex-direction: column; gap: 6px; animation: up .6s var(--ease) both; animation-delay: var(--d); transition: transform .3s var(--ease), border-color .3s; }
    .card:hover { transform: translateY(-4px); border-color: var(--model); }
    @keyframes up { from { opacity: 0; transform: translateY(16px); } }
    .top { display: flex; justify-content: space-between; align-items: center; gap: 8px; } h3 { font-size: 22px; }
    p { margin: 4px 0 10px; color: var(--muted); }
    .status { font-size: 12.5px; padding: 3px 10px; border-radius: 999px; border: 1px solid var(--line); }
    .status.available { color: var(--flow); border-color: color-mix(in srgb, var(--flow) 40%, transparent); }
    .status.training { color: var(--slow); } .status.planned { color: var(--muted); }
    dl { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: auto 0 0; padding-top: 12px; border-top: 1px solid var(--line); }
    dt { font-size: 12px; color: var(--muted); } dd { margin: 0; font-family: var(--display); font-size: 20px; }
  `,
})
export class ModelCenter {
  private api = inject(ApiService);
  models = signal<ModelInfo[]>([]);
  constructor() { this.api.models().then(m => this.models.set(m)); }
  label(s: ModelInfo['status']) { return { available: 'Available', training: 'Training', planned: 'Not trained yet' }[s]; }
}
