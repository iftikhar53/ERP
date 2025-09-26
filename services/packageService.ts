import { supabase } from './supabase';
import type { Package } from '../types';

type PackageCreate = Omit<Package, 'id' | 'created_at'>;
type PackageUpdate = Partial<PackageCreate>;

export const getPackages = async (): Promise<Package[]> => {
  const { data, error } = await supabase.from('packages').select('*').order('name', { ascending: true });
  if (error) throw error;
  return data || [];
};

export const createPackage = async (pkg: PackageCreate): Promise<Package> => {
  const { data, error } = await supabase.from('packages').insert([pkg]).select().single();
  if (error) throw error;
  return data;
};

export const updatePackage = async (id: number, pkg: PackageUpdate): Promise<Package> => {
  const { data, error } = await supabase.from('packages').update(pkg).eq('id', id).select().single();
  if (error) throw error;
  return data;
};

export const deletePackage = async (id: number): Promise<void> => {
  const { error } = await supabase.from('packages').delete().eq('id', id);
  if (error) throw error;
};
