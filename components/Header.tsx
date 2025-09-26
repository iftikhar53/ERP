import React, { useState, useRef, useEffect } from 'react';
// FIX: For Supabase JS v2, the User type is exported from the main package.
import type { User } from '@supabase/supabase-js';

interface HeaderProps {
    user: User | null;
    onLogout: () => void;
    onToggleSidebar: () => void;
}

const Header: React.FC<HeaderProps> = ({ user, onLogout, onToggleSidebar }) => {
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const getInitials = (email: string | undefined) => {
        if (!email) return '..';
        const parts = email.split('@')[0].split(/[._-]/);
        return parts.map(p => p.charAt(0)).join('').toUpperCase().substring(0, 2);
    };

    return (
        <header className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 shadow-md">
            <div>
                 <button 
                    onClick={onToggleSidebar} 
                    className="p-2 rounded-md text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
                    aria-label="Toggle sidebar"
                >
                    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                </button>
            </div>
            <div className="relative" ref={dropdownRef}>
                <button
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="flex items-center space-x-3 focus:outline-none"
                >
                    <div className="w-10 h-10 flex items-center justify-center bg-blue-500 text-white rounded-full font-bold">
                        {getInitials(user?.email)}
                    </div>
                    <div className="hidden md:block text-left">
                        <div className="font-semibold text-gray-800 dark:text-white text-sm">{user?.email}</div>
                        {/* <div className="text-xs text-gray-500 dark:text-gray-400">Admin</div> */}
                    </div>
                    <svg className={`w-5 h-5 text-gray-500 dark:text-gray-400 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </button>
                {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-700 rounded-md shadow-lg py-1 z-50">
                        <button
                            onClick={() => {
                                onLogout();
                                setDropdownOpen(false);
                            }}
                            className="w-full text-left flex items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600"
                        >
                            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
                            Logout
                        </button>
                    </div>
                )}
            </div>
        </header>
    );
};

export default Header;