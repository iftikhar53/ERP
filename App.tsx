import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import SalesmanPage from './pages/SalesmanPage';
import VehiclePage from './pages/VehiclePage';
import OrderBookerPage from './pages/OrderBookerPage';
import BrandPage from './pages/BrandPage';
import PackagePage from './pages/PackagePage';
import SkuPage from './pages/SkuPage';
import AccountCategoriesPage from './pages/AccountCategoriesPage';
import AccountsPage from './pages/AccountsPage';
import SkuRatesPage from './pages/SkuRatesPage';
import UsersPage from './pages/UsersPage';
import RolesPage from './pages/RolesPage';
import PermissionsPage from './pages/PermissionsPage';
import AuthGuard from './components/AuthGuard';
import PermissionGuard from './components/PermissionGuard';
import CredentialsWarning from './components/CredentialsWarning';
import { useAuth } from './hooks/useAuth';
import { credentialsAreMissing } from './services/supabase';
import DashboardLayout from './components/DashboardLayout';
import BaseMarketSalePage from './pages/BaseMarketSalePage';
import BaseMarketSalesListPage from './pages/BaseMarketSalesListPage';
import SalesmanDailyReportPage from './pages/SalesmanDailyReportPage';


const AppRoutes: React.FC = () => {
    const { session, loading } = useAuth();

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen bg-gray-100 dark:bg-gray-900">
                <div className="w-16 h-16 border-4 border-blue-500 border-dashed rounded-full animate-spin"></div>
            </div>
        );
    }
    
    return (
        <Routes>
            <Route path="/login" element={!session ? <LoginPage /> : <Navigate to="/" replace />} />
            <Route
                path="/"
                element={
                    <AuthGuard>
                        <DashboardLayout>
                            <DashboardPage />
                        </DashboardLayout>
                    </AuthGuard>
                }
            />
            <Route
                path="/sales/base-market"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="read_base_market_sales">
                            <DashboardLayout>
                                <BaseMarketSalesListPage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
            <Route
                path="/sales/base-market/new"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="create_base_market_sales">
                            <DashboardLayout>
                                <BaseMarketSalePage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
            <Route
                path="/sales/base-market/edit/:saleId"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="update_base_market_sales">
                            <DashboardLayout>
                                <BaseMarketSalePage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
            <Route
                path="/reports/salesman-daily"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="view_sales_reports">
                            <DashboardLayout>
                                <SalesmanDailyReportPage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
            <Route
                path="/setup/salesman"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="read_salesmen">
                            <DashboardLayout>
                                <SalesmanPage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
            <Route
                path="/setup/vehicle"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="read_vehicles">
                            <DashboardLayout>
                                <VehiclePage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
             <Route
                path="/setup/order-booker"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="read_order_bookers">
                            <DashboardLayout>
                                <OrderBookerPage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
            <Route
                path="/setup/brand"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="read_brands">
                            <DashboardLayout>
                                <BrandPage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
            <Route
                path="/setup/package"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="read_packages">
                            <DashboardLayout>
                                <PackagePage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
            <Route
                path="/setup/sku"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="read_skus">
                            <DashboardLayout>
                                <SkuPage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
            <Route
                path="/setup/account-categories"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="read_account_categories">
                            <DashboardLayout>
                                <AccountCategoriesPage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
            <Route
                path="/setup/accounts"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="read_accounts">
                            <DashboardLayout>
                                <AccountsPage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
            <Route
                path="/setup/sku-rates"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="read_sku_rates">
                            <DashboardLayout>
                                <SkuRatesPage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
            <Route
                path="/users"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="read_users">
                            <DashboardLayout>
                                <UsersPage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
            <Route
                path="/users/roles"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="read_roles">
                            <DashboardLayout>
                                <RolesPage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
            <Route
                path="/users/permissions"
                element={
                    <AuthGuard>
                        <PermissionGuard permission="read_permissions">
                            <DashboardLayout>
                                <PermissionsPage />
                            </DashboardLayout>
                        </PermissionGuard>
                    </AuthGuard>
                }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
};

const App: React.FC = () => {
  if (credentialsAreMissing) {
    return <CredentialsWarning />;
  }

  return (
    <HashRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </HashRouter>
  );
};

export default App;