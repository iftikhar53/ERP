
import React, { ReactNode } from 'react';
// FIX: Use Navigate from react-router-dom v6+ instead of Redirect from v5 to resolve module export error.
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const AdminGuard: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100 dark:bg-gray-900">
        <div className="w-16 h-16 border-4 border-blue-500 border-dashed rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAdmin) {
    // Redirect non-admin users to the main dashboard page.
    // FIX: Use Navigate component for v6+ compatibility.
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export default AdminGuard;
