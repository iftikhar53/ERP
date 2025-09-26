import { supabase } from './supabase';
import type { BaseMarketSale, BaseMarketSaleItem, BaseMarketOrderBookerSale, SaleListItem, SaleEntryData } from '../types';

// This is a complex payload, so we'll define a type for it
export interface SaleEntryPayload {
    sale_details: Omit<BaseMarketSale, 'id' | 'created_at'>;
    sale_items: (Omit<BaseMarketSaleItem, 'id' | 'sale_id'> & { order_booker_sales: Omit<BaseMarketOrderBookerSale, 'id' | 'sale_item_id'>[] })[];
    total_taxes?: {
        spot_sale_tax: number;
        booker_taxes: { order_booker_id: number; tax_amount: number }[];
    };
    paper_numbers?: string[];
    empties_received?: { package_id: number; quantity: number }[];
}

export const createBaseMarketSale = async (payload: SaleEntryPayload): Promise<any> => {
    const { data, error } = await supabase.rpc('create_full_base_market_sale', { payload });

    if (error) {
        console.error('Error creating base market sale:', error);
        throw error;
    }
    
    return data;
};

export const getBaseMarketSaleDetails = async (id: number): Promise<SaleEntryData> => {
    const { data, error } = await supabase.rpc('get_full_base_market_sale_details', { p_sale_id: id });
    if (error) {
        console.error('Error fetching sale details:', error);
        throw error;
    }
    return data;
};

export const updateBaseMarketSale = async (id: number, payload: SaleEntryPayload): Promise<any> => {
    const { data, error } = await supabase.rpc('update_full_base_market_sale', { p_sale_id: id, payload });
    if (error) {
        console.error('Error updating sale:', error);
        throw error;
    }
    return data;
};

export const deleteBaseMarketSale = async (id: number): Promise<any> => {
    const { data, error } = await supabase.rpc('delete_base_market_sale', { p_sale_id: id });
    if (error) {
        console.error('Error deleting sale:', error);
        throw error;
    }
    return data;
};

export const getBaseMarketSales = async (): Promise<SaleListItem[]> => {
    // 1. Fetch main sales data from the view. It has most of the required fields.
    const { data: salesData, error: salesError } = await supabase
        .from('base_market_sales_list_view')
        .select('*');

    if (salesError) {
        console.error("Error fetching base market sales list:", salesError);
        throw salesError;
    }
    if (!salesData) {
        return [];
    }

    // 2. Fetch all sale items to calculate crate sales client-side.
    // This is a workaround because the view doesn't provide this data.
    const { data: itemsData, error: itemsError } = await supabase
        .from('base_market_sale_items')
        .select(`
            sale_id,
            load_out,
            load_in,
            skus ( packages ( name ) )
        `);
    
    if (itemsError) {
        console.error("Error fetching sale items for crate calculation:", itemsError);
        // Fallback: return sales data without crate info if the second query fails.
        // The page component will show 'N/A' or 0, which is acceptable degradation.
        // @ts-ignore
        return salesData.map(sale => ({ ...sale, total_crate_sale: 0 }));
    }

    // 3. Process items to create a map of sale_id -> total_crate_sale.
    // A "crate" is identified by having "ssrb" in the package name.
    type SaleItemForCrateCalc = {
        sale_id: number;
        load_out: number | null;
        load_in: number | null;
        skus: { packages: { name: string } | null } | null;
    };

    const crateSalesBySaleId = (itemsData as SaleItemForCrateCalc[] || []).reduce(
        (acc: Record<number, number>, item) => {
            const packageName = item.skus?.packages?.name;
            if (packageName && packageName.toLowerCase().includes('ssrb')) {
                const saleQty = (item.load_out || 0) - (item.load_in || 0);
                acc[item.sale_id] = (acc[item.sale_id] || 0) + saleQty;
            }
            return acc;
        }, {});

    // 4. Merge the calculated data into the main sales list.
    const salesWithCrateData = salesData.map(sale => {
        // Here, `sale` might not have `total_crate_sale`, so we add it.
        const saleListItem: SaleListItem = {
            id: sale.id,
            sale_date: sale.sale_date,
            salesman_name: sale.salesman_name,
            vehicle_registration: sale.vehicle_registration,
            account_name: sale.account_name,
            total_amount: sale.total_amount,
            created_at: sale.created_at,
            total_crate_sale: crateSalesBySaleId[sale.id] || 0, // Default to 0 if no crate sales.
        };
        return saleListItem;
    });

    return salesWithCrateData;
};
