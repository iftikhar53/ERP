import { supabase } from './supabase';
import type { Sku, SkuWithRelations } from '../types';

type SkuCreate = Omit<Sku, 'created_at'>;
type SkuUpdate = Partial<Omit<Sku, 'id' | 'created_at'>>;

export const getSkus = async (): Promise<SkuWithRelations[]> => {
  const { data, error } = await supabase
    .from('skus')
    // FIX: Added 'id' to the packages selection to resolve missing property error.
    .select('*, brands ( name ), packages ( id, name, quantity_ml )')
    .order('name', { ascending: true });

  if (error) throw error;
  return (data as SkuWithRelations[]) || [];
};

export const createSku = async (sku: SkuCreate): Promise<Sku> => {
  const { data, error } = await supabase.from('skus').insert([sku]).select().single();
  if (error) throw error;
  return data;
};

export const updateSku = async (id: number, sku: SkuUpdate): Promise<Sku> => {
  const { data, error } = await supabase.from('skus').update(sku).eq('id', id).select().single();
  if (error) throw error;
  return data;
};

export const deleteSku = async (id: number): Promise<void> => {
  const { error } = await supabase.from('skus').delete().eq('id', id);
  if (error) throw error;
};