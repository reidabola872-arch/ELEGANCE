export type GenderSegment = 'Masculino' | 'Feminino';

export interface Category {
  id: number;
  name: string;
  slug: string;
  gender: GenderSegment;
  sortOrder: number;
  productCount?: number;
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: number;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  description: string;
  fabricDetails: string;
  gender: GenderSegment;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  price: number;
  compareAtPrice: number | null;
  images: string[];
  colors: ProductColor[];
  sizes: string[];
  stockBySize: Record<string, number>;
  totalStock: number;
  isFeatured: boolean;
  isLaunch: boolean;
  isSeasonal: boolean;
  isDemo: boolean;
  supplierLeadTimeDays: number;
  createdAt: string;
}

export interface AdminProduct extends Product {
  supplierId: number | null;
  supplierName: string | null;
  supplierSku: string;
  costPrice: number;
  marginAmount: number;
  marginPercent: number;
}

export interface Supplier {
  id: number;
  name: string;
  document: string;
  contactName: string;
  email: string;
  phone: string;
  state: string;
  leadTimeDays: number;
  integrationMode: 'manual' | 'csv' | 'api_pending';
  notes: string;
  productCount?: number;
  createdAt: string;
}

export interface CartItem {
  productId: number;
  slug: string;
  name: string;
  categoryName: string;
  gender: GenderSegment;
  image: string;
  unitPrice: number;
  color: ProductColor;
  size: string;
  quantity: number;
  maxStock: number;
  isDemo: boolean;
}

export type PaymentMethod = 'pix' | 'credit_card' | 'debit_card';

export type OrderStatus =
  | 'Aguardando Pagamento (Teste)'
  | 'Em Separação no Fornecedor'
  | 'Enviado'
  | 'Entregue'
  | 'Cancelado';

export interface OrderItemRecord {
  id: number;
  productId: number;
  productName: string;
  sku: string;
  colorName: string;
  size: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Order {
  id: number;
  orderCode: string;
  customerId: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerCpfMasked: string;
  shippingZip: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingMethod: string;
  shippingCost: number;
  subtotal: number;
  total: number;
  paymentMethod: PaymentMethod;
  installments: number;
  paymentEnvironment: 'sandbox';
  pixCopyPaste: string | null;
  status: OrderStatus;
  trackingCode: string;
  isTestOrder: boolean;
  createdAt: string;
  items: OrderItemRecord[];
}

export interface CustomerProfile {
  id: number;
  name: string;
  email: string;
  phone: string;
  zip: string;
  address: string;
  city: string;
  state: string;
  favorites: number[];
  orderCount?: number;
  createdAt: string;
}

export interface AdminDashboardData {
  metrics: {
    totalOrders: number;
    testRevenue: number;
    activeProducts: number;
    lowStockProducts: number;
    averageMarginPercent: number;
    totalCustomers: number;
    newsletterSubscribers: number;
    suppliersCount: number;
  };
  products: AdminProduct[];
  categories: Category[];
  suppliers: Supplier[];
  orders: Order[];
  customers: CustomerProfile[];
  paymentConfig: {
    environment: 'sandbox';
    providerConfigured: boolean;
    providerName: string;
  };
}
