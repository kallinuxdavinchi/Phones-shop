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

// Adds the unit when only a number is typed: 64 becomes 64GB
function tidy(field, value){
  const v = String(value ?? "").trim();
  if(!/^\d+(\.\d+)?$/.test(v)) return v;
  if(field === "storage") return v + (Number(v) <= 2 ? "TB" : "GB");
  return v + ({ram:"GB", battery:"mAh", camera:"MP", front_camera:"MP", screen:" inch"}[field] || "");
}

// Our own choice lists, in the site's style, instead of the phone's pop-up
(() => {
  const style = document.createElement("style");
  style.textContent = `button.pick.pick{display:block;width:100%;margin:6px 0 14px;padding:14px;text-align:left;text-transform:none;letter-spacing:0;font:inherit;color:var(--ink,#000);background:var(--field,#f1f1f1);border:2px solid var(--line,#000);border-radius:14px;cursor:pointer}
  #pickList{width:min(360px,calc(100% - 32px));max-height:70vh;padding:10px;color:var(--ink,#000);background:var(--card,#fff);border:2px solid var(--orange,#000);border-radius:24px;box-shadow:0 0 40px #0009}
  #pickList::backdrop{background:#000b}
  #pickList#pickList button{display:block;width:100%;margin:5px 0;padding:14px;text-align:left;text-transform:none;letter-spacing:0;font:600 1rem Outfit,sans-serif;color:var(--ink,#000);background:var(--field,#f1f1f1);border:1px solid var(--line,#000);border-radius:14px;cursor:pointer}
  #pickList#pickList button[aria-pressed="true"]{color:var(--on,#fff);background:var(--orange,#000)}
  #pickList button::after{display:none}`;
  const list = document.createElement("dialog");
  list.id = "pickList";
  list.onclick = e => { if(e.target === list) list.close(); };
  document.head.append(style); document.body.append(list);
  const pairs = [...document.querySelectorAll("select:not([hidden])")].map(select => {
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "pick";
    btn.onclick = e => {
      e.preventDefault();
      list.replaceChildren(...[...select.options].map(o => {
        const b = document.createElement("button");
        b.type = "button"; b.textContent = o.text;
        b.setAttribute("aria-pressed", o.selected);
        b.onclick = () => {
          select.value = o.value; list.close(); sync();
          ["input","change"].forEach(n => select.dispatchEvent(new Event(n, {bubbles:true})));
        };
        return b;
      }));
      list.showModal();
    };
    select.after(btn); select.style.display = "none";
    return [select, btn];
  });
  // keeps each button showing the current choice
  function sync(){ pairs.forEach(([s,b]) => {
    const text = (s.selectedOptions[0]?.text || "Choose") + " ▾";
    if(b.textContent !== text) b.textContent = text;
    b.disabled = s.disabled;
  }); }
  sync(); setInterval(sync, 300);
})();
