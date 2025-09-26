import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
// FIX: Added SkuRateWithRelations and AccountCategory to type imports.
import type { Salesman, Vehicle, AccountWithRelations, OrderBooker, SkuWithRelations, SkuRate, SkuRateWithRelations, AccountCategory, SaleEntryData } from '../types';
import Notification from '../components/Notification';

import { getSalesmen } from '../services/salesmanService';
import { getVehicles } from '../services/vehicleService';
import { getAccounts } from '../services/accountService';
import { getOrderBookers } from '../services/orderBookerService';
import { getSkus } from '../services/skuService';
import { getSkuRates } from '../services/skuRateService';
import { createBaseMarketSale, updateBaseMarketSale, getBaseMarketSaleDetails, SaleEntryPayload } from '../services/saleService';
import { getAccountCategories } from '../services/accountCategoryService';

type SkuLoadInput = {
    load_out: string;
    load_in: string;
};

const getNestedValue = (obj: any, path: string) => {
    return path.split('.').reduce((o, i) => (o ? o[i] : undefined), obj);
};

type SortableColumn = 'id' | 'name' | 'packages.name';


const BaseMarketSalePage: React.FC = () => {
    const { saleId } = useParams<{ saleId: string }>();
    const navigate = useNavigate();
    const isEditMode = !!saleId;

    // Data stores
    const [salesmen, setSalesmen] = useState<Salesman[]>([]);
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [accounts, setAccounts] = useState<AccountWithRelations[]>([]);
    const [orderBookers, setOrderBookers] = useState<OrderBooker[]>([]);
    const [allSkus, setAllSkus] = useState<SkuWithRelations[]>([]);
    const [skuRates, setSkuRates] = useState<SkuRateWithRelations[]>([]);
    const [accountCategories, setAccountCategories] = useState<AccountCategory[]>([]);


    // Form state
    const [saleDate, setSaleDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedSalesmanId, setSelectedSalesmanId] = useState('');
    const [selectedVehicleId, setSelectedVehicleId] = useState('');
    const [selectedAccountId, setSelectedAccountId] = useState('');
    const [selectedOrderBookerIds, setSelectedOrderBookerIds] = useState<number[]>([]);

    // SKU table state
    const [skuInputs, setSkuInputs] = useState<Record<number, Record<number, SkuLoadInput>>>({ 1: {} });
    const [bookerSaleInputs, setBookerSaleInputs] = useState<Record<number, { [bookerId: number]: string }>>({});
    const [bookerReturnInputs, setBookerReturnInputs] = useState<Record<number, { [bookerId: number]: string }>>({});
    const [sortColumn, setSortColumn] = useState<SortableColumn>('id');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
    const [bookerTaxes, setBookerTaxes] = useState<Record<number, string>>({});
    const [spotSaleTaxAmount, setSpotSaleTaxAmount] = useState<string>('0');
    
    // Load management state
    const [loads, setLoads] = useState<{ id: number; name: string; paperNumber: string }[]>([{ id: 1, name: 'Load 1', paperNumber: '' }]);
    const [activeLoadId, setActiveLoadId] = useState(1);

    // Empty Entry state
    const [emptiesReceived, setEmptiesReceived] = useState<Record<number, string>>({});


    // UI state
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    // FIX: Updated the notification state to allow 'info' as a message type, resolving a TypeScript error.
    const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

    // Fetch dropdown data and populate form for edit mode
    useEffect(() => {
        const fetchDependencies = async () => {
            try {
                setLoading(true);
                const [salesmenData, vehiclesData, accountsData, orderBookersData, skusData, skuRatesData, categoriesData] = await Promise.all([
                    getSalesmen(), getVehicles(), getAccounts(), getOrderBookers(), getSkus(), getSkuRates(), getAccountCategories()
                ]);

                setSalesmen(salesmenData.filter(s => s.is_active || (isEditMode && s.id.toString() === selectedSalesmanId)));
                setVehicles(vehiclesData.filter(v => v.is_active || (isEditMode && v.id.toString() === selectedVehicleId)));
                setAccounts(accountsData);
                setOrderBookers(orderBookersData);
                setAllSkus(skusData);
                setSkuRates(skuRatesData);
                setAccountCategories(categoriesData);

                if (isEditMode) {
                    const saleData = await getBaseMarketSaleDetails(parseInt(saleId, 10));
                    populateFormForEdit(saleData);
                } else {
                    resetFormState(skusData, accountsData, categoriesData);
                }
            } catch (err) {
                setNotification({ message: 'Failed to load required data. Please refresh the page.', type: 'error' });
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        const populateFormForEdit = (data: SaleEntryData) => {
            setSaleDate(data.sale_details.sale_date);
            setSelectedSalesmanId(data.sale_details.salesman_id.toString());
            setSelectedVehicleId(data.sale_details.vehicle_id.toString());
            setSelectedAccountId(data.sale_details.account_id.toString());

            const bookerIds = new Set<number>();
            data.sale_items.forEach(item => item.order_booker_sales.forEach(bs => bookerIds.add(bs.order_booker_id)));
            data.total_taxes?.booker_taxes.forEach(bt => bookerIds.add(bt.order_booker_id));
            setSelectedOrderBookerIds(Array.from(bookerIds));

            // Simplify loads to 1 for edit mode
            setLoads([{ id: 1, name: 'Load 1', paperNumber: (data.paper_numbers || []).join(', ') }]);
            setActiveLoadId(1);

            const newSkuInputs: Record<number, SkuLoadInput> = {};
            const newBookerSaleInputs: Record<number, { [bookerId: number]: string }> = {};
            const newBookerReturnInputs: Record<number, { [bookerId: number]: string }> = {};

            data.sale_items.forEach(item => {
                newSkuInputs[item.sku_id] = { load_out: item.load_out.toString(), load_in: item.load_in.toString() };
                item.order_booker_sales.forEach(bs => {
                    if (!newBookerSaleInputs[item.sku_id]) newBookerSaleInputs[item.sku_id] = {};
                    if (!newBookerReturnInputs[item.sku_id]) newBookerReturnInputs[item.sku_id] = {};
                    const dispatchQty = (bs.quantity || 0) + (bs.return_quantity || 0);
                    newBookerSaleInputs[item.sku_id][bs.order_booker_id] = dispatchQty > 0 ? dispatchQty.toString() : '';
                    newBookerReturnInputs[item.sku_id][bs.order_booker_id] = bs.return_quantity ? bs.return_quantity.toString() : '';
                });
            });
            setSkuInputs({ 1: newSkuInputs });
            setBookerSaleInputs(newBookerSaleInputs);
            setBookerReturnInputs(newBookerReturnInputs);
            
            setSpotSaleTaxAmount(data.total_taxes?.spot_sale_tax.toString() || '0');
            const newBookerTaxes: Record<number, string> = {};
            data.total_taxes?.booker_taxes.forEach(bt => newBookerTaxes[bt.order_booker_id] = bt.tax_amount.toString());
            setBookerTaxes(newBookerTaxes);

            const newEmpties: Record<number, string> = {};
            data.empties_received?.forEach(er => newEmpties[er.package_id] = er.quantity.toString());
            setEmptiesReceived(newEmpties);
        };
        
        const resetFormState = (skus: SkuWithRelations[], accounts: AccountWithRelations[], categories: AccountCategory[]) => {
            const baseMarketCategory = categories.find(c => c.name.toLowerCase() === 'base market');
            if (baseMarketCategory) {
                const baseMarketAccount = accounts.find(a => a.account_category_id === baseMarketCategory.id && a.is_active);
                if (baseMarketAccount) {
                    setSelectedAccountId(baseMarketAccount.id.toString());
                } else {
                    setNotification({ message: 'No active "Base Market" account found. Please set one up.', type: 'error' });
                }
            } else {
                 setNotification({ message: 'Could not find "Base Market" account category. Please create it.', type: 'error' });
            }

            const initialSkuInputs: Record<number, SkuLoadInput> = {};
            skus.forEach(sku => { initialSkuInputs[sku.id] = { load_out: '', load_in: '' }; });
            setSkuInputs({ 1: initialSkuInputs });
            setBookerSaleInputs({});
            setBookerReturnInputs({});
            setEmptiesReceived({});
        };

        fetchDependencies();
    }, [saleId, isEditMode]);

    const selectedAccount = useMemo(() => {
        return accounts.find(a => a.id.toString() === selectedAccountId);
    }, [selectedAccountId, accounts]);

    const handleSkuInputChange = (skuId: number, field: keyof SkuLoadInput, value: string) => {
        setSkuInputs(prev => ({
            ...prev,
            [activeLoadId]: {
                ...prev[activeLoadId],
                [skuId]: {
                    ...(prev[activeLoadId]?.[skuId] || { load_out: '', load_in: '' }),
                    [field]: value,
                }
            }
        }));
    };

    const handleBookerSaleChange = (skuId: number, bookerId: number, value: string) => {
        setBookerSaleInputs(prev => ({
            ...prev,
            [skuId]: {
                ...prev[skuId],
                [bookerId]: value,
            }
        }));
    };
    
    const handleBookerReturnChange = (skuId: number, bookerId: number, value: string) => {
        setBookerReturnInputs(prev => ({
            ...prev,
            [skuId]: {
                ...prev[skuId],
                [bookerId]: value,
            }
        }));
    };

    const handleEmptyChange = (packageId: number, value: string) => {
        setEmptiesReceived(prev => ({
            ...prev,
            [packageId]: value,
        }));
    };

    const handleBookerTaxChange = (bookerId: number, value: string) => {
        setBookerTaxes(prev => ({
            ...prev,
            [bookerId]: value,
        }));
    };

    const addLoad = () => {
        const newLoadId = (loads[loads.length - 1]?.id || 0) + 1;
        const newLoad = { id: newLoadId, name: `Load ${newLoadId}`, paperNumber: '' };
        setLoads(prev => [...prev, newLoad]);
        setSkuInputs(prev => ({ ...prev, [newLoadId]: {} }));
        setActiveLoadId(newLoadId);
    };

    const removeLoad = (loadIdToRemove: number) => {
        if (loads.length <= 1) return;
        setLoads(prev => prev.filter(l => l.id !== loadIdToRemove));
        
        const newSkuInputs = { ...skuInputs };
        delete newSkuInputs[loadIdToRemove];
        setSkuInputs(newSkuInputs);
        
        if (activeLoadId === loadIdToRemove) {
            setActiveLoadId(loads[0].id);
        }
    };

    const handlePaperNumberChange = (loadId: number, paperNumber: string) => {
        setLoads(prevLoads => prevLoads.map(load => 
            load.id === loadId ? { ...load, paperNumber } : load
        ));
    };
    
    const skuTableData = useMemo(() => {
        const accountCategoryId = selectedAccount?.account_category_id;
        if (!accountCategoryId) return [];

        const skusWithRates = allSkus.filter(sku => 
            skuRates.some(r => r.sku_id === sku.id && r.account_category_id === accountCategoryId)
        );

        skusWithRates.sort((a, b) => {
            const aValue = getNestedValue(a, sortColumn);
            const bValue = getNestedValue(b, sortColumn);
            if (aValue === null || aValue === undefined) return 1;
            if (bValue === null || bValue === undefined) return -1;
            
            if (typeof aValue === 'number' && typeof bValue === 'number') {
                const comparison = aValue - bValue;
                return sortDirection === 'asc' ? comparison : -comparison;
            }

            const comparison = String(aValue).localeCompare(String(bValue));
            return sortDirection === 'asc' ? comparison : -comparison;
        });
        
        return skusWithRates.map(sku => {
            const rateInfo = skuRates.find(r => r.sku_id === sku.id && r.account_category_id === accountCategoryId);
            
            const activeLoadInputs = skuInputs[activeLoadId]?.[sku.id] || { load_out: '', load_in: '' };
            const bookerDispatchInputsForSku = bookerSaleInputs[sku.id] || {};
            const bookerReturnInputsForSku = bookerReturnInputs[sku.id] || {};

            const total_load_out = loads.reduce((sum, load) => sum + (parseFloat(skuInputs[load.id]?.[sku.id]?.load_out) || 0), 0);
            const total_load_in = loads.reduce((sum, load) => sum + (parseFloat(skuInputs[load.id]?.[sku.id]?.load_in) || 0), 0);
            const sale_qty = total_load_out - total_load_in;
            
            const booker_dispatch_qty = selectedOrderBookerIds.reduce((acc, bookerId) => {
                acc[bookerId] = parseFloat(bookerDispatchInputsForSku[bookerId]) || 0;
                return acc;
            }, {} as Record<number, number>);

            const booker_return_qty = selectedOrderBookerIds.reduce((acc, bookerId) => {
                acc[bookerId] = parseFloat(bookerReturnInputsForSku[bookerId]) || 0;
                return acc;
            }, {} as Record<number, number>);
            
            const booker_net_sale_qty = selectedOrderBookerIds.reduce((acc, bookerId) => {
                acc[bookerId] = (booker_dispatch_qty[bookerId] || 0) - (booker_return_qty[bookerId] || 0);
                return acc;
            }, {} as Record<number, number>);


            const totalBookerNetSales = Object.values(booker_net_sale_qty).reduce((sum, qty) => sum + qty, 0);
            const spot_sale_qty = sale_qty - totalBookerNetSales;

            const rate = rateInfo?.rate ?? 0;
            const promo_rate = rateInfo?.promo_rate ?? 0;
            const discount = rateInfo?.discount_amount ?? 0;
            const net_rate = rate - promo_rate - discount;

            const booker_sales_amount = selectedOrderBookerIds.reduce((acc, bookerId) => {
                acc[bookerId] = (booker_net_sale_qty[bookerId] || 0) * net_rate;
                return acc;
            }, {} as Record<number, number>);
            
            const spot_sale_amount = spot_sale_qty * net_rate;
            const total_amount = sale_qty * net_rate;

            return {
                ...sku,
                rate,
                promo_rate,
                discount,
                net_rate,
                active_load_out: activeLoadInputs.load_out,
                active_load_in: activeLoadInputs.load_in,
                total_load_out,
                total_load_in,
                sale_qty,
                booker_dispatch_qty,
                booker_return_qty,
                booker_net_sale_qty,
                spot_sale_qty,
                booker_sales_amount,
                spot_sale_amount,
                total_amount,
            };
        });
    }, [allSkus, selectedAccount, skuRates, skuInputs, bookerSaleInputs, bookerReturnInputs, selectedOrderBookerIds, sortColumn, sortDirection, activeLoadId, loads]);

    const formTotals = useMemo(() => {
        const initial = {
            totalAmount: 0,
            totalLoadOut: 0,
            totalLoadIn: 0,
            totalSaleQty: 0,
            totalSpotSaleQty: 0,
            totalSpotSaleAmount: 0,
            totalBookerDispatchQty: {} as Record<number, number>,
            totalBookerReturnQty: {} as Record<number, number>,
            totalBookerNetSaleQty: {} as Record<number, number>,
            totalBookerSaleAmount: {} as Record<number, number>,
        };

        selectedOrderBookerIds.forEach(id => {
            initial.totalBookerDispatchQty[id] = 0;
            initial.totalBookerReturnQty[id] = 0;
            initial.totalBookerNetSaleQty[id] = 0;
            initial.totalBookerSaleAmount[id] = 0;
        });

        // FIX: Explicitly type `curr` as `any` to resolve TS inference error with complex object.
        return skuTableData.reduce((acc, curr: any) => {
            // FIX: Replaced `Number()` wrapper with direct property access to resolve TS arithmetic errors.
            // The properties are already numbers, and `|| 0` provides a safe fallback.
            acc.totalLoadOut += curr.total_load_out || 0;
            acc.totalLoadIn += curr.total_load_in || 0;
            acc.totalSaleQty += curr.sale_qty || 0;
            acc.totalSpotSaleQty += curr.spot_sale_qty || 0;
            acc.totalSpotSaleAmount += curr.spot_sale_amount || 0;
            acc.totalAmount += curr.total_amount || 0;

            selectedOrderBookerIds.forEach(id => {
                acc.totalBookerDispatchQty[id] += curr.booker_dispatch_qty[id] || 0;
                acc.totalBookerReturnQty[id] += curr.booker_return_qty[id] || 0;
                acc.totalBookerNetSaleQty[id] += curr.booker_net_sale_qty[id] || 0;
                acc.totalBookerSaleAmount[id] += curr.booker_sales_amount[id] || 0;
            });

            return acc;
        }, initial);
    }, [skuTableData, selectedOrderBookerIds]);

    const calculatedSpotSaleTax = useMemo(() => {
        const totalSpotSaleAmountAtFullRate = skuTableData.reduce((acc: number, sku: any) => {
            return acc + (sku.spot_sale_qty * sku.rate);
        }, 0);
        return totalSpotSaleAmountAtFullRate * 0.025;
    }, [skuTableData]);

    useEffect(() => {
        if (!isEditMode) {
            setSpotSaleTaxAmount(calculatedSpotSaleTax.toFixed(2));
        }
    }, [calculatedSpotSaleTax, isEditMode]);
    
    const grandTotals = useMemo(() => {
        const totalBookerTaxes = selectedOrderBookerIds.reduce((sum, id) => {
            return sum + (parseFloat(bookerTaxes[id]) || 0);
        }, 0);

        const spotTax = parseFloat(spotSaleTaxAmount) || 0;

        return {
            spotSaleWithTax: formTotals.totalSpotSaleAmount + spotTax,
            bookerSaleWithTax: selectedOrderBookerIds.reduce((acc, id) => {
                const amount = formTotals.totalBookerSaleAmount[id] || 0;
                const tax = parseFloat(bookerTaxes[id]) || 0;
                acc[id] = amount + tax;
                return acc;
            }, {} as Record<number, number>),
            finalGrandTotal: formTotals.totalAmount + spotTax + totalBookerTaxes,
        };
    }, [formTotals, spotSaleTaxAmount, bookerTaxes, selectedOrderBookerIds]);


    const packageSummaryData = useMemo(() => {
        if (skuTableData.length === 0) return [];

        const summaryMap: Record<string, any> = {};

        skuTableData.forEach(skuRow => {
            if (skuRow.sale_qty <= 0) return;

            const key = `${skuRow.packages?.id}_${skuRow.rate}_${skuRow.promo_rate}_${skuRow.discount}`;

            if (!summaryMap[key]) {
                summaryMap[key] = {
                    key,
                    packageName: skuRow.packages?.name || 'N/A',
                    rate: skuRow.rate,
                    promo_rate: skuRow.promo_rate,
                    discount: skuRow.discount,
                    net_rate: skuRow.net_rate,
                    total_load_out: 0,
                    total_load_in: 0,
                    sale_qty: 0,
                    booker_dispatch_qty: {},
                    booker_return_qty: {},
                    booker_net_sale_qty: {},
                    spot_sale_qty: 0,
                    booker_sales_amount: {},
                    spot_sale_amount: 0,
                    total_amount: 0,
                };
                selectedOrderBookerIds.forEach(id => {
                    summaryMap[key].booker_dispatch_qty[id] = 0;
                    summaryMap[key].booker_return_qty[id] = 0;
                    summaryMap[key].booker_net_sale_qty[id] = 0;
                    summaryMap[key].booker_sales_amount[id] = 0;
                });
            }

            const group = summaryMap[key];
            group.total_load_out += skuRow.total_load_out;
            group.total_load_in += skuRow.total_load_in;
            group.sale_qty += skuRow.sale_qty;
            group.spot_sale_qty += skuRow.spot_sale_qty;
            group.spot_sale_amount += skuRow.spot_sale_amount;
            group.total_amount += skuRow.total_amount;
            selectedOrderBookerIds.forEach(id => {
                group.booker_dispatch_qty[id] += skuRow.booker_dispatch_qty[id] || 0;
                group.booker_return_qty[id] += skuRow.booker_return_qty[id] || 0;
                group.booker_net_sale_qty[id] += skuRow.booker_net_sale_qty[id] || 0;
                group.booker_sales_amount[id] += skuRow.booker_sales_amount[id] || 0;
            });
        });

        return Object.values(summaryMap);
    }, [skuTableData, selectedOrderBookerIds]);

    const packageSummaryTotals = useMemo(() => {
        const initialTotals = {
            totalSaleQty: 0,
            totalBookerNetSaleQty: {} as Record<number, number>,
            totalSpotSaleQty: 0,
            totalAmount: 0,
        };

        selectedOrderBookerIds.forEach(id => {
            initialTotals.totalBookerNetSaleQty[id] = 0;
        });

        return packageSummaryData.reduce((acc, row) => {
            acc.totalSaleQty += row.sale_qty;
            acc.totalSpotSaleQty += row.spot_sale_qty;
            acc.totalAmount += row.total_amount;

            selectedOrderBookerIds.forEach(id => {
                acc.totalBookerNetSaleQty[id] += row.booker_net_sale_qty[id] || 0;
            });

            return acc;
        }, initialTotals);
    }, [packageSummaryData, selectedOrderBookerIds]);

    const ssrbPackageSummary = useMemo(() => {
        return packageSummaryData.filter(p => 
            p.packageName.toLowerCase().includes('ssrb') && p.sale_qty > 0
        );
    }, [packageSummaryData]);
    
    const ssrbTotals = useMemo(() => {
        return ssrbPackageSummary.reduce(
            (acc, row) => {
                const packageId = parseInt(row.key.split('_')[0], 10);
                const emptiesValue = emptiesReceived[packageId] ?? row.sale_qty;
                const empties = parseInt(String(emptiesValue), 10);

                acc.totalSaleQty += row.sale_qty;
                acc.totalEmptiesReceived += isNaN(empties) ? 0 : empties;
                return acc;
            },
            { totalSaleQty: 0, totalEmptiesReceived: 0 }
        );
    }, [ssrbPackageSummary, emptiesReceived]);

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
            <button type="button" className="flex items-center space-x-1 group" onClick={() => handleSort(columnKey)}>
                <span className="group-hover:text-gray-800 dark:group-hover:text-gray-100">{label}</span>
                <span className={`transition-opacity duration-200 ${isSorted ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'}`}>
                {isSorted && sortDirection === 'asc' ? '▲' : '▼'}
                </span>
            </button>
            </th>
        );
    };

    const handleFormKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedSalesmanId || !selectedVehicleId || !selectedAccountId) {
            setNotification({ message: 'Please fill all required fields in the header.', type: 'error' });
            return;
        }

        setIsSubmitting(true);
        setNotification(null);

        const emptiesPayload = ssrbPackageSummary
            .map(pkg => {
                const packageId = parseInt(pkg.key.split('_')[0], 10);
                const quantityStr = emptiesReceived[packageId] ?? pkg.sale_qty.toString();
                const quantity = parseInt(quantityStr, 10);

                if (isNaN(quantity) || quantity < 0) {
                    return null;
                }
                return { package_id: packageId, quantity };
            })
            .filter((e): e is NonNullable<typeof e> => e !== null && e.quantity >= 0);

        const payload: SaleEntryPayload = {
            sale_details: {
                sale_date: saleDate,
                account_id: parseInt(selectedAccountId, 10),
                salesman_id: parseInt(selectedSalesmanId, 10),
                vehicle_id: parseInt(selectedVehicleId, 10),
            },
            paper_numbers: loads.map(l => l.paperNumber).filter(Boolean),
            sale_items: allSkus
                .map((sku) => {
                    const skuId = sku.id;
                    const total_load_out = loads.reduce((sum, load) => sum + (parseFloat(skuInputs[load.id]?.[skuId]?.load_out) || 0), 0);
                    const total_load_in = loads.reduce((sum, load) => sum + (parseFloat(skuInputs[load.id]?.[skuId]?.load_in) || 0), 0);
                    
                    if (total_load_out === 0 && total_load_in === 0) {
                        return null;
                    }
                    
                    const rateInfo = skuRates.find(r => r.sku_id === skuId && r.account_category_id === selectedAccount?.account_category_id);

                    return {
                        sku_id: skuId,
                        load_out: total_load_out,
                        load_in: total_load_in,
                        rate: rateInfo?.rate ?? 0,
                        promo_rate: rateInfo?.promo_rate ?? null,
                        discount_amount: rateInfo?.discount_amount ?? 0,
                        order_booker_sales: selectedOrderBookerIds
                            .map(bookerId => {
                                const dispatchQty = parseFloat(bookerSaleInputs[sku.id]?.[bookerId]) || 0;
                                const returnQty = parseFloat(bookerReturnInputs[sku.id]?.[bookerId]) || 0;
                                const netQty = dispatchQty - returnQty;
                        
                                if (dispatchQty <= 0 && returnQty <= 0) {
                                    return null;
                                }
                                
                                return {
                                    order_booker_id: bookerId,
                                    quantity: netQty,
                                    return_quantity: returnQty,
                                };
                            })
                            .filter((item): item is NonNullable<typeof item> => item !== null),
                    };
                }).filter(item => item !== null) as SaleEntryPayload['sale_items'],
            total_taxes: {
                spot_sale_tax: parseFloat(spotSaleTaxAmount) || 0,
                booker_taxes: selectedOrderBookerIds.map(id => ({
                    order_booker_id: id,
                    tax_amount: parseFloat(bookerTaxes[id]) || 0,
                }))
            },
            empties_received: emptiesPayload,
        };

        try {
            if (isEditMode) {
                await updateBaseMarketSale(parseInt(saleId, 10), payload);
                setNotification({ message: 'Sale entry updated successfully!', type: 'success' });
                navigate('/sales/base-market');
            } else {
                await createBaseMarketSale(payload);
                setNotification({ message: 'Sale entry created successfully!', type: 'success' });
                // Reset form - refactor to a function
                setSelectedSalesmanId('');
                setSelectedVehicleId('');
                setSaleDate(new Date().toISOString().split('T')[0]);
                setSelectedOrderBookerIds([]);
                setBookerTaxes({});
                setEmptiesReceived({});
                setLoads([{ id: 1, name: 'Load 1', paperNumber: '' }]);
                setActiveLoadId(1);
            }
        } catch (err) {
            setNotification({ message: `Failed to ${isEditMode ? 'update' : 'create'} sale entry.`, type: 'error' });
            console.error(err);
        } finally {
            setIsSubmitting(false);
        }
    };


    if (loading) {
        return <div className="p-8 text-center text-gray-500 dark:text-gray-400">Loading sales entry module...</div>;
    }

    const activeLoad = loads.find(l => l.id === activeLoadId);

    return (
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-8">
            {notification && <Notification message={notification.message} type={notification.type} onClose={() => setNotification(null)} />}
            <div className="container mx-auto space-y-6">
                 <div className="flex justify-between items-center">
                    <h2 className="text-3xl font-semibold text-gray-800 dark:text-gray-200">
                        {isEditMode ? `Edit Base Market Sale #${saleId}` : 'New Base Market Sale'}
                    </h2>
                     <Link to="/sales/base-market" className="text-sm text-blue-600 hover:underline dark:text-blue-400">
                        &larr; Back to Sales List
                    </Link>
                </div>

                <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown}>
                    {/* Header */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            <div>
                                <label htmlFor="saleDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Date <span className="text-red-500">*</span></label>
                                <input type="date" id="saleDate" value={saleDate} onChange={e => setSaleDate(e.target.value)} required className="mt-1 block w-full form-input"/>
                            </div>
                             <div>
                                <label htmlFor="salesman" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Salesman <span className="text-red-500">*</span></label>
                                <select id="salesman" value={selectedSalesmanId} onChange={e => setSelectedSalesmanId(e.target.value)} required className="mt-1 block w-full form-select">
                                    <option value="" disabled>Select Salesman</option>
                                    {salesmen.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="vehicle" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Vehicle <span className="text-red-500">*</span></label>
                                <select id="vehicle" value={selectedVehicleId} onChange={e => setSelectedVehicleId(e.target.value)} required className="mt-1 block w-full form-select">
                                    <option value="" disabled>Select Vehicle</option>
                                    {vehicles.map(v => <option key={v.id} value={v.id}>{v.registration_number}</option>)}
                                </select>
                            </div>
                             <div>
                                <label htmlFor="account" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Base Market Account</label>
                                <select 
                                    id="account" 
                                    value={selectedAccountId} 
                                    disabled 
                                    className="mt-1 block w-full form-select disabled:bg-gray-200 dark:disabled:bg-gray-700/50 disabled:cursor-not-allowed"
                                >
                                    <option value="" disabled>-- Auto-selected --</option>
                                    {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                                </select>
                            </div>
                            {selectedAccount && (
                                <div className="md:col-span-2 lg:col-span-4">
                                     <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Account Address</label>
                                     <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 p-2 bg-gray-100 dark:bg-gray-700 rounded-md">{selectedAccount.address || 'No address provided'}</p>
                                </div>
                            )}
                        </div>
                    </div>
                    
                    {/* Order Bookers */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mt-6">
                        <label htmlFor="orderBookers" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Order Bookers (for sales allocation)</label>
                        <select id="orderBookers"
                            onChange={e => {
                                const id = parseInt(e.target.value);
                                if (!selectedOrderBookerIds.includes(id)) {
                                    setSelectedOrderBookerIds([...selectedOrderBookerIds, id]);
                                }
                                e.target.value = '';
                            }}
                            className="mt-1 block w-full md:w-1/2 form-select"
                        >
                            <option value="" >Add an order booker...</option>
                            {orderBookers.filter(ob => !selectedOrderBookerIds.includes(ob.id)).map(ob => <option key={ob.id} value={ob.id}>{ob.name}</option>)}
                        </select>
                        <div className="mt-3 flex flex-wrap gap-2">
                            {selectedOrderBookerIds.map(id => {
                                const booker = orderBookers.find(b => b.id === id);
                                return (
                                    <span key={id} className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full dark:bg-blue-900 dark:text-blue-300">
                                        {booker?.name}
                                        <button onClick={() => setSelectedOrderBookerIds(selectedOrderBookerIds.filter(obId => obId !== id))} className="ml-2 text-blue-500 hover:text-blue-700">&times;</button>
                                    </span>
                                );
                            })}
                        </div>
                    </div>

                    {/* Load Management */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mt-6">
                        <div className="flex justify-between items-center mb-3">
                            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Load Management</h3>
                            <button type="button" onClick={addLoad} className="px-3 py-1 bg-green-600 text-white text-sm font-semibold rounded-md shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:bg-gray-400 disabled:cursor-not-allowed">
                                Add New Load
                            </button>
                        </div>
                        <div className="flex border-b border-gray-200 dark:border-gray-600 -mx-6 px-4">
                            {loads.map(load => (
                                <button
                                    key={load.id}
                                    type="button"
                                    onClick={() => setActiveLoadId(load.id)}
                                    className={`flex items-center px-4 py-2 text-sm font-medium border-b-2 transition-colors duration-200 ${
                                        activeLoadId === load.id
                                            ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-200'
                                    }`}
                                >
                                    {load.name}
                                    {loads.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); removeLoad(load.id); }}
                                            className="ml-2 text-red-400 hover:text-red-600 dark:hover:text-red-300 text-xs"
                                            aria-label={`Remove ${load.name}`}
                                        >
                                            &#x2715;
                                        </button>
                                    )}
                                </button>
                            ))}
                        </div>
                        {activeLoad && (
                            <div className="mt-4">
                                <label htmlFor={`paperNumber-${activeLoadId}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                                    {isEditMode ? 'Paper Numbers' : `Paper Number for ${activeLoad.name}`}
                                </label>
                                <input
                                    type="text"
                                    id={`paperNumber-${activeLoadId}`}
                                    value={activeLoad.paperNumber}
                                    onChange={e => handlePaperNumberChange(activeLoadId, e.target.value)}
                                    className="mt-1 block w-full md:w-1/3 form-input"
                                    placeholder={isEditMode ? "Combined paper numbers" : "Enter load paper number"}
                                />
                            </div>
                        )}
                    </div>


                    {/* SKU Table */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md mt-6 overflow-hidden">
                        <div className="p-4">
                            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">SKU Details {isEditMode ? '(Aggregated)' : `for ${loads.find(l=>l.id===activeLoadId)?.name}`}</h3>
                            {!selectedAccount ? (
                                <p className="text-sm text-yellow-600 dark:text-yellow-400">Please select an account to see available SKUs and their rates.</p>
                            ) : (
                                <p className="text-sm text-gray-500 dark:text-gray-400">Enter Load Out, Load In, and Order Booker sales. Totals are aggregated across all loads.</p>
                            )}
                        </div>
                         <div className="overflow-auto max-h-[60vh]">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0 z-20">
                                    <tr>
                                        {renderSortableHeader('ID', 'id')}
                                        <th className="sticky left-0 bg-gray-50 dark:bg-gray-700 px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider z-10">{renderSortableHeader('SKU', 'name')}</th>
                                        {renderSortableHeader('Package', 'packages.name')}
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Rate</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Promo</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Discount</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Net Rate</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-blue-600 dark:text-blue-400 uppercase tracking-wider">Load Out</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-blue-600 dark:text-blue-400 uppercase tracking-wider">Load In</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Total Sale Qty</th>
                                        
                                        {selectedOrderBookerIds.map(id => (
                                            <React.Fragment key={id}>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{orderBookers.find(b => b.id === id)?.name} Dispatch</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{orderBookers.find(b => b.id === id)?.name} Return</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Net Sale</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Amount</th>
                                            </React.Fragment>
                                        ))}

                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Spot Sale Qty</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Spot Sale Amount</th>

                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Total Amount</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                    {skuTableData.length > 0 ? skuTableData.map((sku) => (
                                        <tr key={sku.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{sku.id}</td>
                                            <td className="sticky left-0 bg-white dark:bg-gray-800 px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white z-10">{sku.name}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{sku.packages?.name}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{sku.rate.toFixed(2)}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{sku.promo_rate > 0 ? sku.promo_rate.toFixed(2) : '-'}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{sku.discount.toFixed(2)}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-700 dark:text-gray-200">{sku.net_rate.toFixed(2)}</td>
                                            <td className="px-6 py-4"><input type="number" min="0" value={sku.active_load_out} onChange={e => handleSkuInputChange(sku.id, 'load_out', e.target.value)} className="w-24 form-input-sm"/></td>
                                            <td className="px-6 py-4"><input type="number" min="0" value={sku.active_load_in} onChange={e => handleSkuInputChange(sku.id, 'load_in', e.target.value)} className="w-24 form-input-sm"/></td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{sku.sale_qty}</td>
                                            
                                            {selectedOrderBookerIds.map(id => (
                                                <React.Fragment key={id}>
                                                    <td className="px-6 py-4"><input type="number" min="0" value={bookerSaleInputs[sku.id]?.[id] || ''} onChange={e => handleBookerSaleChange(sku.id, id, e.target.value)} className="w-24 form-input-sm"/></td>
                                                    <td className="px-6 py-4"><input type="number" min="0" value={bookerReturnInputs[sku.id]?.[id] || ''} onChange={e => handleBookerReturnChange(sku.id, id, e.target.value)} className="w-24 form-input-sm"/></td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{sku.booker_net_sale_qty[id]}</td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{sku.booker_sales_amount[id].toFixed(2)}</td>
                                                </React.Fragment>
                                            ))}
                                            
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{sku.spot_sale_qty}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{sku.spot_sale_amount.toFixed(2)}</td>

                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-800 dark:text-gray-100">{sku.total_amount.toFixed(2)}</td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan={15 + (selectedOrderBookerIds.length * 4)} className="text-center py-10 text-gray-500 dark:text-gray-400">
                                                {selectedAccount ? "No SKUs with rates found for this account." : "Select an account to begin."}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                                {skuTableData.length > 0 && (
                                    <tfoot className="bg-gray-100 dark:bg-gray-900">
                                        <tr className="border-t-2 border-gray-300 dark:border-gray-700">
                                            <th colSpan={7} className="px-6 py-3 text-right font-bold text-gray-700 dark:text-gray-200">Total (All Loads)</th>
                                            <td className="px-6 py-3 font-bold text-gray-700 dark:text-gray-200">{formTotals.totalLoadOut}</td>
                                            <td className="px-6 py-3 font-bold text-gray-700 dark:text-gray-200">{formTotals.totalLoadIn}</td>
                                            <td className="px-6 py-3 font-bold text-gray-700 dark:text-gray-200">{formTotals.totalSaleQty}</td>
                                            
                                            {selectedOrderBookerIds.map(id => (
                                                <React.Fragment key={`subtotal-booker-${id}`}>
                                                    <td className="px-6 py-3 font-bold text-gray-700 dark:text-gray-200">{formTotals.totalBookerDispatchQty[id]}</td>
                                                    <td className="px-6 py-3 font-bold text-gray-700 dark:text-gray-200">{formTotals.totalBookerReturnQty[id]}</td>
                                                    <td className="px-6 py-3 font-bold text-gray-700 dark:text-gray-200">{formTotals.totalBookerNetSaleQty[id]}</td>
                                                    <td className="px-6 py-3 font-bold text-gray-700 dark:text-gray-200">{formTotals.totalBookerSaleAmount[id].toFixed(2)}</td>
                                                </React.Fragment>
                                            ))}

                                            <td className="px-6 py-3 font-bold text-gray-700 dark:text-gray-200">{formTotals.totalSpotSaleQty}</td>
                                            <td className="px-6 py-3 font-bold text-gray-700 dark:text-gray-200">{formTotals.totalSpotSaleAmount.toFixed(2)}</td>
                                            
                                            <td className="px-6 py-3 font-bold text-gray-700 dark:text-gray-200">{formTotals.totalAmount.toFixed(2)}</td>
                                        </tr>
                                        <tr>
                                            <th colSpan={10} className="px-6 py-3 text-right font-medium text-gray-600 dark:text-gray-300">Tax Amount</th>
                                            
                                            {selectedOrderBookerIds.map(id => (
                                                <React.Fragment key={`tax-booker-${id}`}>
                                                    <td className="px-6 py-3"></td> {/* Spacer for Dispatch */}
                                                    <td className="px-6 py-3"></td> {/* Spacer for Return */}
                                                    <td className="px-6 py-3"></td> {/* Spacer for Net */}
                                                    <td className="px-6 py-3">
                                                        <input type="number" min="0" placeholder="Tax" value={bookerTaxes[id] || ''} onChange={(e) => handleBookerTaxChange(id, e.target.value)} className="w-24 form-input-sm"/>
                                                    </td>
                                                </React.Fragment>
                                            ))}

                                            <td className="px-6 py-3"></td> {/* Spacer for Spot Qty */}
                                            <td className="px-6 py-3">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    placeholder="Tax"
                                                    value={spotSaleTaxAmount}
                                                    onChange={(e) => setSpotSaleTaxAmount(e.target.value)}
                                                    className="w-24 form-input-sm"
                                                />
                                            </td>

                                            <td className="px-6 py-3"></td> {/* Spacer for Total Amount */}
                                        </tr>
                                        <tr className="bg-gray-200 dark:bg-gray-800">
                                            <th colSpan={10} className="px-6 py-3 text-right font-extrabold text-gray-800 dark:text-gray-100">Grand Total</th>
                                            
                                            {selectedOrderBookerIds.map(id => (
                                                <React.Fragment key={`grandtotal-booker-${id}`}>
                                                     <td className="px-6 py-3"></td>
                                                     <td className="px-6 py-3"></td>
                                                     <td className="px-6 py-3"></td>
                                                    <td className="px-6 py-3 font-extrabold text-gray-800 dark:text-gray-100">
                                                        {grandTotals.bookerSaleWithTax[id]?.toFixed(2) || '0.00'}
                                                    </td>
                                                </React.Fragment>
                                            ))}
                                            
                                            <td className="px-6 py-3"></td> {/* Spacer for Spot Qty */}
                                            <td className="px-6 py-3 font-extrabold text-gray-800 dark:text-gray-100">
                                                {grandTotals.spotSaleWithTax.toFixed(2)}
                                            </td>
                                            
                                            <td className="px-6 py-3 font-extrabold text-gray-800 dark:text-gray-100">
                                                {grandTotals.finalGrandTotal.toFixed(2)}
                                            </td>
                                        </tr>
                                    </tfoot>
                                )}
                            </table>
                        </div>
                    </div>
                    
                    {/* Package Summary Table */}
                    {packageSummaryData.length > 0 && (
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md mt-6 overflow-hidden">
                            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Package-wise Sale Summary (All Loads)</h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">Sales are grouped by package and identical pricing.</p>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                    <thead className="bg-gray-50 dark:bg-gray-700">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Package</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Net Rate</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Total Sale Qty</th>
                                             {selectedOrderBookerIds.map(id => (
                                                <React.Fragment key={`summary-header-${id}`}>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{orderBookers.find(b => b.id === id)?.name} Net Sale</th>
                                                </React.Fragment>
                                            ))}
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Spot Sale Qty</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Total Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                        {packageSummaryData.map(row => (
                                            <tr key={row.key}>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{row.packageName}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{row.net_rate.toFixed(2)}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-700 dark:text-gray-200">{row.sale_qty}</td>
                                                {selectedOrderBookerIds.map(id => (
                                                    <td key={`summary-cell-${id}`} className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                                                        {row.booker_net_sale_qty[id] || 0}
                                                    </td>
                                                ))}
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{row.spot_sale_qty}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-800 dark:text-gray-100">{row.total_amount.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot className="bg-gray-100 dark:bg-gray-900">
                                        <tr className="border-t-2 border-gray-300 dark:border-gray-700">
                                            <th colSpan={2} className="px-6 py-3 text-right font-bold text-gray-700 dark:text-gray-200">
                                                Total
                                            </th>
                                            <td className="px-6 py-3 font-bold text-gray-700 dark:text-gray-200">
                                                {packageSummaryTotals.totalSaleQty}
                                            </td>
                                            {selectedOrderBookerIds.map(id => (
                                                <td key={`summary-total-${id}`} className="px-6 py-3 font-bold text-gray-700 dark:text-gray-200">
                                                    {packageSummaryTotals.totalBookerNetSaleQty[id] || 0}
                                                </td>
                                            ))}
                                            <td className="px-6 py-3 font-bold text-gray-700 dark:text-gray-200">
                                                {packageSummaryTotals.totalSpotSaleQty}
                                            </td>
                                            <td className="px-6 py-3 font-bold text-gray-800 dark:text-gray-100">
                                                {packageSummaryTotals.totalAmount.toFixed(2)}
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        </div>
                    )}

                     {/* Empty Entry (SSRB) Table */}
                    {ssrbPackageSummary.length > 0 && (
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md mt-6 overflow-hidden">
                            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Empty Entry (SSRB Packages)</h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">Empties received should default to total sale qty. You can modify if needed.</p>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                    <thead className="bg-gray-50 dark:bg-gray-700">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Package</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Total Sale Qty</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Empties Received</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                        {ssrbPackageSummary.map(row => {
                                            const packageId = parseInt(row.key.split('_')[0], 10);
                                            return (
                                                <tr key={row.key}>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{row.packageName}</td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{row.sale_qty}</td>
                                                    <td className="px-6 py-4">
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={emptiesReceived[packageId] ?? row.sale_qty}
                                                            onChange={e => handleEmptyChange(packageId, e.target.value)}
                                                            className="w-32 form-input-sm"
                                                        />
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                    <tfoot className="bg-gray-100 dark:bg-gray-900">
                                        <tr className="border-t-2 border-gray-300 dark:border-gray-700">
                                            <th scope="row" className="px-6 py-3 text-right font-bold text-gray-700 dark:text-gray-200">
                                                Total
                                            </th>
                                            <td className="px-6 py-3 font-bold text-gray-700 dark:text-gray-200">
                                                {ssrbTotals.totalSaleQty}
                                            </td>
                                            <td className="px-6 py-3 font-bold text-gray-700 dark:text-gray-200">
                                                {ssrbTotals.totalEmptiesReceived}
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        </div>
                    )}


                    <div className="mt-6 flex justify-end">
                        <button type="submit" disabled={isSubmitting || skuTableData.length === 0} className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-blue-400 disabled:cursor-not-allowed">
                            {isSubmitting ? 'Submitting...' : (isEditMode ? 'Update Sale Entry' : 'Submit Sale Entry')}
                        </button>
                    </div>

                </form>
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
    .form-input-sm {
        @apply w-24 px-2 py-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md sm:text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500;
    }
`;
document.head.append(style);

export default BaseMarketSalePage;