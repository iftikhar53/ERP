import { supabase } from './supabase';
import type { SkuRate, SkuRateWithRelations } from '../types';

type SkuRateCreate = Omit<SkuRate, 'id' | 'created_at'>;
type SkuRateUpdate = Partial<SkuRateCreate>;

export const getSkuRates = async (): Promise<SkuRateWithRelations[]> => {
  const { data, error } = await supabase
    .from('sku_rates')
    .select(`
        *,
        skus ( name, packages ( id, name, quantity_ml ) ),
        account_categories ( name )
    `)
    .order('id', { ascending: false });

  if (error) throw error;
  return (data as SkuRateWithRelations[]) || [];
};

export const createSkuRate = async (rate: SkuRateCreate): Promise<SkuRate> => {
  const { data, error } = await supabase.from('sku_rates').insert([rate]).select().single();
  if (error) throw error;
  return data;
};

export const updateSkuRate = async (id: number, rate: SkuRateUpdate): Promise<SkuRate> => {
  const { data, error } = await supabase.from('sku_rates').update(rate).eq('id', id).select().single();
  if (error) throw error;
  return data;
};

export const deleteSkuRate = async (id: number): Promise<void> => {
  const { error } = await supabase.from('sku_rates').delete().eq('id', id);
  if (error) throw error;
};

export const upsertSkuRates = async (rates: SkuRateCreate[]): Promise<SkuRate[]> => {
    const { data, error } = await supabase
        .from('sku_rates')
        .upsert(rates, { onConflict: 'sku_id,account_category_id' })
        .select();

    if (error) throw error;
    return data || [];
}