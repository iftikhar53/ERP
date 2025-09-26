import { supabase } from './supabase';
import type { Vehicle } from '../types';

type VehicleCreate = Omit<Vehicle, 'id' | 'created_at'>;
type VehicleUpdate = Partial<VehicleCreate>;

export const getVehicles = async (): Promise<Vehicle[]> => {
  const { data, error } = await supabase.from('vehicles').select('*').order('registration_number', { ascending: true });
  if (error) throw error;
  return data || [];
};

export const createVehicle = async (vehicle: VehicleCreate): Promise<Vehicle> => {
  const { data, error } = await supabase.from('vehicles').insert([vehicle]).select().single();
  if (error) throw error;
  return data;
};

export const updateVehicle = async (id: number, vehicle: VehicleUpdate): Promise<Vehicle> => {
  const { data, error } = await supabase.from('vehicles').update(vehicle).eq('id', id).select().single();
  if (error) throw error;
  return data;
};

export const deleteVehicle = async (id: number): Promise<void> => {
  const { error } = await supabase.from('vehicles').delete().eq('id', id);
  if (error) throw error;
};