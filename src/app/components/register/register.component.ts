import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ApiService, RegisterRequest } from '../../api.service';


@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent implements OnInit {
  registerForm!: FormGroup;
  isSubmitting = false;
  error = '';
  success = '';

  // inject() style (Angular standalone best practice)
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private apiService = inject(ApiService);

  ngOnInit(): void {
    this.registerForm = this.fb.group({
      username: ['', [Validators.required]],
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      phone: ['', [Validators.required]],
      address: [''],
      city: [''],
      state: [''],
      zipCode: ['']
    });
  }

  // convenience getters for template
  get username() { return this.registerForm.get('username'); }
  get firstName() { return this.registerForm.get('firstName'); }
  get lastName() { return this.registerForm.get('lastName'); }
  get email() { return this.registerForm.get('email'); }
  get password() { return this.registerForm.get('password'); }
  get phone() { return this.registerForm.get('phone'); }
  get address() { return this.registerForm.get('address'); }
  get city() { return this.registerForm.get('city'); }
  get state() { return this.registerForm.get('state'); }
  get zipCode() { return this.registerForm.get('zipCode'); }

  onSubmit(): void {
    this.error = '';
    this.success = '';

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.error = 'Please fix validation errors and try again.';
      return;
    }

    this.isSubmitting = true;

    const userData: RegisterRequest = this.registerForm.value;

    this.apiService.register(userData).subscribe({
      next: (res: any) => {
        console.log('Registration successful', res);
        
        // Store JWT token
        this.apiService.setToken(res.token);
        
        this.success = 'Registration successful! Redirecting to dashboard...';
        this.registerForm.reset();
        setTimeout(() => {
          this.router.navigate(['/app/dashboard']);
        }, 1500);
      },
      error: (err: any) => {
        console.error('Registration failed', err);
        const apiMsg = err?.error?.message || err?.message;
        this.error = apiMsg ? `Registration failed: ${apiMsg}` : 'Registration failed ❌';
      },
      complete: () => {
        this.isSubmitting = false;
      }
    });
  }
}
