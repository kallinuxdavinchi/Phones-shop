// Supabase > Project Settings > API. Use the PUBLISHABLE (or anon) key.
// NEVER paste the secret or service_role key here.
const SUPABASE_URL = "https://yjifvmjaeiimlynkobqc.supabase.co";
const SUPABASE_KEY = "sb_publishable_fqdUVcZk_7lndGS97V-mHw_7PskIM1H";
const db = SUPABASE_URL && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
