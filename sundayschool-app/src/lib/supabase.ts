import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://srjszqavjkepbdhawsmk.supabase.co'

// Public publishable key. Row level security decides what a signed-in teacher can see.
// The legacy anon JWT is documented in the README if a tool rejects this key.
export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_-3J1Mm0FBT7pKNmiRcP3dg_LWYyqmsJ'

let client: SupabaseClient | null = null

/** Created on first use so a preview of the screens never touches Supabase. */
export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        flowType: 'implicit',
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  }
  return client
}
