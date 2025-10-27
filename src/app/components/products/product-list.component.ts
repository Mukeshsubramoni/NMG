import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { Product, ProductStatus } from '../../models/product.model';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss'
})
export class ProductListComponent {
  selectedCategory = signal<string>('all');
  selectedStatus = signal<ProductStatus | 'all'>('all');
  searchQuery = signal<string>('');

  // Make ProductStatus available in template
  ProductStatus = ProductStatus;

  constructor(
    public productService: ProductService,
    private router: Router
  ) {}

  // Computed filtered products
  filteredProducts = computed(() => {
    let products = this.productService.products();

    // Filter by category
    if (this.selectedCategory() !== 'all') {
      products = products.filter(p => p.category === this.selectedCategory());
    }

    // Filter by status
    if (this.selectedStatus() !== 'all') {
      products = products.filter(p => p.status === this.selectedStatus());
    }

    // Filter by search query
    if (this.searchQuery()) {
      const query = this.searchQuery().toLowerCase();
      products = products.filter(p => 
        p.name.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.tags.some(tag => tag.toLowerCase().includes(query))
      );
    }

    return products;
  });

  // Get unique categories
  categories = computed(() => {
    const cats = this.productService.products().map(p => p.category);
    return ['all', ...Array.from(new Set(cats))];
  });

  // Status options
  statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: ProductStatus.AVAILABLE, label: 'Available' },
    { value: ProductStatus.PARTIALLY_FUNDED, label: 'Partially Funded' },
    { value: ProductStatus.FULLY_FUNDED, label: 'Fully Funded' },
    { value: ProductStatus.PURCHASED, label: 'Purchased' },
    { value: ProductStatus.RENTED, label: 'Rented' },
    { value: ProductStatus.SOLD, label: 'Sold' }
  ];

  onCategoryChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.selectedCategory.set(target.value);
  }

  onStatusChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.selectedStatus.set(target.value as ProductStatus | 'all');
  }

  onSearchChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
  }

  viewProduct(product: Product): void {
    this.router.navigate(['/products', product.id]);
  }

  editProduct(product: Product): void {
    this.router.navigate(['/products', product.id, 'edit']);
  }

  requestShare(product: Product): void {
    this.router.navigate(['/products', product.id, 'share']);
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

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  }

  calculateFundingPercentage(product: Product): number {
    const funded = product.totalShares - product.availableShares;
    return (funded / product.totalShares) * 100;
  }
}
