import React, { ReactNode, useState } from 'react';
import { NavLink } from 'react-router-dom';
import Header from './Header';
import { useAuth } from '../hooks/useAuth';

interface SidebarProps {
    isSidebarOpen: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ isSidebarOpen }) => {
    const { hasPermission } = useAuth();

    const navLinkClasses = ({ isActive }: { isActive: boolean }) =>
        `flex items-center p-3 my-1 rounded-lg transition-colors duration-200 ${
            isActive
                ? 'bg-blue-600 text-white'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
        } ${!isSidebarOpen && 'justify-center'}`;
    
    const canViewAdminSection = hasPermission('read_users') || hasPermission('read_roles') || hasPermission('read_permissions');
    const canViewSalesSection = hasPermission('read_base_market_sales');
    const canViewReportsSection = hasPermission('view_sales_reports');

    const IconWrapper: React.FC<{ children: ReactNode }> = ({ children }) => <div className="w-6 h-6 flex-shrink-0">{children}</div>;
    const NavLabel: React.FC<{ children: ReactNode; isSidebarOpen: boolean }> = ({ children, isSidebarOpen }) => <span className={`ml-4 whitespace-nowrap transition-opacity duration-200 ${!isSidebarOpen ? 'opacity-0 hidden' : 'opacity-100'}`}>{children}</span>;
    const SectionLabel: React.FC<{ children: ReactNode; isSidebarOpen: boolean }> = ({ children, isSidebarOpen }) => {
        if (!isSidebarOpen) {
            return <hr className="my-3 border-t border-gray-200 dark:border-gray-600" />;
        }
        return <span className="px-3 mt-4 mb-1 text-xs font-semibold text-gray-500 uppercase block">{children}</span>;
    };

    return (
        <aside className={`flex-shrink-0 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col transition-all duration-300 ease-in-out ${isSidebarOpen ? 'w-64' : 'w-20'}`}>
            <div className="h-16 flex items-center justify-center text-2xl font-bold text-gray-800 dark:text-white border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                {isSidebarOpen ? 'ERP System' : 'ERP'}
            </div>
            <nav className="p-2.5 flex-1 overflow-y-auto">
                <NavLink to="/" end className={navLinkClasses} title="Dashboard">
                    <IconWrapper><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" /></svg></IconWrapper>
                    <NavLabel isSidebarOpen={isSidebarOpen}>Dashboard</NavLabel>
                </NavLink>

                {canViewSalesSection && (
                     <div>
                        <SectionLabel isSidebarOpen={isSidebarOpen}>Sales</SectionLabel>
                        {hasPermission('read_base_market_sales') && (
                            <NavLink to="/sales/base-market" className={navLinkClasses} title="Base Market Sales">
                                <IconWrapper><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c.51 0 .962-.343 1.087-.835l1.838-5.513a1.875 1.875 0 00-1.097-2.288l-6.554-2.458a1.875 1.875 0 00-2.288 1.097l-1.838 5.513z" /></svg></IconWrapper>
                                <NavLabel isSidebarOpen={isSidebarOpen}>Base Market Sales</NavLabel>
                            </NavLink>
                        )}
                    </div>
                )}

                {canViewReportsSection && (
                    <div>
                        <SectionLabel isSidebarOpen={isSidebarOpen}>Reports</SectionLabel>
                        {hasPermission('view_sales_reports') && (
                            <NavLink to="/reports/salesman-daily" className={navLinkClasses} title="Salesman Daily Report">
                                <IconWrapper>
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
                                    </svg>
                                </IconWrapper>
                                <NavLabel isSidebarOpen={isSidebarOpen}>Salesman Daily Report</NavLabel>
                            </NavLink>
                        )}
                    </div>
                )}

                <div>
                    <SectionLabel isSidebarOpen={isSidebarOpen}>Setup</SectionLabel>
                    {hasPermission('read_salesmen') && (
                        <NavLink to="/setup/salesman" className={navLinkClasses} title="Salesmen">
                            <IconWrapper><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-2.253 9.527 9.527 0 00-4.121-2.253M15 19.128v-3.376c0-.621-.503-1.125-1.125-1.125H12.375c-.621 0-1.125.503-1.125 1.125v3.376M15 19.128A2.25 2.25 0 0112.75 21h-1.5a2.25 2.25 0 01-2.25-2.25v-3.376c0-.621.503-1.125 1.125-1.125h1.5c.621 0 1.125.503 1.125 1.125v3.376M8.25 12.75a3 3 0 11-6 0 3 3 0 016 0zM15.75 12.75a3 3 0 11-6 0 3 3 0 016 0z" /></svg></IconWrapper>
                            <NavLabel isSidebarOpen={isSidebarOpen}>Salesmen</NavLabel>
                        </NavLink>
                    )}
                    {hasPermission('read_vehicles') && (
                        <NavLink to="/setup/vehicle" className={navLinkClasses} title="Vehicles">
                            <IconWrapper><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10l2 2h8a1 1 0 001-1z" /><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h2a1 1 0 001-1V7.545a1 1 0 00-.46-1.129l-3.214-2.222a1 1 0 00-1.079.034l-3.179 2.12a1 1 0 00-.46 1.13L6 11h7" /></svg></IconWrapper>
                            <NavLabel isSidebarOpen={isSidebarOpen}>Vehicles</NavLabel>
                        </NavLink>
                    )}
                    {hasPermission('read_order_bookers') && (
                        <NavLink to="/setup/order-booker" className={navLinkClasses} title="Order Bookers">
                            <IconWrapper><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h.01M15 12h.01M10.5 16.5h3m-3.75 0h7.5a2.25 2.25 0 002.25-2.25V6.75a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 6.75v7.5a2.25 2.25 0 002.25 2.25z" /></svg></IconWrapper>
                            <NavLabel isSidebarOpen={isSidebarOpen}>Order Bookers</NavLabel>
                        </NavLink>
                    )}
                     {hasPermission('read_brands') && (
                        <NavLink to="/setup/brand" className={navLinkClasses} title="Brands">
                            <IconWrapper><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z" /><path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6z" /></svg></IconWrapper>
                            <NavLabel isSidebarOpen={isSidebarOpen}>Brands</NavLabel>
                        </NavLink>
                    )}
                    {hasPermission('read_packages') && (
                        <NavLink to="/setup/package" className={navLinkClasses} title="Packages">
                            <IconWrapper><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" /></svg></IconWrapper>
                            <NavLabel isSidebarOpen={isSidebarOpen}>Packages</NavLabel>
                        </NavLink>
                    )}
                    {hasPermission('read_skus') && (
                        <NavLink to="/setup/sku" className={navLinkClasses} title="SKUs">
                            <IconWrapper><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.5A.75.75 0 014.5 3h15a.75.75 0 01.75.75v15a.75.75 0 01-.75.75h-15a.75.75 0 01-.75-.75v-15z" /><path d="M8.25 9v6m3-6v6m3-6v6m3-6v6" /></svg></IconWrapper>
                            <NavLabel isSidebarOpen={isSidebarOpen}>SKUs</NavLabel>
                        </NavLink>
                    )}
                    {hasPermission('read_account_categories') && (
                        <NavLink to="/setup/account-categories" className={navLinkClasses} title="Account Categories">
                            <IconWrapper><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z" /></svg></IconWrapper>
                            <NavLabel isSidebarOpen={isSidebarOpen}>Account Categories</NavLabel>
                        </NavLink>
                    )}
                    {hasPermission('read_accounts') && (
                        <NavLink to="/setup/accounts" className={navLinkClasses} title="Accounts">
                            <IconWrapper><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h6.375a.625.625 0 01.625.625v3.75a.625.625 0 01-.625.625H9v-5z" /><path strokeLinecap="round" strokeLinejoin="round" d="M9 15h6.375a.625.625 0 01.625.625v3.75a.625.625 0 01-.625.625H9v-5z" /></svg></IconWrapper>
                            <NavLabel isSidebarOpen={isSidebarOpen}>Accounts</NavLabel>
                        </NavLink>
                    )}
                    {hasPermission('read_sku_rates') && (
                        <NavLink to="/setup/sku-rates" className={navLinkClasses} title="SKU Rates">
                            <IconWrapper><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v17.25m0 0c-1.472 0-2.882.265-4.185.75M12 20.25c1.472 0 2.882.265 4.185.75M18.75 4.97A48.416 48.416 0 0012 4.5c-2.291 0-4.545.16-6.75.47m13.5 0c1.01.143 2.01.317 3 .52m-3-.52l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.988 5.988 0 01-2.153.24c-1.186 0-2.34-.312-3.37-1.125L12 15.45l-2.73 2.53c-1.03.813-2.184 1.125-3.37 1.125a5.988 5.988 0 01-2.153-.24c-.482-.174-.71-.703-.588-1.202L5.25 4.971m13.5 0A48.416 48.416 0 0112 4.5c2.291 0 4.545.16 6.75.47M5.25 4.971c-1.01.143-2.01.317-3 .52m3-.52l-2.62 10.726c-.122.499.106 1.028.589 1.202a5.988 5.988 0 002.153.24c1.186 0 2.34-.312 3.37-1.125L12 15.45l2.73 2.53c1.03.813 2.184 1.125 3.37 1.125a5.988 5.988 0 002.153-.24c.482-.174.71-.703.588-1.202L18.75 4.971" /></svg></IconWrapper>
                            <NavLabel isSidebarOpen={isSidebarOpen}>SKU Rates</NavLabel>
                        </NavLink>
                    )}
                </div>
                {canViewAdminSection && (
                    <div>
                        <SectionLabel isSidebarOpen={isSidebarOpen}>Admin</SectionLabel>
                        {hasPermission('read_users') && (
                             <NavLink to="/users" className={navLinkClasses} title="Users">
                                <IconWrapper><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0012 15.75a7.488 7.488 0 00-5.982 2.975m11.963 0a9 9 0 10-11.963 0m11.963 0A8.966 8.966 0 0112 21a8.966 8.966 0 01-5.982-2.275M15 9.75a3 3 0 11-6 0 3 3 0 016 0z" /></svg></IconWrapper>
                                <NavLabel isSidebarOpen={isSidebarOpen}>Users</NavLabel>
                            </NavLink>
                        )}
                        {hasPermission('read_roles') && (
                            <NavLink to="/users/roles" className={navLinkClasses} title="Roles & Permissions">
                                <IconWrapper><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.967-.64 1.563-.732a6 6 0 015.864-5.86c.426-.048.851-.048 1.275 0l.217.021m-2.138 6.921c.044.822.002 1.646-.124 2.452M15.75 5.25a3 3 0 00-3-3M15.75 5.25v3.75m-3.75 0h-3.75m3.75 0v-3.75" /></svg></IconWrapper>
                                <NavLabel isSidebarOpen={isSidebarOpen}>Roles & Permissions</NavLabel>
                            </NavLink>
                        )}
                        {hasPermission('read_permissions') && (
                            <NavLink to="/users/permissions" className={navLinkClasses} title="Permissions">
                                <IconWrapper><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751A11.959 11.959 0 0112 2.75c-2.176 0-4.205.6-5.902 1.636z" /></svg></IconWrapper>
                                <NavLabel isSidebarOpen={isSidebarOpen}>Permissions</NavLabel>
                            </NavLink>
                        )}
                    </div>
                )}
            </nav>
        </aside>
    );
};


const DashboardLayout: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { user, signOut } = useAuth();
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);

    const toggleSidebar = () => {
        setIsSidebarOpen(prev => !prev);
    };

    return (
        <div className="flex h-screen bg-gray-100 dark:bg-gray-900 font-sans">
            <Sidebar isSidebarOpen={isSidebarOpen} />
            <div className="flex-1 flex flex-col overflow-hidden">
                <Header user={user} onLogout={signOut} onToggleSidebar={toggleSidebar} />
                {children}
            </div>
        </div>
    );
};

export default DashboardLayout;