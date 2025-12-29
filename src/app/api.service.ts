import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { map, delay } from 'rxjs/operators';
import { environment } from '../environments/environment';

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}

export interface AuthResponse {
  token: string;
  userId: number;
  username: string;
  type?: string;
}

export interface Account {
  id: number;
  accountNumber: string;
  accountType: string;
  balance: number;
  isActive: boolean;
}

export interface TransactionRequest {
  amount: number;
  description: string;
  toAccountNumber?: string;
}

export interface Transaction {
  id: number;
  transactionType: string;
  type: string; // For compatibility
  amount: number;
  description: string;
  fromAccountId?: number;
  toAccountId?: number;
  fromAccount?: string; // For compatibility
  toAccount?: string; // For compatibility
  transactionDate: string;
  date: string; // For compatibility
  status: string;
  balance?: number; // For compatibility
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = environment.apiUrl;
  private tokenSubject = new BehaviorSubject<string | null>(this.getToken());
  private userSubject = new BehaviorSubject<User | null>(null);
  private mockMode = false; // Set to true if backend is not available

  public token$ = this.tokenSubject.asObservable();
  public user$ = this.userSubject.asObservable();

  constructor(private http: HttpClient) {
    // Always try to connect to backend first
    this.mockMode = false;
  }

  private getToken(): string | null {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem('token');
    }
    return null;
  }

  private getHeaders(): HttpHeaders {
    const token = this.getToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    });
  }

  // Auth endpoints
  login(credentials: LoginRequest): Observable<AuthResponse> {
    if (this.mockMode) {
      return of({
        token: 'mock-jwt-token',
        userId: 1,
        username: credentials.username
      }).pipe(delay(500));
    }
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/login`, credentials);
  }

  register(userData: RegisterRequest): Observable<AuthResponse> {
    if (this.mockMode) {
      return of({
        token: 'mock-jwt-token',
        userId: 1,
        username: userData.username
      }).pipe(delay(500));
    }
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/register`, userData);
  }

  // User endpoints
  getUserProfile(): Observable<User> {
    if (this.mockMode) {
      return of({
        id: 1,
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '1234567890'
      }).pipe(delay(300));
    }
    return this.http.get<User>(`${this.baseUrl}/users/profile`, { headers: this.getHeaders() });
  }

  updateUserProfile(user: User): Observable<User> {
    if (this.mockMode) {
      return of(user).pipe(delay(300));
    }
    return this.http.put<User>(`${this.baseUrl}/users/profile`, user, { headers: this.getHeaders() });
  }

  // Account endpoints
  getAccounts(): Observable<Account[]> {
    if (this.mockMode) {
      return of([
        {
          id: 1,
          accountNumber: '1234567890',
          accountType: 'SAVINGS',
          balance: 1000.00,
          isActive: true
        }
      ]).pipe(delay(300));
    }
    return this.http.get<Account[]>(`${this.baseUrl}/accounts`, { headers: this.getHeaders() });
  }

  createAccount(accountType: string): Observable<Account> {
    if (this.mockMode) {
      return of({
        id: 1,
        accountNumber: '1234567890',
        accountType: accountType,
        balance: 0.00,
        isActive: true
      }).pipe(delay(500));
    }
    return this.http.post<Account>(`${this.baseUrl}/accounts`, { accountType }, { headers: this.getHeaders() });
  }

  getAccount(accountId: number): Observable<Account> {
    if (this.mockMode) {
      return of({
        id: accountId,
        accountNumber: '1234567890',
        accountType: 'SAVINGS',
        balance: 1000.00,
        isActive: true
      }).pipe(delay(300));
    }
    return this.http.get<Account>(`${this.baseUrl}/accounts/${accountId}`, { headers: this.getHeaders() });
  }

  // Transaction endpoints
  deposit(accountId: number, request: TransactionRequest): Observable<Transaction> {
    if (this.mockMode) {
      const mockTransaction = {
        id: Date.now(),
        transactionType: 'DEPOSIT',
        type: 'DEPOSIT',
        amount: request.amount,
        description: request.description,
        transactionDate: new Date().toISOString(),
        date: new Date().toISOString(),
        status: 'COMPLETED',
        balance: 1000 + request.amount
      };
      return of(mockTransaction).pipe(delay(500));
    }
    return this.http.post<Transaction>(`${this.baseUrl}/transactions/deposit/${accountId}`, request, { headers: this.getHeaders() })
      .pipe(map(transaction => this.addCompatibilityFields(transaction)));
  }

  withdraw(accountId: number, request: TransactionRequest): Observable<Transaction> {
    if (this.mockMode) {
      const mockTransaction = {
        id: Date.now(),
        transactionType: 'WITHDRAWAL',
        type: 'WITHDRAWAL',
        amount: request.amount,
        description: request.description,
        transactionDate: new Date().toISOString(),
        date: new Date().toISOString(),
        status: 'COMPLETED',
        balance: 1000 - request.amount
      };
      return of(mockTransaction).pipe(delay(500));
    }
    return this.http.post<Transaction>(`${this.baseUrl}/transactions/withdraw/${accountId}`, request, { headers: this.getHeaders() })
      .pipe(map(transaction => this.addCompatibilityFields(transaction)));
  }

  transfer(fromAccountId: number, request: TransactionRequest): Observable<Transaction> {
    if (this.mockMode) {
      const mockTransaction = {
        id: Date.now(),
        transactionType: 'TRANSFER',
        type: 'TRANSFER',
        amount: request.amount,
        description: request.description,
        transactionDate: new Date().toISOString(),
        date: new Date().toISOString(),
        status: 'COMPLETED',
        balance: 1000 - request.amount,
        toAccount: request.toAccountNumber
      };
      return of(mockTransaction).pipe(delay(500));
    }
    return this.http.post<Transaction>(`${this.baseUrl}/transactions/transfer/${fromAccountId}`, request, { headers: this.getHeaders() })
      .pipe(map(transaction => this.addCompatibilityFields(transaction)));
  }

  getTransactions(accountId: number): Observable<Transaction[]> {
    if (this.mockMode) {
      const mockTransactions = [
        {
          id: 1,
          transactionType: 'DEPOSIT',
          type: 'DEPOSIT',
          amount: 500,
          description: 'Initial deposit',
          transactionDate: new Date(Date.now() - 86400000).toISOString(),
          date: new Date(Date.now() - 86400000).toISOString(),
          status: 'COMPLETED',
          balance: 500
        },
        {
          id: 2,
          transactionType: 'WITHDRAWAL',
          type: 'WITHDRAWAL',
          amount: 100,
          description: 'ATM withdrawal',
          transactionDate: new Date(Date.now() - 43200000).toISOString(),
          date: new Date(Date.now() - 43200000).toISOString(),
          status: 'COMPLETED',
          balance: 400
        }
      ];
      return of(mockTransactions).pipe(delay(300));
    }
    return this.http.get<Transaction[]>(`${this.baseUrl}/transactions/account/${accountId}`, { headers: this.getHeaders() })
      .pipe(map(transactions => transactions.map(t => this.addCompatibilityFields(t))));
  }

  // Dashboard endpoint
  getDashboard(): Observable<any> {
    if (this.mockMode) {
      return of({
        user: { firstName: 'John', lastName: 'Doe' },
        account: { balance: 1000, accountNumber: '1234567890' },
        recentTransactions: []
      }).pipe(delay(300));
    }
    return this.http.get<any>(`${this.baseUrl}/dashboard`, { headers: this.getHeaders() });
  }

  // Test endpoint
  testConnection(): Observable<any> {
    return this.http.get(`${this.baseUrl}/test/ping`);
  }

  // Token management
  setToken(token: string): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('token', token);
    }
    this.tokenSubject.next(token);
  }

  removeToken(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('token');
    }
    this.tokenSubject.next(null);
    this.userSubject.next(null);
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  // Helper method to add compatibility fields
  private addCompatibilityFields(transaction: any): Transaction {
    return {
      ...transaction,
      type: transaction.transactionType,
      date: transaction.transactionDate,
      fromAccount: transaction.fromAccountId?.toString(),
      toAccount: transaction.toAccountId?.toString(),
      balance: 0 // This would need to be calculated or provided by backend
    };
  }
}