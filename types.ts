// FIX: Updated Supabase type imports to use '@supabase/supabase-js' for v2 compatibility, resolving AuthError type conflicts.
import type { Session, User, AuthError } from '@supabase/supabase-js';
import { SaleEntryPayload } from './services/saleService';

export interface Salesman {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Vehicle {
  id: number;
  registration_number: string;
  make: string | null;
  model: string | null;
  year: number | null;
  is_active: boolean;
  created_at: string;
}

export interface OrderBooker {
  id: number;
  name: string;
  contact: string | null;
  route_id: number | null;
  is_active: boolean;
  created_at: string;
}

export interface Brand {
  id: number;
  name: string;
  is_active: boolean;
  created_at: string;
}

export interface Package {
  id: number;
  name: string;
  quantity_ml: number;
  is_active: boolean;
  created_at: string;
}

export interface Sku {
  id: number;
  name: string;
  brand_id: number;
  package_id: number;
  is_active: boolean;
  created_at: string;
}

// FIX: Added 'id' to the packages relation to resolve missing property error.
export interface SkuWithRelations extends Sku {
  brands: { name: string } | null;
  packages: { id: number; name: string; quantity_ml: number } | null;
}

export interface AccountCategory {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Account {
  id: number;
  name: string;
  address: string | null;
  contact: string | null;
  tax_percentage: number | null;
  extra_discount_amount: number | null;
  account_category_id: number;
  is_active: boolean;
  created_at: string;
}

export interface AccountWithRelations extends Account {
  account_categories: { name: string } | null;
}

export interface SkuRate {
  id: number;
  sku_id: number;
  account_category_id: number;
  rate: number;
  promo_rate: number | null;
  discount_amount: number;
  is_active: boolean;
  created_at: string;
}

// FIX: Added 'id' to the packages relation within skus to ensure data consistency.
export interface SkuRateWithRelations extends SkuRate {
  skus: {
    name: string;
    packages: {
      id: number;
      name: string;
      quantity_ml: number;
    } | null;
  } | null;
  account_categories: { name: string } | null;
}

export interface Permission {
  id: number;
  name: string;
  description: string | null;
}

export interface Role {
  id: number;
  name: string;
  description: string | null;
  permissions: Permission[];
}

export interface Profile {
  user_id: string;
  role_id: number | null;
}

export interface AppUser {
  id: string;
  email: string;
  role_id: number | null;
  role_name: string | null;
}

export interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isAdmin: boolean;
  permissions: Set<string>;
  hasPermission: (permission: string) => boolean;
  signInWithPassword: (credentials: { email: string; password: string; }) => Promise<{ error: AuthError | null; }>;
  signOut: () => Promise<void>;
}

export interface BaseMarketSale {
    id: number;
    sale_date: string;
    account_id: number;
    salesman_id: number;
    vehicle_id: number;
    created_at: string;
}

export interface BaseMarketSaleItem {
    id: number;
    sale_id: number;
    sku_id: number;
    load_out: number;
    load_in: number;
    rate: number;
    promo_rate: number | null;
    discount_amount: number;
}

export interface BaseMarketOrderBookerSale {
    id: number;
    sale_item_id: number;
    order_booker_id: number;
    quantity: number; // Net Sale Quantity
    return_quantity: number | null;
}

export interface SaleListItem {
  id: number;
  sale_date: string;
  salesman_name: string;
  vehicle_registration: string;
  account_name: string;
  total_amount: number;
  total_crate_sale: number;
  created_at: string;
}

export interface SaleEntryData extends SaleEntryPayload {
    sale_details: BaseMarketSale;
}

export interface SalesmanReportDetailedSku {
  sku_id: number;
  sku_name: string;
  package_name: string;
  total_load_out: number;
  total_load_in: number;
}

export interface SalesmanReportPackageSummary {
  package_name: string;
  rate: number;
  promo_rate: number;
  discount_amount: number;
  net_rate: number;
  total_sale_qty: number;
  total_amount: number;
}

export interface SalesmanReportFinancialSummary {
  total_tax: number;
}

export interface SalesmanDailyReportData {
  detailed_skus: SalesmanReportDetailedSku[];
  package_summary: SalesmanReportPackageSummary[];
  financial_summary: SalesmanReportFinancialSummary;
}