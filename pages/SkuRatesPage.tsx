import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { getSkuRates, createSkuRate, updateSkuRate, deleteSkuRate, upsertSkuRates } from '../services/skuRateService';
import { getSkus } from '../services/skuService';
import { getAccountCategories } from '../services/accountCategoryService';
import type { SkuRate, SkuRateWithRelations, SkuWithRelations, AccountCategory } from '../types';
import SkuRateFormModal from '../components/SkuRateFormModal';
import ConfirmationModal from '../components/ConfirmationModal';
import Notification from '../components/Notification';
import { useAuth } from '../hooks/useAuth';
import BulkSkuRateFormModal from '../components/BulkSkuRateFormModal';

const getNestedValue = (obj: any, path: string) => {
    return path.split('.').reduce((o, i) => (o ? o[i] : undefined), obj);
};

type SortableColumn = keyof SkuRate | 'skus.name' | 'account_categories.name' | 'skus.packages.name';


const SkuRatesPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [skuRates, setSkuRates] = useState<SkuRateWithRelations[]>([]);
  const [skus, setSkus] = useState<SkuWithRelations[]>([]);
  const [accountCategories, setAccountCategories] = useState<AccountCategory[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [selectedSkuRate, setSelectedSkuRate] = useState<SkuRateWithRelations | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  
  const [sortColumn, setSortColumn] = useState<SortableColumn>('id');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [ratesData, skusData, categoriesData] = await Promise.all([
        getSkuRates(),
        getSkus(),
        getAccountCategories(),
      ]);
      setSkuRates(ratesData);
      setSkus(skusData.filter(s => s.is_active));
      setAccountCategories(categoriesData.filter(c => c.is_active));
    } catch (err) {
      setNotification({ message: 'Failed to fetch data. Please try again.', type: 'error' });
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const sortedAndFilteredSkuRates = useMemo(() => {
    let filtered = skuRates.filter(rate => {
        const lowercasedTerm = searchTerm.toLowerCase();
        const matchesSearchTerm = 
            (rate.skus?.name && rate.skus.name.toLowerCase().includes(lowercasedTerm)) ||
            (rate.skus?.packages?.name && rate.skus.packages.name.toLowerCase().includes(lowercasedTerm)) ||
            (rate.account_categories?.name && rate.account_categories.name.toLowerCase().includes(lowercasedTerm));

        const matchesStatus = (
            statusFilter === 'all' ||
            (statusFilter === 'active' && rate.is_active) ||
            (statusFilter === 'inactive' && !rate.is_active)
        );

        const matchesCategory = (
            categoryFilter === 'all' ||
            rate.account_category_id.toString() === categoryFilter
        );

        return matchesSearchTerm && matchesStatus && matchesCategory;
    });

    // Sorting logic
    filtered.sort((a, b) => {
        const aValue = getNestedValue(a, sortColumn);
        const bValue = getNestedValue(b, sortColumn);

        if (aValue === null || aValue === undefined) return 1;
        if (bValue === null || bValue === undefined) return -1;

        let comparison = 0;
        if (typeof aValue === 'string' && typeof bValue === 'string') {
            comparison = aValue.localeCompare(bValue);
        } else if (typeof aValue === 'number' && typeof bValue === 'number') {
            comparison = aValue - bValue;
        } else if (typeof aValue === 'boolean' && typeof bValue === 'boolean') {
            comparison = aValue === bValue ? 0 : aValue ? -1 : 1; // true comes first
        }

        return sortDirection === 'asc' ? comparison : -comparison;
    });

    return filtered;

  }, [skuRates, searchTerm, statusFilter, categoryFilter, sortColumn, sortDirection]);


  const handleOpenFormModal = (rate: SkuRateWithRelations | null = null) => {
    setSelectedSkuRate(rate);
    setNotification(null);
    setIsFormModalOpen(true);
  };

  const handleCloseFormModal = () => {
    setIsFormModalOpen(false);
    setSelectedSkuRate(null);
  };
  
  const handleOpenBulkModal = () => setIsBulkModalOpen(true);
  const handleCloseBulkModal = () => setIsBulkModalOpen(false);

  const handleOpenConfirmModal = (rate: SkuRateWithRelations) => {
    setSelectedSkuRate(rate);
    setNotification(null);
    setIsConfirmModalOpen(true);
  };

  const handleCloseConfirmModal = () => {
    setIsConfirmModalOpen(false);
    setSelectedSkuRate(null);
  };

  const handleFormSubmit = async (formData: Omit<SkuRate, 'id' | 'created_at'>): Promise<boolean> => {
    try {
      if (selectedSkuRate) {
        await updateSkuRate(selectedSkuRate.id, formData);
        setNotification({ message: 'SKU Rate updated successfully!', type: 'success' });
      } else {
        await createSkuRate(formData);
        setNotification({ message: 'SKU Rate created successfully!', type: 'success' });
      }
      fetchData();
      return true;
    } catch (err) {
      const error = err as Error;
      const message = error.message.includes('unique constraint') 
        ? 'This SKU already has a rate for the selected account category.'
        : selectedSkuRate ? 'Failed to update SKU rate.' : 'Failed to create SKU rate.';
      setNotification({ message, type: 'error' });
      console.error(err);
      return false;
    }
  };

  const handleBulkFormSubmit = async (rates: Omit<SkuRate, 'id' | 'created_at'>[]): Promise<boolean> => {
    try {
        await upsertSkuRates(rates);
        setNotification({ message: 'SKU rates updated successfully!', type: 'success' });
        fetchData();
        return true;
    } catch(err) {
        setNotification({ message: 'Failed to perform bulk update.', type: 'error' });
        console.error(err);
        return false;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedSkuRate) return;
    setIsDeleting(true);
    try {
      await deleteSkuRate(selectedSkuRate.id);
      setNotification({ message: 'SKU Rate deleted successfully!', type: 'success' });
      fetchData();
      handleCloseConfirmModal();
    } catch (err) {
      setNotification({ message: 'Failed to delete SKU rate.', type: 'error' });
      console.error(err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSort = (column: SortableColumn) => {
    if (sortColumn === column) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const renderSortableHeader = (label: string, columnKey: SortableColumn) => {
    const isSorted = sortColumn === columnKey;
    return (
      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
        <button className="flex items-center space-x-1 group" onClick={() => handleSort(columnKey)}>
          <span className="group-hover:text-gray-800 dark:group-hover:text-gray-100">{label}</span>
          <span className={`transition-opacity duration-200 ${isSorted ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'}`}>
            {isSorted && sortDirection === 'asc' ? '▲' : '▼'}
          </span>
        </button>
      </th>
    );
  };


  return (
    <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-8">
      {notification && <Notification message={notification.message} type={notification.type} onClose={() => setNotification(null)} />}
      <div className="container mx-auto">
        <div className="flex justify-between items-center mb-6">
            <h2 className="text-3xl font-semibold text-gray-800 dark:text-gray-200">SKU Rates</h2>
            <div className="space-x-2">
                {hasPermission('update_sku_rates') && (
                     <button
                        onClick={handleOpenBulkModal}
                        className="px-4 py-2 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                    >
                        Bulk Update Rates
                    </button>
                )}
                {hasPermission('create_sku_rates') && (
                    <button
                        onClick={() => handleOpenFormModal()}
                        className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    >
                        Add New Rate
                    </button>
                )}
            </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <div className="relative md:col-span-1">
                     <input
                        type="text"
                        placeholder="Search by SKU, Package, or Category..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 text-gray-900 placeholder-gray-500 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 o 11-14 0 7 7 0 0114 0z" /></svg>
                    </div>
                </div>
                 <div className="w-full md:col-span-1">
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="w-full px-4 py-2 text-gray-900 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    >
                        <option value="all">All Categories</option>
                        {accountCategories.map(category => (
                            <option key={category.id} value={category.id}>{category.name}</option>
                        ))}
                    </select>
                </div>
                <div className="w-full md:col-span-1">
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
                        className="w-full px-4 py-2 text-gray-900 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    >
                        <option value="all">All Statuses</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>
                </div>
            </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
                {loading ? (
                    <div className="p-6 text-center text-gray-500 dark:text-gray-400">Loading SKU Rates...</div>
                ) : sortedAndFilteredSkuRates.length === 0 ? (
                    <div className="p-6 text-center text-gray-500 dark:text-gray-400">No SKU Rates match your criteria.</div>
                ) : (
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            {renderSortableHeader('SKU', 'skus.name')}
                            {renderSortableHeader('Package', 'skus.packages.name')}
                            {renderSortableHeader('Account Category', 'account_categories.name')}
                            {renderSortableHeader('Rate', 'rate')}
                            {renderSortableHeader('Promo Rate', 'promo_rate')}
                            {renderSortableHeader('Discount Amount', 'discount_amount')}
                            {renderSortableHeader('Status', 'is_active')}
                            <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {sortedAndFilteredSkuRates.map((rate) => (
                            <tr key={rate.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{rate.skus?.name || 'N/A'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{rate.skus?.packages ? `${rate.skus.packages.name} (${rate.skus.packages.quantity_ml}ML)` : 'N/A'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{rate.account_categories?.name || 'N/A'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{rate.rate}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{rate.promo_rate ?? '-'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{rate.discount_amount}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${rate.is_active ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'}`}>
                                        {rate.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                    {hasPermission('update_sku_rates') && (
                                        <button onClick={() => handleOpenFormModal(rate)} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">Edit</button>
                                    )}
                                    {hasPermission('delete_sku_rates') && (
                                        <button onClick={() => handleOpenConfirmModal(rate)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300">Delete</button>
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
      <SkuRateFormModal
        isOpen={isFormModalOpen}
        onClose={handleCloseFormModal}
        onSubmit={handleFormSubmit}
        initialData={selectedSkuRate}
        allSkus={skus}
        allAccountCategories={accountCategories}
      />
      <BulkSkuRateFormModal 
        isOpen={isBulkModalOpen}
        onClose={handleCloseBulkModal}
        onSubmit={handleBulkFormSubmit}
        allSkus={skus}
        allAccountCategories={accountCategories}
        existingRates={skuRates}
      />
      {selectedSkuRate && (
          <ConfirmationModal
            isOpen={isConfirmModalOpen}
            onClose={handleCloseConfirmModal}
            onConfirm={handleDeleteConfirm}
            title="Delete SKU Rate"
            message={`Are you sure you want to delete the rate for ${selectedSkuRate.skus?.name}? This action cannot be undone.`}
            isLoading={isDeleting}
          />
      )}
    </main>
  );
};

export default SkuRatesPage;