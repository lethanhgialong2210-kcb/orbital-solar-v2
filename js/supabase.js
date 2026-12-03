// The ONLY place the Supabase client is created. Use the public anon/publishable key, never the service-role key.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.0/+esm';
export const SUPABASE_URL = 'https://mhfagxsfbutffwpolrun.supabase.co';
const SUPABASE_KEY = 'sb_publishable_r6i7LP5I2LS-xzgB_k3OAA_HpIca3pD';
export const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
