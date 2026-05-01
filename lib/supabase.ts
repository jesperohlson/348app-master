import { createClient } from '@supabase/supabase-js';

// SQL Injection protection: the Supabase JS SDK never interpolates user values
// into raw SQL strings.  Every filter (.eq, .insert, .update, .rpc) is sent as
// a parameterized PostgREST request over HTTPS, so values are always bound
// separately from the query structure — equivalent to prepared statements.
const SUPABASE_URL = 'https://epikawggcupiycbpbqhz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVwaWthd2dnY3VwaXljYnBicWh6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ5MDcxMjUsImV4cCI6MjA5MDQ4MzEyNX0.A3BFdwrX6n3W78ebHUi_eRSHUNi6d6m0BKUMzeht-Oo';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
