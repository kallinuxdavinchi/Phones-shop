// Supabase > Project Settings > API. Use the PUBLISHABLE (or anon) key.
// NEVER paste the secret or service_role key here.
const SUPABASE_URL = "";
const SUPABASE_KEY = "";
const db = SUPABASE_URL && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
