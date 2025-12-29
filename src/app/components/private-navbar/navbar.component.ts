import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ApiService, User, Account } from '../../api.service';
import { DataService } from '../../data.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-private-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class PrivateNavbarComponent implements OnInit, OnDestroy {

  private router = inject(Router);
  private apiService = inject(ApiService);
  private dataService = inject(DataService);
  
  isMobileMenuOpen = false;
  user: User | null = null;
  primaryAccount: Account | null = null;
  
  private subscriptions: Subscription[] = [];

  ngOnInit() {
    // Subscribe to data changes
    this.subscriptions.push(
      this.dataService.user$.subscribe(user => this.user = user),
      this.dataService.account$.subscribe(account => this.primaryAccount = account)
    );
    
    // Initial load
    this.dataService.refreshAllData();
  }

  ngOnDestroy() {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  logout() {
    this.apiService.removeToken();
    this.router.navigate(['/login']);
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }
}
