
import React, { ReactNode } from 'react';
// FIX: Use Navigate from react-router-dom v6+ instead of Redirect from v5 to resolve module export error.
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

interface PermissionGuardProps {
  children: ReactNode;
  permission: string;
}

const PermissionGuard: React.FC<PermissionGuardProps> = ({ children, permission }) => {
  const { hasPermission, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100 dark:bg-gray-900">
        <div className="w-16 h-16 border-4 border-blue-500 border-dashed rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!hasPermission(permission)) {
    // Redirect users without permission to the main dashboard page.
    // FIX: Use Navigate component for v6+ compatibility.
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export default PermissionGuard;
