import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, Account } from '../../api.service';

@Component({
  selector: 'app-withdraw.component',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './withdraw.component.html',
  styleUrl: './withdraw.component.css',
})
export class WithdrawComponent implements OnInit {
  withdrawForm: FormGroup;
  isLoading: boolean = false;
  message: string = '';
  messageType: 'success' | 'error' | '' = '';
  primaryAccount: Account | null = null;
  currentBalance: number = 0;

  private fb = inject(FormBuilder);
  private apiService = inject(ApiService);
  private router = inject(Router);

  constructor() {
    this.withdrawForm = this.fb.group({
      amount: ['', [Validators.required, Validators.min(0.01), Validators.max(999999.99)]],
      description: ['Withdrawal', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]]
    });
  }

  ngOnInit(): void {
    // Get user's primary account
    this.apiService.getAccounts().subscribe({
      next: (accounts) => {
        if (accounts.length > 0) {
          this.primaryAccount = accounts[0];
          this.currentBalance = accounts[0].balance;
        }
      },
      error: (err) => console.error('Failed to load accounts:', err)
    });
  }

  get amount() {
    return this.withdrawForm.get('amount');
  }

  get description() {
    return this.withdrawForm.get('description');
  }

  onAmountInput(event: any): void {
    let value = event.target.value;
    // Remove non-numeric characters except decimal point
    value = value.replace(/[^0-9.]/g, '');
    // Ensure only one decimal point
    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }
    // Limit to 2 decimal places
    if (parts[1] && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }
    this.withdrawForm.patchValue({ amount: value }, { emitEvent: false });
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  }

  onSubmit(): void {
    if (this.withdrawForm.valid && !this.isLoading) {
      this.isLoading = true;
      this.message = '';
      this.messageType = '';

      const amount = parseFloat(this.withdrawForm.value.amount);
      const description = this.withdrawForm.value.description;

      if (!this.primaryAccount) {
        // Get account first
        this.apiService.getAccounts().subscribe({
          next: (accounts) => {
            if (accounts.length > 0) {
              this.primaryAccount = accounts[0];
              this.currentBalance = accounts[0].balance;
              this.performWithdrawal(amount, description);
            } else {
              this.message = 'No account found. Please contact support.';
              this.messageType = 'error';
              this.isLoading = false;
            }
          },
          error: (err) => {
            this.message = 'Failed to get account information.';
            this.messageType = 'error';
            this.isLoading = false;
          }
        });
      } else {
        this.performWithdrawal(amount, description);
      }
    } else {
      this.markFormGroupTouched();
    }
  }

  private performWithdrawal(amount: number, description: string): void {
    if (!this.primaryAccount) return;
    
    // Check balance
    if (amount > this.currentBalance) {
      this.message = 'Insufficient balance for this withdrawal.';
      this.messageType = 'error';
      this.isLoading = false;
      return;
    }
    
    this.apiService.withdraw(this.primaryAccount.id, { amount, description }).subscribe({
      next: (transaction) => {
        this.message = `Withdrawal successful! Amount: $${amount.toFixed(2)}`;
        this.messageType = 'success';
        
        // Refresh account data
        this.apiService.getAccounts().subscribe({
          next: (accounts) => {
            if (accounts.length > 0) {
              this.primaryAccount = accounts[0];
              this.currentBalance = accounts[0].balance;
            }
          }
        });
        
        // Reset form
        this.withdrawForm.reset({
          amount: '',
          description: 'Withdrawal'
        });

        // Redirect after 2 seconds
        setTimeout(() => {
          this.router.navigate(['/app/dashboard']);
        }, 2000);
        
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Withdrawal failed:', err);
        this.message = err.error?.message || 'Withdrawal failed. Please try again.';
        this.messageType = 'error';
        this.isLoading = false;
      }
    });
  }

  private markFormGroupTouched(): void {
    Object.keys(this.withdrawForm.controls).forEach(key => {
      const control = this.withdrawForm.get(key);
      control?.markAsTouched();
    });
  }

  getErrorMessage(fieldName: string): string {
    const control = this.withdrawForm.get(fieldName);
    if (control?.hasError('required')) {
      return `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} is required`;
    }
    if (control?.hasError('min')) {
      return 'Amount must be at least ₹0.01';
    }
    if (control?.hasError('max')) {
      return 'Amount cannot exceed ₹9,99,999.99';
    }
    if (control?.hasError('minlength')) {
      return 'Description must be at least 3 characters';
    }
    if (control?.hasError('maxlength')) {
      return 'Description cannot exceed 100 characters';
    }
    return '';
  }

  goBack(): void {
    this.router.navigate(['/app/dashboard']);
  }

  // Helper method to check if withdrawal would exceed balance
  wouldExceedBalance(): boolean {
    const amount = parseFloat(this.withdrawForm.value.amount || '0');
    return this.primaryAccount ? amount > this.primaryAccount.balance : false;
  }

  // Helper method to get new balance after withdrawal
  getNewBalance(): number {
    const amount = parseFloat(this.withdrawForm.value.amount || '0');
    return this.primaryAccount ? this.primaryAccount.balance - amount : 0;
  }
}
