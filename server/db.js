const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let configured = false;
if (supabaseUrl && supabaseServiceKey) {
    try {
        new URL(supabaseUrl);
        configured = true;
    } catch {
        configured = false;
    }
}

let supabase = null;

/**
 * Lazily create the Supabase service-role client on first use.
 * Returns null if SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not configured.
 */
function getSupabase() {
    if (!configured) {
        console.warn(
            "[supabase] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set. " +
            "Copy server/.env.example to server/.env and fill in your Supabase values."
        );
        return null;
    }
    if (!supabase) {
        supabase = createClient(supabaseUrl, supabaseServiceKey);
    }
    return supabase;
}

module.exports = { getSupabase, supabaseUrl, configured };
