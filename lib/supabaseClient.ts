import { createClient, SupabaseClient } from "@supabase/supabase-js";

// This app is a portfolio demo: it must be able to `npm run build` / `npm run dev`
// without real Supabase credentials. When env vars are absent we still create a
// client pointed at a harmless placeholder URL so imports never throw at module
// load time — actual requests will simply fail at runtime with a clear error,
// which API routes catch and surface as a friendly "not configured" message.

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const isSupabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

/** Browser / client-side client (anon key). */
export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: false },
});

/**
 * Server-side client using the service role key when available, falling back
 * to the anon key so the app still boots in demo mode. Use this in API routes.
 */
export function getServiceClient(): SupabaseClient {
  const key = supabaseServiceRoleKey || supabaseAnonKey;
  return createClient(supabaseUrl, key, {
    auth: { persistSession: false },
  });
}
