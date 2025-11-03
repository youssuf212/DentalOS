import { createClient } from '@supabase/supabase-js';

// IMPORTANT: Replace with your actual Supabase Project URL and Anon Key
// FIX: Explicitly typing as string to avoid type overlap error with placeholder check.
const supabaseUrl: string = 'https://tnwubnjycalergbxljub.supabase.co'; // e.g., 'https://your-project-id.supabase.co'
// FIX: Explicitly typing as string to avoid type overlap error with placeholder check.
const supabaseAnonKey: string = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRud3Vibmp5Y2FsZXJnYnhsanViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwOTYxNjIsImV4cCI6MjA3NzY3MjE2Mn0.VRa5hfFjIulyQTf5mNhd2uWwkq4WJ0TX9YYf_7t-p5s'; // e.g., 'ey...'

if (!supabaseUrl || supabaseUrl === 'YOUR_SUPABASE_URL') {
    console.error("Supabase URL is not configured. Please add it to services/supabaseClient.ts");
}
if (!supabaseAnonKey || supabaseAnonKey === 'YOUR_SUPABASE_ANON_KEY') {
    console.error("Supabase Anon Key is not configured. Please add it to services/supabaseClient.ts");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
