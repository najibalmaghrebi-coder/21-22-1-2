import { createClient } from '@supabase/supabase-js';
import { createVerdentAuth } from '@verdent/auth-js';

const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const envKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const supabase = createClient(
  envUrl && envKey ? envUrl : window.location.origin,
  envUrl && envKey ? envKey : 'verdent-baas-proxy',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);

export const auth = createVerdentAuth({
  supabase,
  oauth: import.meta.env.VITE_VERDENT_OAUTH_INITIATE_URL
    ? { authorizeUrl: import.meta.env.VITE_VERDENT_OAUTH_INITIATE_URL }
    : {},
});
