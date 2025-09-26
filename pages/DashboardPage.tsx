import React from 'react';

const DashboardPage: React.FC = () => {
    return (
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-8">
            <div className="container mx-auto">
                <h2 className="text-3xl font-semibold mb-6 text-gray-800 dark:text-gray-200">Dashboard</h2>
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <h3 className="text-xl font-medium text-gray-900 dark:text-white">Welcome to your ERP Dashboard</h3>
                    <p className="text-gray-600 dark:text-gray-400 mt-2">
                        This is the main dashboard area. More features and widgets will be added soon.
                    </p>
                </div>
            </div>
        </main>
    );
};

export default DashboardPage;
