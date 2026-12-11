import { createClient } from '@supabase/supabase-js';

import { supabaseConfig } from '../config/env';
import { authStorage } from './storage';

export const supabase = supabaseConfig && createClient(supabaseConfig.url, supabaseConfig.key, {
  auth: {
    flowType: 'pkce',
    detectSessionInUrl: false,
    persistSession: true,
    autoRefreshToken: true,
    storage: authStorage,
  },
});
