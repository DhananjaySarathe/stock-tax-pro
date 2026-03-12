import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'http://127.0.0.1:54321';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN0b2NrLXRheC1wcm8iLCJyb2xlIjoiYW5vbiIsImlhdCI6MTYxNjQ4NDQwMCwiZXhwIjoxOTEyMTE2MjgxfQ.u27C7R40k1r2o1V0wVbN'; // Mock anon key for local dev

export const supabase = createClient(supabaseUrl, supabaseKey);
