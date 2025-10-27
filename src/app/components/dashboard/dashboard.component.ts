import { Component, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProductService } from '../../services/product.service';
import { Product, ProductStatus, Rental, Sale } from '../../models/product.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit, OnDestroy {
  currentTime = signal(new Date());
  private timeInterval: any;

  // Dashboard metrics
  totalProducts = computed(() => this.productService.products().length);
  availableProducts = computed(() => this.productService.availableProducts().length);
  fundedProducts = computed(() => this.productService.fundedProducts().length);
  totalRevenue = computed(() => this.productService.totalRevenue());
  activeRentals = computed(() => this.productService.activeRentals().length);
  
  // Recent activity
  recentProducts = computed(() => 
    this.productService.products()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
  );

  // Status distribution
  statusDistribution = computed(() => {
    const products = this.productService.products();
    const distribution = {
      available: 0,
      partiallyFunded: 0,
      fullyFunded: 0,
      purchased: 0,
      rented: 0,
      sold: 0
    };

    products.forEach(product => {
      switch (product.status) {
        case ProductStatus.AVAILABLE:
          distribution.available++;
          break;
        case ProductStatus.PARTIALLY_FUNDED:
          distribution.partiallyFunded++;
          break;
        case ProductStatus.FULLY_FUNDED:
          distribution.fullyFunded++;
          break;
        case ProductStatus.PURCHASED:
          distribution.purchased++;
          break;
        case ProductStatus.RENTED:
          distribution.rented++;
          break;
        case ProductStatus.SOLD:
          distribution.sold++;
          break;
      }
    });

    return distribution;
  });

  // Category distribution
  categoryDistribution = computed(() => {
    const products = this.productService.products();
    const categories: { [key: string]: number } = {};
    
    products.forEach(product => {
      categories[product.category] = (categories[product.category] || 0) + 1;
    });

    return Object.entries(categories)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  });

  // Steam-specific metrics
  gameTypes = computed(() => {
    const products = this.productService.products();
    const types: { [key: string]: number } = {};
    
    products.forEach(product => {
      types[product.gameType] = (types[product.gameType] || 0) + 1;
    });

    return Object.entries(types)
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);
  });

  platforms = computed(() => {
    const products = this.productService.products();
    const platforms: { [key: string]: number } = {};
    
    products.forEach(product => {
      platforms[product.platform] = (platforms[product.platform] || 0) + 1;
    });

    return Object.entries(platforms)
      .map(([platform, count]) => ({ platform, count }))
      .sort((a, b) => b.count - a.count);
  });

  averageSteamRating = computed(() => {
    const products = this.productService.products().filter(p => p.steamRating);
    if (products.length === 0) return 0;
    
    const totalRating = products.reduce((sum, p) => sum + (p.steamRating || 0), 0);
    return totalRating / products.length;
  });

  // Funding progress
  fundingProgress = computed(() => {
    const products = this.productService.products();
    const totalValue = products.reduce((sum, p) => sum + p.buyingPrice, 0);
    const fundedValue = products.reduce((sum, p) => sum + (p.buyingPrice - p.availableShares), 0);
    
    return {
      totalValue,
      fundedValue,
      percentage: totalValue > 0 ? (fundedValue / totalValue) * 100 : 0
    };
  });

  constructor(
    public authService: AuthService,
    public productService: ProductService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Update time every second
    this.timeInterval = setInterval(() => {
      this.currentTime.set(new Date());
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.timeInterval) {
      clearInterval(this.timeInterval);
    }
  }

  logout(): void {
    this.authService.logout();
  }

  formatTime(date: Date): string {
    return date.toLocaleTimeString();
  }

  formatDate(date: Date): string {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  }

  getStatusColor(status: ProductStatus): string {
    switch (status) {
      case ProductStatus.AVAILABLE:
        return 'status-available';
      case ProductStatus.PARTIALLY_FUNDED:
        return 'status-partial';
      case ProductStatus.FULLY_FUNDED:
        return 'status-funded';
      case ProductStatus.PURCHASED:
        return 'status-purchased';
      case ProductStatus.RENTED:
        return 'status-rented';
      case ProductStatus.SOLD:
        return 'status-sold';
      default:
        return 'status-default';
    }
  }

  getStatusLabel(status: ProductStatus): string {
    switch (status) {
      case ProductStatus.AVAILABLE:
        return 'Available';
      case ProductStatus.PARTIALLY_FUNDED:
        return 'Partially Funded';
      case ProductStatus.FULLY_FUNDED:
        return 'Fully Funded';
      case ProductStatus.PURCHASED:
        return 'Purchased';
      case ProductStatus.RENTED:
        return 'Rented';
      case ProductStatus.SOLD:
        return 'Sold';
      default:
        return 'Unknown';
    }
  }

  calculateFundingPercentage(product: Product): number {
    const funded = product.totalShares - product.availableShares;
    return (funded / product.totalShares) * 100;
  }

  navigateToProducts(): void {
    this.router.navigate(['/products']);
  }

  navigateToNewProduct(): void {
    this.router.navigate(['/products/new']);
  }

  viewProduct(product: Product): void {
    this.router.navigate(['/products', product.id]);
  }

  getCategoryPercentage(count: number): number {
    const distribution = this.categoryDistribution();
    if (distribution.length === 0) return 0;
    const maxCount = distribution[0].count;
    return maxCount > 0 ? (count / maxCount) * 100 : 0;
  }
}
