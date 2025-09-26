
import React from 'react';

const codeSnippet = `
// services/supabase.ts

// IMPORTANT: Replace with your Supabase project's URL and anon key.
const supabaseUrl = process.env.SUPABASE_URL || 'https://your-project-ref.supabase.co';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'your-public-anon-key';
`;

const CredentialsWarning: React.FC = () => {
  return (
    <div className="flex items-center justify-center h-screen bg-gray-100 dark:bg-gray-900 p-4 font-sans">
      <div className="max-w-2xl w-full bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8 border border-red-500/50">
        <div className="flex items-center mb-6">
          <svg className="h-10 w-10 text-red-500 mr-4 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Configuration Required</h1>
        </div>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          Welcome to your ERP application! To get started, you need to connect it to your Supabase project.
        </p>
        <p className="text-gray-600 dark:text-gray-300 mb-6">
          Please update the following file with your Supabase URL and Anon Key.
        </p>
        <div className="mb-6">
          <label htmlFor="filepath" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">File to edit:</label>
          <code id="filepath" className="w-full block bg-gray-100 dark:bg-gray-700 p-3 rounded-md text-gray-800 dark:text-gray-100 font-mono text-sm">
            services/supabase.ts
          </code>
        </div>
        <div className="mb-4">
          <label htmlFor="codesnippet" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">Update these lines:</label>
          <pre id="codesnippet" className="bg-gray-900 text-white p-4 rounded-md overflow-x-auto text-sm">
            <code>
              {codeSnippet.trim()}
            </code>
          </pre>
        </div>
         <p className="text-sm text-gray-500 dark:text-gray-400 mt-6">
            You can find these credentials in your Supabase project settings under the "API" section. The application should automatically update once you save the file.
        </p>
      </div>
    </div>
  );
};

export default CredentialsWarning;
