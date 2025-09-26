import { supabase } from './supabase';
import type { Salesman } from '../types';

type SalesmanCreate = Omit<Salesman, 'id' | 'created_at'>;
type SalesmanUpdate = Partial<SalesmanCreate>;

export const getSalesmen = async (): Promise<Salesman[]> => {
  const { data, error } = await supabase.from('salesmen').select('*').order('name', { ascending: true });
  if (error) throw error;
  return data || [];
};

export const createSalesman = async (salesman: SalesmanCreate): Promise<Salesman> => {
  const { data, error } = await supabase.from('salesmen').insert([salesman]).select().single();
  if (error) throw error;
  return data;
};

export const updateSalesman = async (id: number, salesman: SalesmanUpdate): Promise<Salesman> => {
  const { data, error } = await supabase.from('salesmen').update(salesman).eq('id', id).select().single();
  if (error) throw error;
  return data;
};

export const deleteSalesman = async (id: number): Promise<void> => {
  const { error } = await supabase.from('salesmen').delete().eq('id', id);
  if (error) throw error;
};
