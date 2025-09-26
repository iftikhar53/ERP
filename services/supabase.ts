import { createClient } from '@supabase/supabase-js';

// Your Supabase project's URL and anon key.
const supabaseUrl = 'https://mgovzijdcjvoxmnllyax.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1nb3Z6aWpkY2p2b3htbmxseWF4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc5MzU5NDgsImV4cCI6MjA3MzUxMTk0OH0.HujCLqIYTZ-OKuOoiiry4aVQ8xaUC79v4gWwvcJxffY';

// This flag is used to determine if the credentials warning should be shown.
// Since the credentials are now set, this should be false.
export const credentialsAreMissing = !supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('YOUR_SUPABASE_URL');


export const supabase = createClient(supabaseUrl, supabaseAnonKey);
