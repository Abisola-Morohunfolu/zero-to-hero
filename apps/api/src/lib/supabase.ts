import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { env } from "../config/env";

let authClient: SupabaseClient | null = null;
let adminClient: SupabaseClient | null = null;

export function isSupabaseConfigured() {
  return Boolean(env.supabaseUrl && env.supabasePublicKey);
}

export function hasSupabaseAdminCredentials() {
  return Boolean(env.supabaseUrl && env.supabaseSecretKey);
}

function createServerClient(apiKey: string) {
  if (!env.supabaseUrl) {
    throw new Error("SUPABASE_URL is not configured.");
  }

  return createClient(env.supabaseUrl, apiKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

export function getSupabaseAuthClient() {
  if (!env.supabasePublicKey) {
    throw new Error("Supabase auth is not configured. Set SUPABASE_PUBLISHABLE_KEY or SUPABASE_ANON_KEY.");
  }

  authClient ??= createServerClient(env.supabasePublicKey);
  return authClient;
}

export function getSupabaseAdminClient() {
  if (!env.supabaseSecretKey) {
    throw new Error("Supabase admin access is not configured. Set SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY.");
  }

  adminClient ??= createServerClient(env.supabaseSecretKey);
  return adminClient;
}
