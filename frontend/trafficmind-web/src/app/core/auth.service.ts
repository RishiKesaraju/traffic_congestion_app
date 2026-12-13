import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

interface AuthResponse { token: string; email: string; displayName: string; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private _user = signal<{ email: string; displayName: string } | null>(this.restore());
  readonly user = this._user.asReadonly();
  readonly loggedIn = computed(() => this._user() !== null);

  private restore() {
    try { const u = localStorage.getItem('tm_user'); return u ? JSON.parse(u) : null; } catch { return null; }
  }
  get token() { return localStorage.getItem('tm_token'); }

  async login(email: string, password: string) { this.store(await this.call('login', { email, password })); }
  async register(displayName: string, email: string, password: string) { this.store(await this.call('register', { displayName, email, password })); }

  /** Lets the UI be explored before the backend exists. Clearly a dev-only session. */
  continueAsGuest() { this._user.set({ email: 'guest@local', displayName: 'Guest' }); localStorage.setItem('tm_user', JSON.stringify(this._user())); this.router.navigateByUrl('/'); }

  logout() { localStorage.removeItem('tm_token'); localStorage.removeItem('tm_user'); this._user.set(null); this.router.navigateByUrl('/login'); }

  private call(kind: 'login' | 'register', body: object) {
    return firstValueFrom(this.http.post<AuthResponse>(`${environment.apiUrl}/auth/${kind}`, body));
  }
  private store(r: AuthResponse) {
    localStorage.setItem('tm_token', r.token);
    this._user.set({ email: r.email, displayName: r.displayName });
    localStorage.setItem('tm_user', JSON.stringify(this._user()));
    this.router.navigateByUrl('/');
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const t = inject(AuthService).token;
  return next(t ? req.clone({ setHeaders: { Authorization: `Bearer ${t}` } }) : req);
};
export const authGuard: CanActivateFn = () => inject(AuthService).loggedIn() || inject(Router).parseUrl('/login');
