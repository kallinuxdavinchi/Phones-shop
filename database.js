// Supabase > Project Settings > API. Use the PUBLISHABLE (or anon) key.
// NEVER paste the secret or service_role key here.
const SUPABASE_URL = "https://yjifvmjaeiimlynkobqc.supabase.co";
const SUPABASE_KEY = "sb_publishable_fqdUVcZk_7lndGS97V-mHw_7PskIM1H";
const db = SUPABASE_URL && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

// AUTO LOG-OUT after inactivity. The owner sets the minutes under Shop.
if(db){
  const KEY = "sb-"+new URL(SUPABASE_URL).hostname.split(".")[0]+"-auth-token";
  const limit = () => (Number(localStorage.getItem("timeout")) || 10) * 60000;
  const touch = () => localStorage.setItem("lastSeen", Date.now());
  const expired = () => !!localStorage.getItem(KEY) && Date.now() - Number(localStorage.getItem("lastSeen") || Date.now()) > limit();
  const forget = () => { [KEY,"chat","seen"].forEach(k=>localStorage.removeItem(k)); localStorage.setItem("expired","1"); touch(); };
  // checked before the page reads the log-in
  if(expired()) forget(); else touch();
  const check = () => { if(expired()){ forget(); location.reload(); return true; } return false; };
  ["pointerdown","keydown","input","scroll"].forEach(n=>addEventListener(n, ()=>{ if(!check()) touch(); }, {capture:true, passive:true}));
  document.addEventListener("visibilitychange", check);
  addEventListener("pageshow", check);
  setInterval(()=>{ // a playing video counts as activity
    if([...document.querySelectorAll("video")].some(v=>!v.paused)) touch(); else check();
  }, 15000);
  db.from("site_settings").select("data").eq("id",1).maybeSingle().then(({data})=>localStorage.setItem("timeout", data?.data?.shop?.timeout || 10));
}
