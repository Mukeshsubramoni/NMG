export interface Product {
  id: string;
  name: string;
  description: string;
  originalPrice: number;
  buyingPrice: number;
  category: string;
  images: string[];
  specifications: ProductSpecification[];
  status: ProductStatus;
  adminShares: AdminShare[];
  totalShares: number;
  availableShares: number;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string; // Admin ID who created the product
  contactEmail: string;
  tags: string[];
  // Steam-specific properties
  steamAppId?: string;
  steamUrl?: string;
  gameType: 'game' | 'software' | 'dlc' | 'bundle';
  platform: 'windows' | 'mac' | 'linux' | 'multi-platform';
  releaseDate?: Date;
  developer: string;
  publisher: string;
  steamRating?: number;
  steamTags: string[];
}

export interface ProductSpecification {
  key: string;
  value: string;
}

export interface AdminShare {
  adminId: string;
  adminName: string;
  adminEmail: string;
  shareAmount: number;
  sharePercentage: number;
  status: ShareStatus;
  purchasedAt: Date;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: Address;
  createdAt: Date;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export interface Rental {
  id: string;
  productId: string;
  customerId: string;
  startDate: Date;
  endDate: Date;
  rentalPrice: number;
  status: RentalStatus;
  createdAt: Date;
  notes?: string;
}

export interface Sale {
  id: string;
  productId: string;
  customerId: string;
  salePrice: number;
  soldAt: Date;
  status: SaleStatus;
  paymentMethod: string;
  notes?: string;
}

export enum ProductStatus {
  DRAFT = 'draft',
  AVAILABLE = 'available',
  PARTIALLY_FUNDED = 'partially_funded',
  FULLY_FUNDED = 'fully_funded',
  PURCHASED = 'purchased',
  RENTED = 'rented',
  SOLD = 'sold',
  ARCHIVED = 'archived'
}

export enum ShareStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  PAID = 'paid',
  CANCELLED = 'cancelled'
}

export enum RentalStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  OVERDUE = 'overdue'
}

export enum SaleStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded'
}

export interface ProductFormData {
  name: string;
  description: string;
  originalPrice: number;
  buyingPrice: number;
  category: string;
  images: File[];
  specifications: ProductSpecification[];
  contactEmail: string;
  tags: string[];
  // Steam-specific form data
  steamAppId?: string;
  steamUrl?: string;
  gameType: 'game' | 'software' | 'dlc' | 'bundle';
  platform: 'windows' | 'mac' | 'linux' | 'multi-platform';
  releaseDate?: Date;
  developer: string;
  publisher: string;
  steamRating?: number;
  steamTags: string[];
}

export interface ShareRequest {
  productId: string;
  shareAmount: number;
  adminId: string;
}
