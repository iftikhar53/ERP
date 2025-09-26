import React from 'react';

interface NotificationProps {
  message: string;
  type: 'success' | 'error' | 'info';
  onClose: () => void;
}

const Notification: React.FC<NotificationProps> = ({ message, type, onClose }) => {
  const baseClasses = 'fixed top-5 right-5 p-4 rounded-lg shadow-lg flex items-center z-50 border';
  const typeClasses = {
    success: 'bg-green-100 border-green-400 text-green-700 dark:bg-green-800/90 dark:text-green-200 dark:border-green-600',
    error: 'bg-red-100 border-red-400 text-red-700 dark:bg-red-800/90 dark:text-red-200 dark:border-red-600',
    info: 'bg-blue-100 border-blue-400 text-blue-700 dark:bg-blue-800/90 dark:text-blue-200 dark:border-blue-600',
  };

  if (!message) return null;

  return (
    <div className={`${baseClasses} ${typeClasses[type]}`}>
      <span className="flex-1 mr-4">{message}</span>
      <button onClick={onClose} className="text-xl font-semibold leading-none opacity-80 hover:opacity-100">&times;</button>
    </div>
  );
};

export default Notification;
