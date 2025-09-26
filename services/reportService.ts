import { supabase } from './supabase';
import type { SalesmanDailyReportData } from '../types';

export const getSalesmanDailyReport = async (salesmanId: number, saleDate: string): Promise<SalesmanDailyReportData | null> => {
  const { data, error } = await supabase.rpc('get_salesman_daily_report', {
    p_sale_date: saleDate,
    p_salesman_id: salesmanId,
  });

  if (error) {
    console.error('Error fetching salesman daily report:', error);
    throw error;
  }
  
  // Data can be null, an empty array, or an array with one object.
  // The object itself might have null properties if no sales were found.
  const report = Array.isArray(data) ? data[0] : data;

  // Validate that the report object and its key properties exist and are not null.
  // This prevents runtime errors on the report page if the RPC returns an incomplete object.
  if (report && report.detailed_skus && report.package_summary && report.financial_summary) {
    return report as SalesmanDailyReportData;
  }

  return null;
};