import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { createMockClient, type MockSupabaseClient } from "./mockDb";

// This app is a portfolio demo: it must be able to `npm run build` / `npm run dev`
// — and actually work end-to-end, including the simulator — without real
// Supabase credentials. When env vars are absent, API routes are served by an
// in-memory mock database (lib/mockDb.ts) instead of hitting a placeholder
// Supabase URL that would otherwise fail every request. Real credentials, when
// present, always take priority and nothing below changes how the real
// Supabase path behaves.

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const isSupabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

// Lazily-created singleton so every caller in mock mode shares the same
// in-memory tables (a simulated order created via one API route must be
// visible to the dashboard's next fetch).
let mockClientSingleton: MockSupabaseClient | null = null;
function getMockClient(): MockSupabaseClient {
  if (!mockClientSingleton) mockClientSingleton = createMockClient();
  return mockClientSingleton;
}

/** Browser / client-side client (anon key). Currently unused by this app —
 * all data access goes through API routes — but kept for parity/future use. */
export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: false },
});

/**
 * Server-side client used by every API route. Returns a real Supabase client
 * when `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` are set;
 * otherwise returns the in-memory mock client so the app is fully functional
 * with zero configuration. Do not "fix" this to always require real
 * credentials — the mock path is intentional and is what makes the demo work
 * out of the box.
 */
// Returns `any` on purpose: real and mock clients share only the small
// `.from(table).select/eq/insert/update/...` surface this app actually
// calls, and unioning their real types collapses TS's inference of `.data`
// at every call site. API routes already narrow query results with local
// interfaces/casts where it matters.
export function getServiceClient(): any {
  if (!isSupabaseConfigured) return getMockClient();

  const key = supabaseServiceRoleKey || supabaseAnonKey;
  return createClient(supabaseUrl, key, {
    auth: { persistSession: false },
  });
}
