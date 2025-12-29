import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService, User, Account, Transaction } from '../../api.service';

@Component({
  selector: 'app-dashboard.component',
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  user: User | null = null;
  accounts: Account[] = [];
  primaryAccount: Account | null = null;
  recentTransactions: Transaction[] = [];
  isLoading: boolean = true;
  error: string = '';

  private apiService = inject(ApiService);

  ngOnInit(): void {
    this.loadDashboardData();
    
    // Force loading completion after 5 seconds
    setTimeout(() => {
      if (this.isLoading) {
        this.isLoading = false;
        if (!this.user) {
          this.error = 'Unable to connect to server. Please check if backend is running.';
        }
      }
    }, 5000);
  }

  loadDashboardData(): void {
    this.isLoading = true;
    this.error = '';
    
    this.apiService.getUserProfile().subscribe({
      next: (user) => {
        this.user = user;
        this.loadAccounts();
      },
      error: (err) => {
        this.error = 'Failed to load user profile';
        this.isLoading = false;
      }
    });
  }

  loadAccounts(): void {
    this.apiService.getAccounts().subscribe({
      next: (accounts) => {
        this.accounts = accounts;
        if (accounts.length > 0) {
          this.primaryAccount = accounts[0];
          this.loadTransactions();
        } else {
          this.createDefaultAccount();
        }
      },
      error: (err) => {
        this.createDefaultAccount();
      }
    });
  }

  createDefaultAccount(): void {
    this.apiService.createAccount('SAVINGS').subscribe({
      next: (account) => {
        this.accounts = [account];
        this.primaryAccount = account;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Failed to create account';
        this.isLoading = false;
      }
    });
  }

  loadTransactions(): void {
    if (this.primaryAccount) {
      this.apiService.getTransactions(this.primaryAccount.id).subscribe({
        next: (transactions) => {
          this.recentTransactions = transactions.slice(0, 5);
          this.isLoading = false;
        },
        error: (err) => {
          this.recentTransactions = [];
          this.isLoading = false;
        }
      });
    } else {
      this.isLoading = false;
    }
  }

  getTotalDeposits(): number {
    return this.recentTransactions
      .filter(t => t.transactionType === 'DEPOSIT')
      .reduce((sum, t) => sum + t.amount, 0);
  }

  getTotalWithdrawals(): number {
    return this.recentTransactions
      .filter(t => t.transactionType === 'WITHDRAWAL')
      .reduce((sum, t) => sum + t.amount, 0);
  }

  getTotalTransfers(): number {
    return this.recentTransactions
      .filter(t => t.transactionType === 'TRANSFER')
      .reduce((sum, t) => sum + t.amount, 0);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  formatDate(dateString: string): string {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(dateString));
  }

  getTransactionTypeIcon(type: string): string {
    switch (type) {
      case 'DEPOSIT':
        return '⬆️';
      case 'WITHDRAWAL':
        return '⬇️';
      case 'TRANSFER':
        return '🔄';
      default:
        return '💳';
    }
  }

  getTransactionTypeClass(type: string): string {
    switch (type) {
      case 'DEPOSIT':
        return 'transaction-deposit';
      case 'WITHDRAWAL':
        return 'transaction-withdraw';
      case 'TRANSFER':
        return 'transaction-transfer';
      default:
        return '';
    }
  }
}
