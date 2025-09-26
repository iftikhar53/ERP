import { supabase } from './supabase';
import type { Brand } from '../types';

type BrandCreate = Omit<Brand, 'id' | 'created_at'>;
type BrandUpdate = Partial<BrandCreate>;

export const getBrands = async (): Promise<Brand[]> => {
  const { data, error } = await supabase.from('brands').select('*').order('name', { ascending: true });
  if (error) throw error;
  return data || [];
};

export const createBrand = async (brand: BrandCreate): Promise<Brand> => {
  const { data, error } = await supabase.from('brands').insert([brand]).select().single();
  if (error) throw error;
  return data;
};

export const updateBrand = async (id: number, brand: BrandUpdate): Promise<Brand> => {
  const { data, error } = await supabase.from('brands').update(brand).eq('id', id).select().single();
  if (error) throw error;
  return data;
};

export const deleteBrand = async (id: number): Promise<void> => {
  const { error } = await supabase.from('brands').delete().eq('id', id);
  if (error) throw error;
};
