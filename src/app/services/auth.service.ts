import { Injectable, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable } from 'rxjs';

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly TOKEN_KEY = 'auth_token';
  private readonly USER_KEY = 'user_data';
  
  // Using signals for reactive state management
  private _isAuthenticated = signal<boolean>(false);
  private _user = signal<User | null>(null);
  private _token = signal<string | null>(null);
  
  // Public readonly signals
  public readonly isAuthenticated = this._isAuthenticated.asReadonly();
  public readonly user = this._user.asReadonly();
  public readonly token = this._token.asReadonly();
  
  // Computed signal for user display name
  public readonly userDisplayName = computed(() => {
    const user = this._user();
    return user ? user.name : 'Guest';
  });

  constructor(private router: Router) {
    this.initializeAuth();
  }

  private initializeAuth(): void {
    // Check if we're in a browser environment
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return;
    }
    
    const token = localStorage.getItem(this.TOKEN_KEY);
    const userData = localStorage.getItem(this.USER_KEY);
    
    if (token && userData) {
      try {
        const user = JSON.parse(userData);
        this._token.set(token);
        this._user.set(user);
        this._isAuthenticated.set(true);
      } catch (error) {
        console.error('Error parsing user data:', error);
        this.clearAuthData();
      }
    }
  }

  async login(credentials: LoginCredentials): Promise<{ success: boolean; message: string }> {
    try {
      // Simulate API call - replace with actual authentication endpoint
      const response = await this.simulateLogin(credentials);
      
      if (response.success) {
        const { token, user } = response.data;
        
        // Store authentication data (only in browser environment)
        if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
          localStorage.setItem(this.TOKEN_KEY, token);
          localStorage.setItem(this.USER_KEY, JSON.stringify(user));
        }
        
        // Update signals
        this._token.set(token);
        this._user.set(user);
        this._isAuthenticated.set(true);
        
        return { success: true, message: 'Login successful' };
      } else {
        return { success: false, message: response.message };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, message: 'An error occurred during login' };
    }
  }

  logout(): void {
    this.clearAuthData();
    this.router.navigate(['/login']);
  }

  private clearAuthData(): void {
    // Clear localStorage only in browser environment
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      localStorage.removeItem(this.TOKEN_KEY);
      localStorage.removeItem(this.USER_KEY);
    }
    this._token.set(null);
    this._user.set(null);
    this._isAuthenticated.set(false);
  }

  // Simulate login API call - replace with actual implementation
  private async simulateLogin(credentials: LoginCredentials): Promise<any> {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Simple validation for demo purposes
        if (credentials.email === 'admin@example.com' && credentials.password === 'password') {
          resolve({
            success: true,
            data: {
              token: 'mock-jwt-token-' + Date.now(),
              user: {
                id: '1',
                email: credentials.email,
                name: 'Admin User'
              }
            }
          });
        } else if (credentials.email === 'user@example.com' && credentials.password === 'password') {
          resolve({
            success: true,
            data: {
              token: 'mock-jwt-token-' + Date.now(),
              user: {
                id: '2',
                email: credentials.email,
                name: 'Regular User'
              }
            }
          });
        } else {
          resolve({
            success: false,
            message: 'Invalid email or password'
          });
        }
      }, 1000); // Simulate network delay
    });
  }

  // Check if user has specific role (for future role-based access)
  hasRole(role: string): boolean {
    const user = this._user();
    // This would be implemented based on your role system
    return user !== null;
  }

  // Get authorization header for API calls
  getAuthHeader(): { [key: string]: string } {
    const token = this._token();
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }
}
