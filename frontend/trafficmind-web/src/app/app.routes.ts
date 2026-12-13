import { Routes } from '@angular/router';
import { authGuard } from './core/auth.service';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/auth/login').then(m => m.Login) },
  {
    path: '', canActivate: [authGuard],
    loadComponent: () => import('./features/shell/shell').then(m => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard').then(m => m.Dashboard) },
      { path: 'map', loadComponent: () => import('./features/traffic-map/traffic-map').then(m => m.TrafficMap) },
      { path: 'predict', loadComponent: () => import('./features/predictions/predictions').then(m => m.Predictions) },
      { path: 'analytics', loadComponent: () => import('./features/analytics/analytics').then(m => m.Analytics) },
      { path: 'models', loadComponent: () => import('./features/model-center/model-center').then(m => m.ModelCenter) },
    ],
  },
  { path: '**', redirectTo: '' },
];
