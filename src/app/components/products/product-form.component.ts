import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormArray } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { AuthService } from '../../services/auth.service';
import { ProductFormData, ProductSpecification } from '../../models/product.model';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './product-form.component.html',
  styleUrl: './product-form.component.scss'
})
export class ProductFormComponent implements OnInit {
  productForm: FormGroup;
  isEditMode = signal(false);
  isLoading = signal(false);
  errorMessage = signal<string | null>(null);
  productId: string | null = null;

  categories = [
    'RPG',
    'Action',
    'Adventure',
    'Strategy',
    'Simulation',
    'Sports',
    'Racing',
    'Fighting',
    'Puzzle',
    'Horror',
    'Platformer',
    'Shooter',
    'Hardware',
    'Software',
    'Other'
  ];

  gameTypes = [
    { value: 'game', label: 'Game' },
    { value: 'software', label: 'Software' },
    { value: 'dlc', label: 'DLC' },
    { value: 'bundle', label: 'Bundle' }
  ];

  platforms = [
    { value: 'windows', label: 'Windows' },
    { value: 'mac', label: 'macOS' },
    { value: 'linux', label: 'Linux' },
    { value: 'multi-platform', label: 'Multi-Platform' }
  ];

  constructor(
    private fb: FormBuilder,
    private productService: ProductService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.productForm = this.createForm();
  }

  ngOnInit(): void {
    this.productId = this.route.snapshot.paramMap.get('id');
    if (this.productId) {
      this.isEditMode.set(true);
      this.loadProduct();
    }
  }

  private createForm(): FormGroup {
    return this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      originalPrice: ['', [Validators.required, Validators.min(1)]],
      buyingPrice: ['', [Validators.required, Validators.min(1)]],
      category: ['', Validators.required],
      contactEmail: ['', [Validators.required, Validators.email]],
      tags: [''],
      specifications: this.fb.array([
        this.createSpecificationFormGroup()
      ]),
      // Steam-specific fields
      steamAppId: [''],
      steamUrl: [''],
      gameType: ['game', Validators.required],
      platform: ['multi-platform', Validators.required],
      releaseDate: [''],
      developer: ['', Validators.required],
      publisher: ['', Validators.required],
      steamRating: ['', [Validators.min(0), Validators.max(100)]],
      steamTags: ['']
    });
  }

  private createSpecificationFormGroup(): FormGroup {
    return this.fb.group({
      key: ['', Validators.required],
      value: ['', Validators.required]
    });
  }

  get specifications(): FormArray {
    return this.productForm.get('specifications') as FormArray;
  }

  addSpecification(): void {
    this.specifications.push(this.createSpecificationFormGroup());
  }

  removeSpecification(index: number): void {
    if (this.specifications.length > 1) {
      this.specifications.removeAt(index);
    }
  }

  private loadProduct(): void {
    if (!this.productId) return;

    const product = this.productService.getProductById(this.productId);
    if (product) {
      this.productForm.patchValue({
        name: product.name,
        description: product.description,
        originalPrice: product.originalPrice,
        buyingPrice: product.buyingPrice,
        category: product.category,
        contactEmail: product.contactEmail,
        tags: product.tags.join(', '),
        // Steam-specific fields
        steamAppId: product.steamAppId || '',
        steamUrl: product.steamUrl || '',
        gameType: product.gameType,
        platform: product.platform,
        releaseDate: product.releaseDate ? product.releaseDate.toISOString().split('T')[0] : '',
        developer: product.developer,
        publisher: product.publisher,
        steamRating: product.steamRating || '',
        steamTags: product.steamTags.join(', ')
      });

      // Clear existing specifications and add product specifications
      this.specifications.clear();
      product.specifications.forEach(spec => {
        this.specifications.push(this.fb.group({
          key: [spec.key, Validators.required],
          value: [spec.value, Validators.required]
        }));
      });
    }
  }

  async onSubmit(): Promise<void> {
    if (this.productForm.valid) {
      this.isLoading.set(true);
      this.errorMessage.set(null);

      try {
        const formValue = this.productForm.value;
        
        // Parse tags
        const tags = formValue.tags
          ? formValue.tags.split(',').map((tag: string) => tag.trim()).filter((tag: string) => tag)
          : [];

        // Parse specifications
        const specifications: ProductSpecification[] = formValue.specifications
          .filter((spec: any) => spec.key && spec.value)
          .map((spec: any) => ({
            key: spec.key.trim(),
            value: spec.value.trim()
          }));

        // Parse Steam tags
        const steamTags = formValue.steamTags
          ? formValue.steamTags.split(',').map((tag: string) => tag.trim()).filter((tag: string) => tag)
          : [];

        const productData: ProductFormData = {
          name: formValue.name.trim(),
          description: formValue.description.trim(),
          originalPrice: Number(formValue.originalPrice),
          buyingPrice: Number(formValue.buyingPrice),
          category: formValue.category,
          images: [], // File upload will be handled separately
          specifications,
          contactEmail: formValue.contactEmail.trim(),
          tags,
          // Steam-specific fields
          steamAppId: formValue.steamAppId?.trim() || undefined,
          steamUrl: formValue.steamUrl?.trim() || undefined,
          gameType: formValue.gameType,
          platform: formValue.platform,
          releaseDate: formValue.releaseDate ? new Date(formValue.releaseDate) : undefined,
          developer: formValue.developer.trim(),
          publisher: formValue.publisher.trim(),
          steamRating: formValue.steamRating ? Number(formValue.steamRating) : undefined,
          steamTags
        };

        if (this.isEditMode()) {
          // Update existing product
          const updatedProduct = await this.productService.updateProduct(this.productId!, {
            name: productData.name,
            description: productData.description,
            originalPrice: productData.originalPrice,
            buyingPrice: productData.buyingPrice,
            category: productData.category,
            specifications: productData.specifications,
            contactEmail: productData.contactEmail,
            tags: productData.tags
          });

          if (updatedProduct) {
            this.router.navigate(['/products', updatedProduct.id]);
          } else {
            this.errorMessage.set('Failed to update product');
          }
        } else {
          // Create new product
          const currentUser = this.authService.user();
          if (!currentUser) {
            this.errorMessage.set('User not authenticated');
            return;
          }

          const newProduct = await this.productService.createProduct(productData, currentUser.id);
          this.router.navigate(['/products', newProduct.id]);
        }
      } catch (error) {
        console.error('Error saving product:', error);
        this.errorMessage.set('An error occurred while saving the product');
      } finally {
        this.isLoading.set(false);
      }
    } else {
      this.markFormGroupTouched();
    }
  }

  private markFormGroupTouched(): void {
    Object.keys(this.productForm.controls).forEach(key => {
      const control = this.productForm.get(key);
      control?.markAsTouched();
    });
  }

  getFieldError(fieldName: string): string | null {
    const field = this.productForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) {
        return `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} is required`;
      }
      if (field.errors['email']) {
        return 'Please enter a valid email address';
      }
      if (field.errors['minlength']) {
        return `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} must be at least ${field.errors['minlength'].requiredLength} characters`;
      }
      if (field.errors['min']) {
        return `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} must be greater than 0`;
      }
    }
    return null;
  }

  getSpecificationError(index: number, fieldName: string): string | null {
    const specGroup = this.specifications.at(index);
    const field = specGroup?.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) {
        return `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} is required`;
      }
    }
    return null;
  }

  onCancel(): void {
    if (this.isEditMode()) {
      this.router.navigate(['/products', this.productId]);
    } else {
      this.router.navigate(['/products']);
    }
  }
}
