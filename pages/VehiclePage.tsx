import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} from '../services/vehicleService';
import type { Vehicle } from '../types';
import VehicleFormModal from '../components/VehicleFormModal';
import ConfirmationModal from '../components/ConfirmationModal';
import Notification from '../components/Notification';
import { useAuth } from '../hooks/useAuth';

const VehiclePage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const fetchVehicles = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getVehicles();
      setVehicles(data);
    } catch (err) {
      setNotification({ message: 'Failed to fetch vehicles. Please try again.', type: 'error' });
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const filteredVehicles = useMemo(() => {
    return vehicles.filter(vehicle => {
        const lowercasedTerm = searchTerm.toLowerCase();
        const matchesSearchTerm = (
            vehicle.registration_number.toLowerCase().includes(lowercasedTerm) ||
            (vehicle.make && vehicle.make.toLowerCase().includes(lowercasedTerm)) ||
            (vehicle.model && vehicle.model.toLowerCase().includes(lowercasedTerm))
        );

        const matchesStatus = (
            statusFilter === 'all' ||
            (statusFilter === 'active' && vehicle.is_active) ||
            (statusFilter === 'inactive' && !vehicle.is_active)
        );

        return matchesSearchTerm && matchesStatus;
    });
  }, [vehicles, searchTerm, statusFilter]);


  const handleOpenFormModal = (vehicle: Vehicle | null = null) => {
    setSelectedVehicle(vehicle);
    setNotification(null);
    setIsFormModalOpen(true);
  };

  const handleCloseFormModal = () => {
    setIsFormModalOpen(false);
    setSelectedVehicle(null);
  };

  const handleOpenConfirmModal = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setNotification(null);
    setIsConfirmModalOpen(true);
  };

  const handleCloseConfirmModal = () => {
    setIsConfirmModalOpen(false);
    setSelectedVehicle(null);
  };

  const handleFormSubmit = async (formData: Omit<Vehicle, 'id' | 'created_at'>): Promise<boolean> => {
    try {
      if (selectedVehicle) {
        await updateVehicle(selectedVehicle.id, formData);
        setNotification({ message: 'Vehicle updated successfully!', type: 'success' });
      } else {
        await createVehicle(formData);
        setNotification({ message: 'Vehicle created successfully!', type: 'success' });
      }
      fetchVehicles();
      return true;
    } catch (err) {
      const error = err as Error;
      const message = error.message.includes('unique constraint') 
        ? 'A vehicle with this registration number already exists.'
        : selectedVehicle ? 'Failed to update vehicle.' : 'Failed to create vehicle.';
      setNotification({ message, type: 'error' });
      console.error(err);
      return false;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedVehicle) return;
    setIsDeleting(true);
    try {
      await deleteVehicle(selectedVehicle.id);
      setNotification({ message: 'Vehicle deleted successfully!', type: 'success' });
      fetchVehicles();
      handleCloseConfirmModal();
    } catch (err) {
      setNotification({ message: 'Failed to delete vehicle.', type: 'error' });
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
            <h2 className="text-3xl font-semibold text-gray-800 dark:text-gray-200">Vehicle Setup</h2>
            {hasPermission('create_vehicles') && (
                <button
                    onClick={() => handleOpenFormModal()}
                    className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                    Add New Vehicle
                </button>
            )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden p-6 mb-6">
            <div className="flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-4">
                <div className="relative flex-1 w-full">
                     <input
                        type="text"
                        placeholder="Search by registration, make, or model..."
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
                    <div className="p-6 text-center text-gray-500 dark:text-gray-400">Loading vehicles...</div>
                ) : filteredVehicles.length === 0 ? (
                    <div className="p-6 text-center text-gray-500 dark:text-gray-400">No vehicles match your criteria.</div>
                ) : (
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Registration #</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Make & Model</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Year</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                            <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {filteredVehicles.map((vehicle) => (
                            <tr key={vehicle.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{vehicle.registration_number}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{vehicle.make || '-'} {vehicle.model}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{vehicle.year || '-'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${vehicle.is_active ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'}`}>
                                        {vehicle.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                    {hasPermission('update_vehicles') && (
                                        <button onClick={() => handleOpenFormModal(vehicle)} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">Edit</button>
                                    )}
                                    {hasPermission('delete_vehicles') && (
                                        <button onClick={() => handleOpenConfirmModal(vehicle)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300">Delete</button>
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
      <VehicleFormModal
        isOpen={isFormModalOpen}
        onClose={handleCloseFormModal}
        onSubmit={handleFormSubmit}
        initialData={selectedVehicle}
      />
      {selectedVehicle && (
          <ConfirmationModal
            isOpen={isConfirmModalOpen}
            onClose={handleCloseConfirmModal}
            onConfirm={handleDeleteConfirm}
            title="Delete Vehicle"
            message={`Are you sure you want to delete vehicle ${selectedVehicle.registration_number}? This action cannot be undone.`}
            isLoading={isDeleting}
          />
      )}
    </main>
  );
};

export default VehiclePage;