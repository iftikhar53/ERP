import React, { useState, useEffect, useCallback, useMemo } from 'react';
import type { Salesman, SalesmanDailyReportData } from '../types';
import Notification from '../components/Notification';
import { getSalesmen } from '../services/salesmanService';
import { getSalesmanDailyReport } from '../services/reportService';

const SalesmanDailyReportPage: React.FC = () => {
    const [salesmen, setSalesmen] = useState<Salesman[]>([]);
    const [loading, setLoading] = useState(true);
    const [isGenerating, setIsGenerating] = useState(false);
    const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

    // Filters
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedSalesmanId, setSelectedSalesmanId] = useState('');

    // Report Data
    const [reportData, setReportData] = useState<SalesmanDailyReportData | null>(null);
    const [searched, setSearched] = useState(false);

    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                setLoading(true);
                const salesmenData = await getSalesmen();
                setSalesmen(salesmenData.filter(s => s.is_active));
            } catch (err) {
                setNotification({ message: 'Failed to load salesmen. Please refresh.', type: 'error' });
            } finally {
                setLoading(false);
            }
        };
        fetchInitialData();
    }, []);
    
    const handleGenerateReport = async () => {
        if (!selectedDate || !selectedSalesmanId) {
            setNotification({ message: 'Please select a date and a salesman.', type: 'error' });
            return;
        }
        setIsGenerating(true);
        setSearched(true);
        setReportData(null);
        try {
            const data = await getSalesmanDailyReport(parseInt(selectedSalesmanId), selectedDate);
            setReportData(data);
        } catch (err) {
            const error = err as { message?: string };
            // FIX: Display a more specific error message instead of '[object Object]'.
            const errorMessage = error?.message || 'An unknown error occurred. See console for details.';
            setNotification({ message: errorMessage, type: 'error' });
            console.error("Error fetching salesman daily report:", err);
        } finally {
            setIsGenerating(false);
        }
    };
    
    const summaryTotals = useMemo(() => {
        if (!reportData?.package_summary) {
            return { totalSaleQty: 0, totalAmount: 0 };
        }
        return reportData.package_summary.reduce((acc, item) => {
            acc.totalSaleQty += item.total_sale_qty;
            acc.totalAmount += item.total_amount;
            return acc;
        }, { totalSaleQty: 0, totalAmount: 0 });
    }, [reportData]);

    const selectedSalesmanName = useMemo(() => {
        return salesmen.find(s => s.id.toString() === selectedSalesmanId)?.name || 'N/A';
    }, [selectedSalesmanId, salesmen]);

    return (
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-8">
            {notification && <Notification message={notification.message} type={notification.type} onClose={() => setNotification(null)} />}
            
            <div className="container mx-auto space-y-6">
                <h2 className="text-3xl font-semibold text-gray-800 dark:text-gray-200">Salesman Daily Report</h2>

                {/* Filters */}
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 print:hidden">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                        <div>
                            <label htmlFor="saleDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Date</label>
                            <input type="date" id="saleDate" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} required className="mt-1 block w-full form-input"/>
                        </div>
                        <div>
                            <label htmlFor="salesman" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Salesman</label>
                            <select id="salesman" value={selectedSalesmanId} onChange={e => setSelectedSalesmanId(e.target.value)} required className="mt-1 block w-full form-select">
                                <option value="" disabled>Select Salesman</option>
                                {salesmen.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>
                        <button
                            onClick={handleGenerateReport}
                            disabled={isGenerating || loading}
                            className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-blue-400 disabled:cursor-not-allowed flex items-center justify-center"
                        >
                             {isGenerating && <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>}
                            {isGenerating ? 'Generating...' : 'Generate Report'}
                        </button>
                    </div>
                </div>

                {/* Report Section */}
                {isGenerating && <div className="text-center p-8 text-gray-500 dark:text-gray-400">Loading Report...</div>}

                {!isGenerating && searched && !reportData && (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center text-gray-500 dark:text-gray-400">
                        No sales data found for {selectedSalesmanName} on {new Date(selectedDate).toLocaleDateString()}.
                    </div>
                )}

                {reportData && (
                    <div id="report-content" className="bg-white dark:bg-gray-800 rounded-lg shadow-md mt-6 p-6 space-y-8">
                        {/* Report Header */}
                        <div className="flex justify-between items-start">
                            <div>
                                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Daily Sales Report</h3>
                                <p className="text-gray-600 dark:text-gray-400">
                                    Salesman: <span className="font-semibold">{selectedSalesmanName}</span>
                                </p>
                                <p className="text-gray-600 dark:text-gray-400">
                                    Date: <span className="font-semibold">{new Date(selectedDate).toLocaleDateString()}</span>
                                </p>
                            </div>
                            <button onClick={() => window.print()} className="print:hidden px-4 py-2 bg-gray-600 text-white font-semibold rounded-lg shadow-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500">
                                Print
                            </button>
                        </div>

                        {/* Detailed SKU Load Table */}
                        <section>
                            <h4 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-200">Load Details</h4>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 border border-gray-200 dark:border-gray-700">
                                    <thead className="bg-gray-50 dark:bg-gray-700">
                                        <tr>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">SKU ID</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">SKU Name</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Package</th>
                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Load Out</th>
                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Load In</th>
                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Sale Qty</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                        {reportData.detailed_skus.map(sku => (
                                            <tr key={sku.sku_id}>
                                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{sku.sku_id}</td>
                                                <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{sku.sku_name}</td>
                                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{sku.package_name}</td>
                                                <td className="px-4 py-3 text-right whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{sku.total_load_out}</td>
                                                <td className="px-4 py-3 text-right whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{sku.total_load_in}</td>
                                                <td className="px-4 py-3 text-right whitespace-nowrap text-sm font-semibold text-gray-700 dark:text-gray-200">{sku.total_load_out - sku.total_load_in}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>

                        {/* Package Wise Summary Table */}
                        <section>
                            <h4 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-200">Financial Summary</h4>
                            <div className="overflow-x-auto">
                                 <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 border border-gray-200 dark:border-gray-700">
                                    <thead className="bg-gray-50 dark:bg-gray-700">
                                        <tr>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Package</th>
                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Rate</th>
                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Promo</th>
                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Discount</th>
                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Net Rate</th>
                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Sale Qty</th>
                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                        {reportData.package_summary.map((pkg, index) => (
                                            <tr key={index}>
                                                <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{pkg.package_name}</td>
                                                <td className="px-4 py-3 text-right whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{pkg.rate.toFixed(2)}</td>
                                                <td className="px-4 py-3 text-right whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{pkg.promo_rate > 0 ? pkg.promo_rate.toFixed(2) : '-'}</td>
                                                <td className="px-4 py-3 text-right whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{pkg.discount_amount.toFixed(2)}</td>
                                                <td className="px-4 py-3 text-right whitespace-nowrap text-sm font-semibold text-gray-700 dark:text-gray-200">{pkg.net_rate.toFixed(2)}</td>
                                                <td className="px-4 py-3 text-right whitespace-nowrap text-sm font-semibold text-gray-700 dark:text-gray-200">{pkg.total_sale_qty}</td>
                                                <td className="px-4 py-3 text-right whitespace-nowrap text-sm font-bold text-gray-800 dark:text-gray-100">{pkg.total_amount.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot className="bg-gray-100 dark:bg-gray-900/50">
                                        <tr>
                                            <td colSpan={5} className="px-4 py-3 text-right font-bold text-gray-700 dark:text-gray-200">Total</td>
                                            <td className="px-4 py-3 text-right font-bold text-gray-700 dark:text-gray-200">{summaryTotals.totalSaleQty}</td>
                                            <td className="px-4 py-3 text-right font-bold text-gray-800 dark:text-gray-100">{summaryTotals.totalAmount.toFixed(2)}</td>
                                        </tr>
                                        <tr>
                                            <td colSpan={6} className="px-4 py-3 text-right font-medium text-gray-600 dark:text-gray-300">Total Tax</td>
                                            <td className="px-4 py-3 text-right font-medium text-gray-600 dark:text-gray-300">{reportData.financial_summary.total_tax.toFixed(2)}</td>
                                        </tr>
                                        <tr className="border-t-2 border-gray-300 dark:border-gray-600">
                                            <td colSpan={6} className="px-4 py-3 text-right font-extrabold text-xl text-gray-900 dark:text-white">Grand Total</td>
                                            <td className="px-4 py-3 text-right font-extrabold text-xl text-gray-900 dark:text-white">
                                                {(summaryTotals.totalAmount + reportData.financial_summary.total_tax).toFixed(2)}
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        </section>
                    </div>
                )}
            </div>
        </main>
    );
};

// Simple form control styling for reuse
const style = document.createElement('style');
style.textContent = `
    .form-input, .form-select {
        @apply mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm;
    }
    @media print {
      .print\\:hidden { display: none; }
      body { 
        background-color: white !important; 
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      main {
          padding: 0 !important;
      }
      #report-content {
          box-shadow: none !important;
          border-radius: 0 !important;
          padding: 0.5rem !important;
      }
      table {
          font-size: 10px;
      }
      th, td {
          padding: 4px 8px !important;
      }
    }
`;
document.head.append(style);

export default SalesmanDailyReportPage;