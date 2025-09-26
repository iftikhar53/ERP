import React, { useState, useEffect } from 'react';
import type { Sku, Brand, Package } from '../types';

interface SkuFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: Omit<Sku, 'created_at'>) => Promise<boolean>;
  initialData: Sku | null;
  allBrands: Brand[];
  allPackages: Package[];
}

const SkuFormModal: React.FC<SkuFormModalProps> = ({ isOpen, onClose, onSubmit, initialData, allBrands, allPackages }) => {
  const [skuId, setSkuId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [packageId, setPackageId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [generatedName, setGeneratedName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ id?: string, brand?: string; package?: string; }>();

  useEffect(() => {
    if (initialData) {
      setSkuId(initialData.id.toString());
      setBrandId(initialData.brand_id.toString());
      setPackageId(initialData.package_id.toString());
      setIsActive(initialData.is_active);
    } else {
      setSkuId('');
      setBrandId('');
      setPackageId('');
      setIsActive(true);
    }
    setErrors({});
    setIsSubmitting(false);
  }, [initialData, isOpen]);

  useEffect(() => {
    const selectedBrand = allBrands.find(b => b.id.toString() === brandId);
    const selectedPackage = allPackages.find(p => p.id.toString() === packageId);
    if (selectedBrand && selectedPackage) {
      setGeneratedName(`${selectedBrand.name} ${selectedPackage.name}`);
    } else {
      setGeneratedName('');
    }
  }, [brandId, packageId, allBrands, allPackages]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors: { id?: string; brand?: string; package?: string } = {};
    if (!skuId) {
        newErrors.id = 'SKU ID is required.';
    } else if (!/^\d+$/.test(skuId)) {
        newErrors.id = 'SKU ID must be a valid number.';
    }
    if (!brandId) {
      newErrors.brand = 'Brand is required.';
    }
    if (!packageId) {
      newErrors.package = 'Package is required.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    const success = await onSubmit({
      id: parseInt(skuId, 10),
      name: generatedName,
      brand_id: parseInt(brandId, 10),
      package_id: parseInt(packageId, 10),
      is_active: isActive
    });
    setIsSubmitting(false);
    if(success) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-40 flex justify-center items-center" aria-modal="true" role="dialog">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md m-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{initialData ? 'Edit SKU' : 'Add New SKU'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">&times;</button>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-4">
            <div>
              <label htmlFor="skuId" className="block text-sm font-medium text-gray-700 dark:text-gray-300">SKU ID <span className="text-red-500">*</span></label>
              <input
                type="number"
                id="skuId"
                value={skuId}
                onChange={(e) => setSkuId(e.target.value)}
                readOnly={!!initialData}
                className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm read-only:bg-gray-100 dark:read-only:bg-gray-600"
              />
              {errors?.id && <p className="text-red-500 text-xs mt-1">{errors.id}</p>}
            </div>
            <div>
              <label htmlFor="brand" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Brand <span className="text-red-500">*</span></label>
              <select
                id="brand"
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              >
                <option value="" disabled>Select a brand</option>
                {allBrands.map(brand => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
              </select>
              {errors?.brand && <p className="text-red-500 text-xs mt-1">{errors.brand}</p>}
            </div>
             <div>
              <label htmlFor="package" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Package <span className="text-red-500">*</span></label>
              <select
                id="package"
                value={packageId}
                onChange={(e) => setPackageId(e.target.value)}
                className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              >
                <option value="" disabled>Select a package</option>
                {allPackages.map(pkg => <option key={pkg.id} value={pkg.id}>{`${pkg.name}`}</option>)}
              </select>
              {errors?.package && <p className="text-red-500 text-xs mt-1">{errors.package}</p>}
            </div>
             <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Generated SKU Name</label>
              <input
                type="text"
                value={generatedName}
                readOnly
                className="mt-1 block w-full px-3 py-2 bg-gray-100 dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded-md shadow-sm sm:text-sm cursor-not-allowed"
              />
            </div>
            <div className="flex items-center">
              <input
                id="is_active"
                name="is_active"
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="is_active" className="ml-2 block text-sm text-gray-900 dark:text-gray-300">
                Active
              </label>
            </div>
          </div>
          <div className="mt-6 flex justify-end space-x-3">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg shadow-sm hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting || !generatedName} className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-blue-400">
              {isSubmitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SkuFormModal;