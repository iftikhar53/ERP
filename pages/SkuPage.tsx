import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  getSkus,
  createSku,
  updateSku,
  deleteSku,
} from '../services/skuService';
import { getBrands } from '../services/brandService';
import { getPackages } from '../services/packageService';
import type { SkuWithRelations, Brand, Package, Sku } from '../types';
import SkuFormModal from '../components/SkuFormModal';
import ConfirmationModal from '../components/ConfirmationModal';
import Notification from '../components/Notification';
import { useAuth } from '../hooks/useAuth';

const getNestedValue = (obj: any, path: string) => {
    return path.split('.').reduce((o, i) => (o ? o[i] : undefined), obj);
};

type SortableColumn = 'id' | 'name' | 'brands.name' | 'packages.name' | 'is_active';


const SkuPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [skus, setSkus] = useState<SkuWithRelations[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);

  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [selectedSku, setSelectedSku] = useState<SkuWithRelations | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  
  const [sortColumn, setSortColumn] = useState<SortableColumn>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [skusData, brandsData, packagesData] = await Promise.all([
        getSkus(),
        getBrands(),
        getPackages(),
      ]);
      setSkus(skusData);
      setBrands(brandsData.filter(b => b.is_active));
      setPackages(packagesData.filter(p => p.is_active));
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

  const sortedAndFilteredSkus = useMemo(() => {
    let filtered = skus.filter(sku => {
        const lowercasedTerm = searchTerm.toLowerCase();
        const matchesSearchTerm =
            sku.id.toString().includes(lowercasedTerm) ||
            sku.name.toLowerCase().includes(lowercasedTerm) ||
            (sku.brands?.name.toLowerCase().includes(lowercasedTerm)) ||
            (sku.packages?.name.toLowerCase().includes(lowercasedTerm));

        const matchesStatus =
            statusFilter === 'all' ||
            (statusFilter === 'active' && sku.is_active) ||
            (statusFilter === 'inactive' && !sku.is_active);

        return matchesSearchTerm && matchesStatus;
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

  }, [skus, searchTerm, statusFilter, sortColumn, sortDirection]);


  const handleOpenFormModal = (sku: SkuWithRelations | null = null) => {
    setSelectedSku(sku);
    setNotification(null);
    setIsFormModalOpen(true);
  };

  const handleCloseFormModal = () => {
    setIsFormModalOpen(false);
    setSelectedSku(null);
  };

  const handleOpenConfirmModal = (sku: SkuWithRelations) => {
    setSelectedSku(sku);
    setNotification(null);
    setIsConfirmModalOpen(true);
  };

  const handleCloseConfirmModal = () => {
    setIsConfirmModalOpen(false);
    setSelectedSku(null);
  };

  const handleFormSubmit = async (formData: Omit<Sku, 'created_at'>): Promise<boolean> => {
    try {
      if (selectedSku) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { id, ...updateData } = formData;
        await updateSku(selectedSku.id, updateData);
        setNotification({ message: 'SKU updated successfully!', type: 'success' });
      } else {
        await createSku(formData);
        setNotification({ message: 'SKU created successfully!', type: 'success' });
      }
      fetchData();
      return true;
    } catch (err) {
      const error = err as Error & { code?: string };
      let message = selectedSku ? 'Failed to update SKU.' : 'Failed to create SKU.';
      
      if (error.message.includes('unique constraint "skus_pkey"')) {
        message = 'A SKU with this ID already exists.';
      } else if (error.message.includes('unique constraint "skus_brand_id_package_id_key"')) {
        message = 'A SKU with this brand and package combination already exists.';
      }
      
      setNotification({ message, type: 'error' });
      console.error(err);
      return false;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedSku) return;
    setIsDeleting(true);
    try {
      await deleteSku(selectedSku.id);
      setNotification({ message: 'SKU deleted successfully!', type: 'success' });
      fetchData();
      handleCloseConfirmModal();
    } catch (err) {
      setNotification({ message: 'Failed to delete SKU.', type: 'error' });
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
            <h2 className="text-3xl font-semibold text-gray-800 dark:text-gray-200">SKU Setup</h2>
            {hasPermission('create_skus') && (
                <button
                    onClick={() => handleOpenFormModal()}
                    className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                    Add New SKU
                </button>
            )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden p-6 mb-6">
            <div className="flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-4">
                <div className="relative flex-1 w-full">
                     <input
                        type="text"
                        placeholder="Search by ID, name, brand, or package..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 text-gray-900 placeholder-gray-500 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    </div>
                </div>
                <div className="w-full md:w-auto">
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
                    <div className="p-6 text-center text-gray-500 dark:text-gray-400">Loading SKUs...</div>
                ) : sortedAndFilteredSkus.length === 0 ? (
                    <div className="p-6 text-center text-gray-500 dark:text-gray-400">No SKUs match your criteria.</div>
                ) : (
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            {renderSortableHeader('ID', 'id')}
                            {renderSortableHeader('SKU Name', 'name')}
                            {renderSortableHeader('Brand', 'brands.name')}
                            {renderSortableHeader('Package', 'packages.name')}
                            {renderSortableHeader('Status', 'is_active')}
                            <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {sortedAndFilteredSkus.map((sku) => (
                            <tr key={sku.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{sku.id}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{sku.name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{sku.brands?.name || 'N/A'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{sku.packages ? `${sku.packages.name} (${sku.packages.quantity_ml}ML)` : 'N/A'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${sku.is_active ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'}`}>
                                        {sku.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                    {hasPermission('update_skus') && (
                                        <button onClick={() => handleOpenFormModal(sku)} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">Edit</button>
                                    )}
                                    {hasPermission('delete_skus') && (
                                        <button onClick={() => handleOpenConfirmModal(sku)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300">Delete</button>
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
      <SkuFormModal
        isOpen={isFormModalOpen}
        onClose={handleCloseFormModal}
        onSubmit={handleFormSubmit}
        initialData={selectedSku}
        allBrands={brands}
        allPackages={packages}
      />
      {selectedSku && (
          <ConfirmationModal
            isOpen={isConfirmModalOpen}
            onClose={handleCloseConfirmModal}
            onConfirm={handleDeleteConfirm}
            title="Delete SKU"
            message={`Are you sure you want to delete ${selectedSku.name}? This action cannot be undone.`}
            isLoading={isDeleting}
          />
      )}
    </main>
  );
};

export default SkuPage;