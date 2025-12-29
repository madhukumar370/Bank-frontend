import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ApiService, User, Account } from './api.service';

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private userSubject = new BehaviorSubject<User | null>(null);
  private accountSubject = new BehaviorSubject<Account | null>(null);

  public user$ = this.userSubject.asObservable();
  public account$ = this.accountSubject.asObservable();

  constructor(private apiService: ApiService) {}

  refreshUserData(): void {
    this.apiService.getUserProfile().subscribe({
      next: (user) => this.userSubject.next(user),
      error: (err) => console.error('Failed to refresh user:', err)
    });
  }

  refreshAccountData(): void {
    this.apiService.getAccounts().subscribe({
      next: (accounts) => {
        if (accounts.length > 0) {
          this.accountSubject.next(accounts[0]);
        }
      },
      error: (err) => console.error('Failed to refresh account:', err)
    });
  }

  refreshAllData(): void {
    this.refreshUserData();
    this.refreshAccountData();
  }

  getCurrentUser(): User | null {
    return this.userSubject.value;
  }

  getCurrentAccount(): Account | null {
    return this.accountSubject.value;
  }
}