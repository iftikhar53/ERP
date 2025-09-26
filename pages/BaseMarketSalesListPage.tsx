import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getBaseMarketSales, deleteBaseMarketSale } from '../services/saleService';
import type { SaleListItem } from '../types';
import Notification from '../components/Notification';
import ConfirmationModal from '../components/ConfirmationModal';
import { useAuth } from '../hooks/useAuth';

const BaseMarketSalesListPage: React.FC = () => {
    const { hasPermission } = useAuth();
    const navigate = useNavigate();
    const [sales, setSales] = useState<SaleListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [selectedSale, setSelectedSale] = useState<SaleListItem | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getBaseMarketSales();
            setSales(data);
        } catch (err) {
            setNotification({ message: 'Failed to fetch sales data. You may not have permission.', type: 'error' });
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const filteredSales = useMemo(() => {
        return sales.filter(sale => {
            const lowercasedTerm = searchTerm.toLowerCase();
            const matchesSearch = (
                sale.id.toString().includes(lowercasedTerm) ||
                sale.salesman_name.toLowerCase().includes(lowercasedTerm) ||
                sale.vehicle_registration.toLowerCase().includes(lowercasedTerm) ||
                sale.account_name.toLowerCase().includes(lowercasedTerm) ||
                (sale.total_crate_sale && sale.total_crate_sale.toString().includes(lowercasedTerm))
            );

            const saleDate = new Date(sale.sale_date);
            const matchesDate = 
                (!startDate || saleDate >= new Date(startDate)) &&
                (!endDate || saleDate <= new Date(endDate));

            return matchesSearch && matchesDate;
        });
    }, [sales, searchTerm, startDate, endDate]);

    const handleNewSaleClick = () => {
        navigate('/sales/base-market/new');
    };

    const handleOpenConfirmModal = (sale: SaleListItem) => {
        setSelectedSale(sale);
        setIsConfirmModalOpen(true);
    };

    const handleCloseConfirmModal = () => {
        setSelectedSale(null);
        setIsConfirmModalOpen(false);
    };

    const handleDeleteConfirm = async () => {
        if (!selectedSale) return;
        setIsDeleting(true);
        try {
            await deleteBaseMarketSale(selectedSale.id);
            setNotification({ message: 'Sale deleted successfully!', type: 'success' });
            fetchData();
            handleCloseConfirmModal();
        } catch (err) {
            setNotification({ message: 'Failed to delete sale.', type: 'error' });
            console.error(err);
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-8">
            {notification && <Notification message={notification.message} type={notification.type} onClose={() => setNotification(null)} />}
            <div className="container mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-3xl font-semibold text-gray-800 dark:text-gray-200">Base Market Sales</h2>
                    {hasPermission('create_base_market_sales') && (
                        <button
                            onClick={handleNewSaleClick}
                            className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                        >
                            New Sale Entry
                        </button>
                    )}
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden p-6 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                        <div className="md:col-span-1">
                            <input
                                type="text"
                                placeholder="Search by ID, salesman, vehicle, crates..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-4 pr-4 py-2 text-gray-900 placeholder-gray-500 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                            />
                        </div>
                        <div className="md:col-span-2 flex items-center gap-4">
                            <label htmlFor="start-date" className="text-sm font-medium text-gray-700 dark:text-gray-300">From:</label>
                             <input
                                type="date"
                                id="start-date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full px-4 py-2 text-gray-900 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                            />
                            <label htmlFor="end-date" className="text-sm font-medium text-gray-700 dark:text-gray-300">To:</label>
                            <input
                                type="date"
                                id="end-date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="w-full px-4 py-2 text-gray-900 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                            />
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
                    <div className="overflow-x-auto">
                        {loading ? (
                            <div className="p-6 text-center text-gray-500 dark:text-gray-400">Loading sales...</div>
                        ) : filteredSales.length === 0 ? (
                            <div className="p-6 text-center text-gray-500 dark:text-gray-400">No sales found matching your criteria.</div>
                        ) : (
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Sale ID</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Salesman</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Vehicle</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Account</th>
                                    <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Total Crates</th>
                                    <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Total Amount</th>
                                    <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {filteredSales.map((sale) => (
                                    <tr key={sale.id}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{sale.id}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{new Date(sale.sale_date).toLocaleDateString()}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{sale.salesman_name}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{sale.vehicle_registration}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{sale.account_name}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-gray-700 dark:text-gray-200">
                                            {sale.total_crate_sale?.toLocaleString() ?? 'N/A'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-gray-700 dark:text-gray-200">
                                            {sale.total_amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-4">
                                            {hasPermission('update_base_market_sales') && (
                                                <button onClick={() => navigate(`/sales/base-market/edit/${sale.id}`)} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">
                                                    Edit
                                                </button>
                                            )}
                                            {hasPermission('delete_base_market_sales') && (
                                                <button onClick={() => handleOpenConfirmModal(sale)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300">
                                                    Delete
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        )}
                    </div>
                </div>
            </div>
            {selectedSale && (
                <ConfirmationModal
                    isOpen={isConfirmModalOpen}
                    onClose={handleCloseConfirmModal}
                    onConfirm={handleDeleteConfirm}
                    title="Delete Sale"
                    message={`Are you sure you want to delete Sale ID ${selectedSale.id}? This action cannot be undone.`}
                    isLoading={isDeleting}
                />
            )}
        </main>
    );
};

export default BaseMarketSalesListPage;