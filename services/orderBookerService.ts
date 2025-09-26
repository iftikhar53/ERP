import { supabase } from './supabase';
import type { OrderBooker } from '../types';

type OrderBookerCreate = Omit<OrderBooker, 'id' | 'created_at'>;
type OrderBookerUpdate = Partial<OrderBookerCreate>;

export const getOrderBookers = async (): Promise<OrderBooker[]> => {
  const { data, error } = await supabase.from('order_bookers').select('*').order('name', { ascending: true });
  if (error) throw error;
  return data || [];
};

export const createOrderBooker = async (orderBooker: OrderBookerCreate): Promise<OrderBooker> => {
  const { data, error } = await supabase.from('order_bookers').insert([orderBooker]).select().single();
  if (error) throw error;
  return data;
};

export const updateOrderBooker = async (id: number, orderBooker: OrderBookerUpdate): Promise<OrderBooker> => {
  const { data, error } = await supabase.from('order_bookers').update(orderBooker).eq('id', id).select().single();
  if (error) throw error;
  return data;
};

export const deleteOrderBooker = async (id: number): Promise<void> => {
  const { error } = await supabase.from('order_bookers').delete().eq('id', id);
  if (error) throw error;
};