import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'tm-login',
  imports: [FormsModule],
  template: `
    <section class="stage">
      <div class="lanes" aria-hidden="true">
        @for (l of lanes; track $index) { <span [style.--i]="$index" [style.--c]="l"></span> }
      </div>
      <form class="card panel" (ngSubmit)="submit()">
        <h1>{{ mode() === 'login' ? 'Welcome back' : 'Create your account' }}</h1>
        <p class="muted">Predict the next hour of traffic, sensor by sensor.</p>
        @if (mode() === 'register') { <input class="field" name="n" placeholder="Display name" [(ngModel)]="name" required> }
        <input class="field" name="e" type="email" placeholder="Email" [(ngModel)]="email" required autocomplete="email">
        <input class="field" name="p" type="password" placeholder="Password (8+ characters)" [(ngModel)]="password" required minlength="8" autocomplete="current-password">
        @if (error()) { <div class="err">{{ error() }}</div> }
        <button class="btn model" [disabled]="busy()">{{ busy() ? 'One moment…' : mode() === 'login' ? 'Sign in' : 'Create account' }}</button>
        <button type="button" class="link" (click)="mode.set(mode() === 'login' ? 'register' : 'login')">
          {{ mode() === 'login' ? 'New here? Create an account' : 'Have an account? Sign in' }}
        </button>
        <button type="button" class="link dev" (click)="auth.continueAsGuest()">Explore without the backend (dev only)</button>
      </form>
    </section>
  `,
  styles: `
    .stage { min-height: 100vh; display: grid; place-items: center; position: relative; overflow: hidden; padding: 20px; }
    .lanes { position: absolute; inset: 0; }
    .lanes span { position: absolute; left: -30%; top: calc(8% + var(--i) * 11%); height: 2px; width: 30%; border-radius: 2px;
      background: linear-gradient(90deg, transparent, var(--c)); opacity: .55; filter: drop-shadow(0 0 6px var(--c));
      animation: drive calc(4s + var(--i) * .7s) linear infinite; animation-delay: calc(var(--i) * -1.3s); }
    @keyframes drive { to { transform: translateX(450%); } }
    .card { position: relative; width: min(420px, 100%); display: flex; flex-direction: column; gap: 12px; padding: 32px; background: color-mix(in srgb, var(--panel) 88%, transparent); backdrop-filter: blur(16px); animation: rise .7s var(--ease); }
    @keyframes rise { from { opacity: 0; transform: translateY(18px) scale(.98); } }
    h1 { font-size: 34px; } p { margin: 0 0 8px; }
    .err { color: var(--jam); font-size: 13.5px; }
    .link { background: none; border: 0; color: var(--muted); padding: 4px; font-size: 13.5px; }
    .link:hover { color: var(--text); } .dev { color: var(--slow); }
  `,
})
export class Login {
  auth = inject(AuthService);
  mode = signal<'login' | 'register'>('login');
  busy = signal(false); error = signal('');
  name = ''; email = ''; password = '';
  lanes = ['#2ee6a6', '#2ee6a6', '#ffb524', '#2ee6a6', '#ff3d6e', '#ffb524', '#2ee6a6', '#5b8cff'];

  async submit() {
    this.busy.set(true); this.error.set('');
    try {
      if (this.mode() === 'login') await this.auth.login(this.email, this.password);
      else await this.auth.register(this.name, this.email, this.password);
    } catch (e: any) {
      this.error.set(e?.status === 0 ? 'Cannot reach the API. Is TrafficMind.API running?' : (e?.error?.message ?? 'Sign-in failed. Check your details.'));
    } finally { this.busy.set(false); }
  }
}
