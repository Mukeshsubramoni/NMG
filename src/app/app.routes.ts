import { Routes } from '@angular/router';
import { AuthGuard, GuestGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () => import('./components/login/login.component').then(m => m.LoginComponent),
    canActivate: [GuestGuard]
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent),
    // canActivate: [AuthGuard]
  },
  {
    path: 'products',
    loadComponent: () => import('./components/products/product-list.component').then(m => m.ProductListComponent),
    // canActivate: [AuthGuard]
  },
  {
    path: 'products/new',
    loadComponent: () => import('./components/products/product-form.component').then(m => m.ProductFormComponent),
    // canActivate: [AuthGuard]
  },
  {
    path: 'products/:id/edit',
    loadComponent: () => import('./components/products/product-form.component').then(m => m.ProductFormComponent),
    // canActivate: [AuthGuard]
  },
  {
    path: '**',
    redirectTo: '/dashboard'
  }
];
