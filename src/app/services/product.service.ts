import { Injectable, signal, computed } from '@angular/core';
import { 
  Product, 
  ProductFormData, 
  ProductStatus, 
  ShareRequest, 
  AdminShare, 
  ShareStatus,
  Customer,
  Rental,
  Sale,
  RentalStatus,
  SaleStatus
} from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private _products = signal<Product[]>([]);
  private _customers = signal<Customer[]>([]);
  private _rentals = signal<Rental[]>([]);
  private _sales = signal<Sale[]>([]);

  // Public readonly signals
  public readonly products = this._products.asReadonly();
  public readonly customers = this._customers.asReadonly();
  public readonly rentals = this._rentals.asReadonly();
  public readonly sales = this._sales.asReadonly();

  // Computed signals
  public readonly availableProducts = computed(() => 
    this._products().filter(p => p.status === ProductStatus.AVAILABLE)
  );

  public readonly fundedProducts = computed(() => 
    this._products().filter(p => p.status === ProductStatus.FULLY_FUNDED)
  );

  public readonly totalRevenue = computed(() => 
    this._sales().reduce((sum, sale) => sum + sale.salePrice, 0) +
    this._rentals().reduce((sum, rental) => sum + rental.rentalPrice, 0)
  );

  public readonly activeRentals = computed(() => 
    this._rentals().filter(r => r.status === RentalStatus.ACTIVE)
  );

  constructor() {
    this.initializeMockData();
  }

  // Product Management
  async createProduct(productData: ProductFormData, createdBy: string): Promise<Product> {
    const newProduct: Product = {
      id: this.generateId(),
      name: productData.name,
      description: productData.description,
      originalPrice: productData.originalPrice,
      buyingPrice: productData.buyingPrice,
      category: productData.category,
      images: [], // Will be handled by file upload service
      specifications: productData.specifications,
      status: ProductStatus.AVAILABLE,
      adminShares: [],
      totalShares: productData.buyingPrice,
      availableShares: productData.buyingPrice,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy,
      contactEmail: productData.contactEmail,
      tags: productData.tags,
      // Steam-specific fields
      steamAppId: productData.steamAppId,
      steamUrl: productData.steamUrl,
      gameType: productData.gameType,
      platform: productData.platform,
      releaseDate: productData.releaseDate,
      developer: productData.developer,
      publisher: productData.publisher,
      steamRating: productData.steamRating,
      steamTags: productData.steamTags
    };

    this._products.update(products => [...products, newProduct]);
    return newProduct;
  }

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product | null> {
    const product = this._products().find(p => p.id === id);
    if (!product) return null;

    const updatedProduct = {
      ...product,
      ...updates,
      updatedAt: new Date()
    };

    this._products.update(products => 
      products.map(p => p.id === id ? updatedProduct : p)
    );

    return updatedProduct;
  }

  async deleteProduct(id: string): Promise<boolean> {
    const product = this._products().find(p => p.id === id);
    if (!product || product.adminShares.length > 0) return false;

    this._products.update(products => products.filter(p => p.id !== id));
    return true;
  }

  // Share Management
  async requestShare(shareRequest: ShareRequest): Promise<boolean> {
    const product = this._products().find(p => p.id === shareRequest.productId);
    if (!product || product.availableShares < shareRequest.shareAmount) return false;

    const adminShare: AdminShare = {
      adminId: shareRequest.adminId,
      adminName: 'Current Admin', // This should come from auth service
      adminEmail: 'admin@example.com', // This should come from auth service
      shareAmount: shareRequest.shareAmount,
      sharePercentage: (shareRequest.shareAmount / product.buyingPrice) * 100,
      status: ShareStatus.PENDING,
      purchasedAt: new Date()
    };

    product.adminShares.push(adminShare);
    product.availableShares -= shareRequest.shareAmount;

    // Update product status based on funding
    if (product.availableShares === 0) {
      product.status = ProductStatus.FULLY_FUNDED;
    } else if (product.availableShares < product.buyingPrice) {
      product.status = ProductStatus.PARTIALLY_FUNDED;
    }

    this._products.update(products => 
      products.map(p => p.id === product.id ? product : p)
    );

    return true;
  }

  async confirmShare(productId: string, adminId: string): Promise<boolean> {
    const product = this._products().find(p => p.id === productId);
    if (!product) return false;

    const share = product.adminShares.find(s => s.adminId === adminId);
    if (!share) return false;

    share.status = ShareStatus.CONFIRMED;
    product.updatedAt = new Date();

    this._products.update(products => 
      products.map(p => p.id === product.id ? product : p)
    );

    return true;
  }

  // Customer Management
  async createCustomer(customerData: Omit<Customer, 'id' | 'createdAt'>): Promise<Customer> {
    const newCustomer: Customer = {
      id: this.generateId(),
      ...customerData,
      createdAt: new Date()
    };

    this._customers.update(customers => [...customers, newCustomer]);
    return newCustomer;
  }

  // Rental Management
  async createRental(rentalData: Omit<Rental, 'id' | 'createdAt'>): Promise<Rental> {
    const newRental: Rental = {
      id: this.generateId(),
      ...rentalData,
      createdAt: new Date()
    };

    this._rentals.update(rentals => [...rentals, newRental]);

    // Update product status
    const product = this._products().find(p => p.id === rentalData.productId);
    if (product) {
      product.status = ProductStatus.RENTED;
      this._products.update(products => 
        products.map(p => p.id === product.id ? product : p)
      );
    }

    return newRental;
  }

  // Sale Management
  async createSale(saleData: Omit<Sale, 'id'>): Promise<Sale> {
    const newSale: Sale = {
      id: this.generateId(),
      ...saleData
    };

    this._sales.update(sales => [...sales, newSale]);

    // Update product status
    const product = this._products().find(p => p.id === saleData.productId);
    if (product) {
      product.status = ProductStatus.SOLD;
      this._products.update(products => 
        products.map(p => p.id === product.id ? product : p)
      );
    }

    return newSale;
  }

  // Utility methods
  getProductById(id: string): Product | undefined {
    return this._products().find(p => p.id === id);
  }

  getCustomerById(id: string): Customer | undefined {
    return this._customers().find(c => c.id === id);
  }

  getProductsByCategory(category: string): Product[] {
    return this._products().filter(p => p.category === category);
  }

  getProductsByStatus(status: ProductStatus): Product[] {
    return this._products().filter(p => p.status === status);
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  private initializeMockData(): void {
    // Initialize with Steam games/software mock data
    const mockProducts: Product[] = [
      {
        id: '1',
        name: 'Cyberpunk 2077',
        description: 'An open-world, action-adventure story set in Night City, a megalopolis obsessed with power, glamour and ceaseless body modification.',
        originalPrice: 2999,
        buyingPrice: 1999,
        category: 'RPG',
        images: [],
        specifications: [
          { key: 'Genre', value: 'RPG, Action' },
          { key: 'Developer', value: 'CD PROJEKT RED' },
          { key: 'Publisher', value: 'CD PROJEKT RED' },
          { key: 'Release Date', value: 'December 10, 2020' }
        ],
        status: ProductStatus.AVAILABLE,
        adminShares: [],
        totalShares: 1999,
        availableShares: 1999,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: 'admin1',
        contactEmail: 'gamer1@example.com',
        tags: ['rpg', 'cyberpunk', 'open-world'],
        steamAppId: '1091500',
        steamUrl: 'https://store.steampowered.com/app/1091500/Cyberpunk_2077/',
        gameType: 'game',
        platform: 'multi-platform',
        releaseDate: new Date('2020-12-10'),
        developer: 'CD PROJEKT RED',
        publisher: 'CD PROJEKT RED',
        steamRating: 78,
        steamTags: ['RPG', 'Open World', 'Cyberpunk', 'Futuristic', 'Action']
      },
      {
        id: '2',
        name: 'Baldur\'s Gate 3',
        description: 'Gather your party and return to the Forgotten Realms in a tale of fellowship and betrayal, sacrifice and survival, and the lure of absolute power.',
        originalPrice: 5999,
        buyingPrice: 3999,
        category: 'RPG',
        images: [],
        specifications: [
          { key: 'Genre', value: 'RPG, Strategy' },
          { key: 'Developer', value: 'Larian Studios' },
          { key: 'Publisher', value: 'Larian Studios' },
          { key: 'Release Date', value: 'August 3, 2023' }
        ],
        status: ProductStatus.PARTIALLY_FUNDED,
        adminShares: [
          {
            adminId: 'admin1',
            adminName: 'Admin One',
            adminEmail: 'admin1@example.com',
            shareAmount: 2000,
            sharePercentage: 50,
            status: ShareStatus.CONFIRMED,
            purchasedAt: new Date()
          }
        ],
        totalShares: 3999,
        availableShares: 1999,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: 'admin2',
        contactEmail: 'gamer2@example.com',
        tags: ['rpg', 'fantasy', 'turn-based'],
        steamAppId: '1086940',
        steamUrl: 'https://store.steampowered.com/app/1086940/Baldurs_Gate_3/',
        gameType: 'game',
        platform: 'multi-platform',
        releaseDate: new Date('2023-08-03'),
        developer: 'Larian Studios',
        publisher: 'Larian Studios',
        steamRating: 96,
        steamTags: ['RPG', 'Fantasy', 'Turn-Based', 'Adventure', 'Strategy']
      },
      {
        id: '3',
        name: 'Steam Deck',
        description: 'Steam Deck is a powerful handheld gaming device that lets you take your Steam library anywhere.',
        originalPrice: 64999,
        buyingPrice: 54999,
        category: 'Hardware',
        images: [],
        specifications: [
          { key: 'Storage', value: '512GB NVMe SSD' },
          { key: 'Display', value: '7" 1280x800 LCD' },
          { key: 'Processor', value: 'AMD APU' },
          { key: 'RAM', value: '16GB LPDDR5' }
        ],
        status: ProductStatus.FULLY_FUNDED,
        adminShares: [
          {
            adminId: 'admin1',
            adminName: 'Admin One',
            adminEmail: 'admin1@example.com',
            shareAmount: 27500,
            sharePercentage: 50,
            status: ShareStatus.CONFIRMED,
            purchasedAt: new Date()
          },
          {
            adminId: 'admin2',
            adminName: 'Admin Two',
            adminEmail: 'admin2@example.com',
            shareAmount: 27499,
            sharePercentage: 50,
            status: ShareStatus.CONFIRMED,
            purchasedAt: new Date()
          }
        ],
        totalShares: 54999,
        availableShares: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: 'admin3',
        contactEmail: 'hardware@example.com',
        tags: ['hardware', 'portable', 'gaming'],
        gameType: 'software',
        platform: 'multi-platform',
        releaseDate: new Date('2022-02-25'),
        developer: 'Valve Corporation',
        publisher: 'Valve Corporation',
        steamRating: 95,
        steamTags: ['Hardware', 'Portable', 'Gaming', 'Steam Deck']
      },
      {
        id: '4',
        name: 'The Witcher 3: Wild Hunt',
        description: 'As war rages on throughout the Northern Realms, you take on the greatest contract of your life — tracking down the Child of Prophecy, a living weapon that can alter the shape of the world.',
        originalPrice: 1999,
        buyingPrice: 999,
        category: 'RPG',
        images: [],
        specifications: [
          { key: 'Genre', value: 'RPG, Action' },
          { key: 'Developer', value: 'CD PROJEKT RED' },
          { key: 'Publisher', value: 'CD PROJEKT RED' },
          { key: 'Release Date', value: 'May 19, 2015' }
        ],
        status: ProductStatus.SOLD,
        adminShares: [],
        totalShares: 999,
        availableShares: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: 'admin1',
        contactEmail: 'witcherfan@example.com',
        tags: ['rpg', 'fantasy', 'open-world'],
        steamAppId: '292030',
        steamUrl: 'https://store.steampowered.com/app/292030/The_Witcher_3_Wild_Hunt/',
        gameType: 'game',
        platform: 'multi-platform',
        releaseDate: new Date('2015-05-19'),
        developer: 'CD PROJEKT RED',
        publisher: 'CD PROJEKT RED',
        steamRating: 97,
        steamTags: ['RPG', 'Fantasy', 'Open World', 'Adventure', 'Action']
      }
    ];

    this._products.set(mockProducts);
  }
}
