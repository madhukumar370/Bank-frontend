import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ApiService, LoginRequest } from '../../api.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {

  loginForm!: FormGroup;
  isSubmitting = false;
  error = '';
  success = '';

  // Angular standalone inject style
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private apiService = inject(ApiService);

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      username: ['', [Validators.required]], // Empty for real user input
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
    
    // Test API connection
    this.apiService.testConnection().subscribe({
      next: (res) => console.log('Backend connection test:', res),
      error: (err) => console.error('Backend connection failed:', err)
    });
  }

  // getters for template
  get username() {
    return this.loginForm.get('username');
  }

  get password() {
    return this.loginForm.get('password');
  }

  onSubmit(): void {
    this.error = '';
    this.success = '';

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.error = 'Please fix validation errors and try again.';
      return;
    }

    this.isSubmitting = true;

    const credentials: LoginRequest = this.loginForm.value;

    this.apiService.login(credentials).subscribe({
      next: (res: any) => {
        console.log('Login successful', res);
        
        // Store JWT token
        this.apiService.setToken(res.token);
        
        // Get user profile and create account if needed
        this.apiService.getUserProfile().subscribe({
          next: (user) => {
            console.log('User profile:', user);
            
            // Check if user has accounts, if not create one
            this.apiService.getAccounts().subscribe({
              next: (accounts) => {
                if (accounts.length === 0) {
                  // Auto-create savings account
                  this.apiService.createAccount('SAVINGS').subscribe({
                    next: (account) => {
                      console.log('Auto-created account:', account);
                      this.success = `Welcome ${user.firstName}! Account ${account.accountNumber} created.`;
                      setTimeout(() => {
                        this.router.navigate(['/app/dashboard']);
                      }, 2000);
                    },
                    error: (err) => console.error('Account creation failed:', err)
                  });
                } else {
                  this.success = `Welcome back ${user.firstName}! Account: ${accounts[0].accountNumber}`;
                  setTimeout(() => {
                    this.router.navigate(['/app/dashboard']);
                  }, 1500);
                }
              },
              error: (err) => console.error('Failed to get accounts:', err)
            });
          },
          error: (err) => console.error('Failed to get user profile:', err)
        });
        
        this.loginForm.reset();
      },
      error: (err: any) => {
        console.error('Login failed', err);
        console.error('Error details:', err.error);
        const apiMsg = err?.error || err?.message;
        this.error = apiMsg ? `${apiMsg}` : 'Login failed. Please check your credentials.';
      },
      complete: () => {
        this.isSubmitting = false;
      }
    });
  }

  // Helper method for quick testing
  quickLogin() {
    this.loginForm.patchValue({
      username: '',
      password: ''
    });
  }
}
