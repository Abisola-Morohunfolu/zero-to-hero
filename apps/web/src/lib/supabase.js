import { createClient } from "@supabase/supabase-js";
let supabaseClient = null;
export function getSupabaseClient() {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!supabaseUrl || !supabasePublishableKey) {
        throw new Error("Supabase frontend environment variables are missing.");
    }
    supabaseClient ??= createClient(supabaseUrl, supabasePublishableKey);
    return supabaseClient;
}
