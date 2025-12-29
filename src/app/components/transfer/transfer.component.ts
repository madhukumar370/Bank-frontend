import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, Account } from '../../api.service';

@Component({
  selector: 'app-transfer.component',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './transfer.component.html',
  styleUrl: './transfer.component.css',
})
export class TransferComponent implements OnInit {
  transferForm: FormGroup;
  isLoading: boolean = false;
  message: string = '';
  messageType: 'success' | 'error' | '' = '';
  primaryAccount: Account | null = null;
  currentBalance: number = 0;
  recipientUser: any = null;
  availableAccounts: Account[] = [];

  private fb = inject(FormBuilder);
  private apiService = inject(ApiService);
  private router = inject(Router);

  constructor() {
    this.transferForm = this.fb.group({
      toAccount: ['', [Validators.required]],
      amount: ['', [Validators.required, Validators.min(0.01), Validators.max(999999.99)]],
      description: ['Transfer', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]]
    });
  }

  ngOnInit(): void {
    // Get user's primary account
    this.apiService.getAccounts().subscribe({
      next: (accounts) => {
        if (accounts.length > 0) {
          this.primaryAccount = accounts[0];
          this.currentBalance = accounts[0].balance;
          this.availableAccounts = accounts;
        }
      },
      error: (err) => console.error('Failed to load accounts:', err)
    });
  }

  get toAccount() {
    return this.transferForm.get('toAccount');
  }

  get amount() {
    return this.transferForm.get('amount');
  }

  get description() {
    return this.transferForm.get('description');
  }

  onSubmit(): void {
    if (this.transferForm.valid && !this.isLoading) {
      this.isLoading = true;
      this.message = '';
      this.messageType = '';

      const toAccountNumber = this.transferForm.value.toAccount;
      const amount = parseFloat(this.transferForm.value.amount);
      const description = this.transferForm.value.description;

      if (!this.primaryAccount) {
        // Get account first
        this.apiService.getAccounts().subscribe({
          next: (accounts) => {
            if (accounts.length > 0) {
              this.primaryAccount = accounts[0];
              this.currentBalance = accounts[0].balance;
              this.performTransfer(toAccountNumber, amount, description);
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
        this.performTransfer(toAccountNumber, amount, description);
      }
    } else {
      this.markFormGroupTouched();
    }
  }

  private performTransfer(toAccountNumber: string, amount: number, description: string): void {
    if (!this.primaryAccount) return;
    
    // Validate account number
    if (!toAccountNumber || toAccountNumber.trim().length === 0) {
      this.message = 'Please enter a recipient account number.';
      this.messageType = 'error';
      this.isLoading = false;
      return;
    }
    
    // Check balance
    if (amount > this.currentBalance) {
      this.message = 'Insufficient balance for this transfer.';
      this.messageType = 'error';
      this.isLoading = false;
      return;
    }
    
    const transferRequest = {
      amount: amount,
      description: description,
      toAccountNumber: toAccountNumber.trim()
    };
    
    this.apiService.transfer(this.primaryAccount.id, transferRequest).subscribe({
      next: (transaction) => {
        this.message = `Transfer successful! Amount: $${amount.toFixed(2)} sent to ${toAccountNumber}`;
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
        this.transferForm.reset({
          toAccount: '',
          amount: '',
          description: 'Transfer'
        });
        this.recipientUser = null;

        // Redirect after 2 seconds
        setTimeout(() => {
          this.router.navigate(['/app/dashboard']);
        }, 2000);
        
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Transfer failed:', err);
        let errorMessage = 'Transfer failed. Please try again.';
        
        if (err.error) {
          if (typeof err.error === 'string') {
            errorMessage = err.error;
          } else if (err.error.message) {
            errorMessage = err.error.message;
          }
        }
        
        this.message = errorMessage;
        this.messageType = 'error';
        this.isLoading = false;
      }
    });
  }

  private markFormGroupTouched(): void {
    Object.keys(this.transferForm.controls).forEach(key => {
      const control = this.transferForm.get(key);
      control?.markAsTouched();
    });
  }

  getErrorMessage(fieldName: string): string {
    const control = this.transferForm.get(fieldName);
    if (control?.hasError('required')) {
      return `${fieldName === 'toAccount' ? 'Recipient account number' : fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} is required`;
    }
    if (control?.hasError('min')) {
      return 'Amount must be at least $0.01';
    }
    if (control?.hasError('max')) {
      return 'Amount cannot exceed $999,999.99';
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

  // Helper methods for template
  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  wouldExceedBalance(): boolean {
    const amount = parseFloat(this.transferForm.value.amount || '0');
    return this.primaryAccount ? amount > this.primaryAccount.balance : false;
  }

  getNewBalance(): number {
    const amount = parseFloat(this.transferForm.value.amount || '0');
    return this.primaryAccount ? this.primaryAccount.balance - amount : 0;
  }

  onAccountInput(event: any): void {
    const value = event.target.value;
    // Check if account number looks valid (starts with ACC and has digits)
    if (value.length >= 10 && value.startsWith('ACC')) {
      this.recipientUser = { fullName: 'Valid Account', email: 'account@bank.com' };
    } else {
      this.recipientUser = null;
    }
  }

  onAmountInput(event: any): void {
    let value = event.target.value;
    value = value.replace(/[^0-9.]/g, '');
    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }
    if (parts[1] && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }
    this.transferForm.patchValue({ amount: value }, { emitEvent: false });
  }

  findRecipient(): void {
    // Mock implementation
    this.recipientUser = { fullName: 'Mock User', email: 'mock@example.com' };
  }

  formatAccountNumber(accountNumber: string): string {
    // Format account number with spaces for readability
    return accountNumber.replace(/(\d{4})(?=\d)/g, '$1 ');
  }
}
