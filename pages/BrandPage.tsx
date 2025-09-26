import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  getBrands,
  createBrand,
  updateBrand,
  deleteBrand,
} from '../services/brandService';
import type { Brand } from '../types';
import BrandFormModal from '../components/BrandFormModal';
import ConfirmationModal from '../components/ConfirmationModal';
import Notification from '../components/Notification';
import { useAuth } from '../hooks/useAuth';

const BrandPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const fetchBrands = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getBrands();
      setBrands(data);
    } catch (err) {
      setNotification({ message: 'Failed to fetch brands. Please try again.', type: 'error' });
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBrands();
  }, [fetchBrands]);

  const filteredBrands = useMemo(() => {
    return brands.filter(brand => {
        const lowercasedTerm = searchTerm.toLowerCase();
        const matchesSearchTerm = brand.name.toLowerCase().includes(lowercasedTerm);

        const matchesStatus = (
            statusFilter === 'all' ||
            (statusFilter === 'active' && brand.is_active) ||
            (statusFilter === 'inactive' && !brand.is_active)
        );

        return matchesSearchTerm && matchesStatus;
    });
  }, [brands, searchTerm, statusFilter]);


  const handleOpenFormModal = (brand: Brand | null = null) => {
    setSelectedBrand(brand);
    setNotification(null);
    setIsFormModalOpen(true);
  };

  const handleCloseFormModal = () => {
    setIsFormModalOpen(false);
    setSelectedBrand(null);
  };

  const handleOpenConfirmModal = (brand: Brand) => {
    setSelectedBrand(brand);
    setNotification(null);
    setIsConfirmModalOpen(true);
  };

  const handleCloseConfirmModal = () => {
    setIsConfirmModalOpen(false);
    setSelectedBrand(null);
  };

  const handleFormSubmit = async (formData: Omit<Brand, 'id' | 'created_at'>): Promise<boolean> => {
    try {
      if (selectedBrand) {
        await updateBrand(selectedBrand.id, formData);
        setNotification({ message: 'Brand updated successfully!', type: 'success' });
      } else {
        await createBrand(formData);
        setNotification({ message: 'Brand created successfully!', type: 'success' });
      }
      fetchBrands();
      return true;
    } catch (err) {
      setNotification({ message: selectedBrand ? 'Failed to update brand.' : 'Failed to create brand.', type: 'error' });
      console.error(err);
      return false;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedBrand) return;
    setIsDeleting(true);
    try {
      await deleteBrand(selectedBrand.id);
      setNotification({ message: 'Brand deleted successfully!', type: 'success' });
      fetchBrands();
      handleCloseConfirmModal();
    } catch (err) {
      setNotification({ message: 'Failed to delete brand.', type: 'error' });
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
            <h2 className="text-3xl font-semibold text-gray-800 dark:text-gray-200">Brand Setup</h2>
            {hasPermission('create_brands') && (
                <button
                    onClick={() => handleOpenFormModal()}
                    className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                    Add New Brand
                </button>
            )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden p-6 mb-6">
            <div className="flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-4">
                <div className="relative flex-1 w-full">
                     <input
                        type="text"
                        placeholder="Search by name..."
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
                    <div className="p-6 text-center text-gray-500 dark:text-gray-400">Loading brands...</div>
                ) : filteredBrands.length === 0 ? (
                    <div className="p-6 text-center text-gray-500 dark:text-gray-400">No brands match your criteria.</div>
                ) : (
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Name</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                            <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {filteredBrands.map((brand) => (
                            <tr key={brand.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{brand.name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${brand.is_active ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'}`}>
                                        {brand.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                    {hasPermission('update_brands') && (
                                        <button onClick={() => handleOpenFormModal(brand)} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">Edit</button>
                                    )}
                                    {hasPermission('delete_brands') && (
                                        <button onClick={() => handleOpenConfirmModal(brand)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300">Delete</button>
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
      <BrandFormModal
        isOpen={isFormModalOpen}
        onClose={handleCloseFormModal}
        onSubmit={handleFormSubmit}
        initialData={selectedBrand}
      />
      {selectedBrand && (
          <ConfirmationModal
            isOpen={isConfirmModalOpen}
            onClose={handleCloseConfirmModal}
            onConfirm={handleDeleteConfirm}
            title="Delete Brand"
            message={`Are you sure you want to delete ${selectedBrand.name}? This action cannot be undone.`}
            isLoading={isDeleting}
          />
      )}
    </main>
  );
};

export default BrandPage;