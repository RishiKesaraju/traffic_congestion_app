import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'tm-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <aside>
      <a class="brand" routerLink="/">
        <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
          <path d="M3 22 C10 22 10 8 16 8 S22 22 29 22" fill="none" stroke="url(#g)" stroke-width="3.5" stroke-linecap="round"/>
          <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#2ee6a6"/><stop offset=".55" stop-color="#ffb524"/><stop offset="1" stop-color="#ff3d6e"/></linearGradient></defs>
        </svg>
        <span>TrafficMind</span>
      </a>
      <nav>
        @for (n of nav; track n.path) {
          <a [routerLink]="n.path" routerLinkActive="on"><i>{{ n.icon }}</i><span>{{ n.label }}</span></a>
        }
      </nav>
      <div class="me">
        <div class="avatar">{{ auth.user()?.displayName?.[0] ?? '?' }}</div>
        <div><b>{{ auth.user()?.displayName }}</b><button (click)="auth.logout()">Sign out</button></div>
      </div>
    </aside>
    <main>
      @if (api.demo()) { <div class="demo-bar">Showing demo data. Start the API and ML service to see live predictions.</div> }
      <router-outlet />
    </main>
  `,
  styles: `
    :host { display: grid; grid-template-columns: 236px 1fr; min-height: 100vh; }
    aside { position: sticky; top: 0; height: 100vh; padding: 22px 14px; border-right: 1px solid var(--line); display: flex; flex-direction: column; gap: 26px; background: linear-gradient(180deg, #0c121b, var(--ink)); }
    .brand { display: flex; align-items: center; gap: 10px; font-family: var(--display); font-weight: 800; font-size: 20px; padding: 0 10px; letter-spacing: -.02em; }
    nav { display: flex; flex-direction: column; gap: 4px; }
    nav a { position: relative; display: flex; align-items: center; gap: 12px; padding: 11px 12px; border-radius: 12px; color: var(--muted); transition: color .2s, background .25s var(--ease), transform .25s var(--ease); }
    nav a i { font-style: normal; width: 22px; text-align: center; font-size: 17px; }
    nav a:hover { color: var(--text); background: var(--panel); transform: translateX(3px); }
    nav a.on { color: var(--text); background: var(--panel-2); }
    nav a.on::before { content: ''; position: absolute; left: -14px; top: 10px; bottom: 10px; width: 3px; border-radius: 3px; background: linear-gradient(var(--flow), var(--jam)); animation: grow .4s var(--ease); }
    @keyframes grow { from { transform: scaleY(0); } }
    .me { margin-top: auto; display: flex; gap: 10px; align-items: center; padding: 10px; border-radius: 14px; background: var(--panel); border: 1px solid var(--line); }
    .avatar { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; background: linear-gradient(135deg, var(--model), var(--flow)); color: var(--ink); }
    .me b { display: block; font-size: 14px; }
    .me button { background: none; border: 0; padding: 0; color: var(--muted); font-size: 12.5px; }
    .me button:hover { color: var(--text); }
    main { min-width: 0; }
    .demo-bar { background: color-mix(in srgb, var(--slow) 14%, var(--ink)); color: var(--slow); padding: 8px 20px; font-size: 13px; border-bottom: 1px solid color-mix(in srgb, var(--slow) 30%, transparent); }
    @media (max-width: 820px) {
      :host { grid-template-columns: 1fr; padding-bottom: 76px; }
      aside { position: fixed; z-index: 20; bottom: 0; left: 0; right: 0; top: auto; height: auto; flex-direction: row; padding: 8px; border: 0; border-top: 1px solid var(--line); background: rgba(10,14,20,.92); backdrop-filter: blur(14px); }
      .brand, .me { display: none; }
      nav { flex-direction: row; width: 100%; justify-content: space-around; }
      nav a { flex-direction: column; gap: 2px; font-size: 11px; padding: 6px 10px; }
      nav a.on::before { display: none; }
    }
  `,
})
export class Shell {
  auth = inject(AuthService);
  api = inject(ApiService);
  nav = [
    { path: '/dashboard', label: 'Dashboard', icon: '◎' },
    { path: '/map', label: 'Live map', icon: '⌖' },
    { path: '/predict', label: 'Predict', icon: '◔' },
    { path: '/analytics', label: 'Analytics', icon: '▤' },
    { path: '/models', label: 'Models', icon: '◈' },
  ];
}
