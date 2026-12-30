// Connects the shop to Supabase
if(db){
  const clean = t => String(t||"").replace(/[<>"]/g,"");
  db.from("phones").select("*").order("id").then(({data})=>{
    if(!data || !data.length) return;
    PHONES.splice(0, PHONES.length, ...data.map(r=>[clean(r.name),clean(r.brand),clean(tidy("storage",r.storage)),clean(r.version),r.price,r.swap_value,r.stock,r.photos.map(clean),clean(r.video),clean(r.description),["screen","camera","battery","front_camera","ram","processor"].map(k=>clean(tidy(k,r[k])))]));
    $("have").length = 1; $("want").length = 0;
    PHONES.forEach((p,i)=>{ $("have").add(new Option(p[0]+" "+p[2],i)); if(p[6]) $("want").add(new Option(full(p),i)); });
    applyShop(); showPage();
  });
  const prepare = $("form").onsubmit;
  $("form").onsubmit = async e => {
    prepare(e);
    const link = $("done").querySelector("a");
    if(!link) return;
    const message = new URL(link.href).searchParams.get("text");
    const {error} = await db.from("requests").insert({message, chat: chatId()});
    if(!error) $("done").replaceChildren("Your request reached the shop. You can also ", link);
  };
}

// The owner who is already logged in goes straight into the shop
if(db){
  db.auth.getSession().then(({data}) => { if(data.session) enter(true); });
  const leave = $("logout").onclick;
  $("logout").onclick = async () => { await db.auth.signOut(); leave(); };
}

// "Owner login" opens a floating glass pop-up
const ownerLink = document.querySelector('a[href="owner.html"]');
if(db && ownerLink){
  const style = document.createElement("style");
  style.textContent = `
  #ownerPop{width:min(360px,calc(100% - 36px));padding:0;color:#fff;border:1px solid #fff7;border-radius:28px;background:linear-gradient(145deg,#ffffff38,#0b1b36b8 40%,#0b1b36d0);backdrop-filter:blur(18px) saturate(180%);-webkit-backdrop-filter:blur(18px) saturate(180%);box-shadow:inset 0 1px 2px #fffc,0 26px 60px #000a}
  #ownerPop[open]{animation:popIn .3s ease-out, hover 4s ease-in-out .3s infinite}
  #ownerPop::backdrop{background:#0006}
  #ownerPop form{margin:0;padding:22px}
  #ownerPop h2{margin:14px 0 4px;text-align:center}
  #ownerPop label{color:#fff}
  #ownerPop input{background:#fff;color:#000;border:0;border-radius:14px}
  #ownerPop button{width:100%;margin-top:18px;padding:14px;border:0;border-radius:99px;background:#fff;color:#000;font:600 1rem Outfit,sans-serif;cursor:pointer}
  #ownerPop #ownerBack{width:auto;margin:0;padding:8px 18px;color:#fff;background:#ffffff26;border:1px solid #fff6}
  #ownerNote{min-height:1.5em;margin:12px 0 0;text-align:center}
  @keyframes popIn{from{opacity:0;transform:scale(.8) translateY(30px)}}
  @keyframes hover{50%{transform:translateY(-6px)}}
  @media(prefers-reduced-motion:reduce){#ownerPop[open]{animation:none}}`;
  const pop = document.createElement("dialog");
  pop.id = "ownerPop";
  pop.innerHTML = `<form>
    <button type="button" id="ownerBack">‹ Back</button>
    <h2>Owner login</h2>
    <label for="ownerEmail">Email</label><input id="ownerEmail" type="email" required autocomplete="email">
    <label for="ownerPass">Password</label><input id="ownerPass" type="password" required autocomplete="current-password">
    <button id="ownerGo">Log in</button>
    <p id="ownerNote" role="status"></p>
  </form>`;
  document.head.append(style);
  document.body.append(pop);
  ownerLink.onclick = e => { e.preventDefault(); pop.showModal(); };
  $("ownerBack").onclick = () => pop.close();
  // a tap outside the box closes it
  pop.onclick = e => { if(e.target === pop) pop.close(); };
  pop.onclose = () => { pop.querySelector("form").reset(); $("ownerNote").textContent = ""; };
  pop.querySelector("form").onsubmit = async e => {
    e.preventDefault();
    $("ownerGo").disabled = true; $("ownerNote").textContent = "Checking…";
    const {data, error} = await db.auth.signInWithPassword({email:$("ownerEmail").value, password:$("ownerPass").value});
    if(error){ $("ownerNote").textContent = "Wrong email or password, or no connection."; }
    else {
      const check = await db.from("admins").select("user_id").eq("user_id", data.user.id);
      if(check.data?.length){ location.href = "owner.html"; return; }
      await db.auth.signOut();
      $("ownerNote").textContent = "This account is not the owner.";
    }
    $("ownerGo").disabled = false;
  };
}

// A tap outside an open box closes it (the tap does nothing else)
document.addEventListener("click", e => {
  const inside = sel => e.target.closest(sel);
  if(!$("panel").hidden){
    if(inside("#panel,#gear,dialog")) return;
    $("closePanel").click();
  } else if(current === "detail" && !inside("#detail,#back,#gear,nav,#logout,#chatBtn,dialog")){
    location.hash = "home";
  } else return;
  e.preventDefault(); e.stopPropagation();
}, true);

// LOOK: only the owner changes it, and everyone sees the same
let isOwner = false;
const DEFAULTS = {...DEFAULT_LOOK};
let shopCfg = {};
function applyShop(){
  const d = Number(shopCfg.discount)||0;
  PHONES.forEach(p=>{ p[11] = p[11] ?? p[4]; p[4] = Math.round(p[11]*(1-d/100)); });
  Object.assign(document.documentElement.dataset, {layout:shopCfg.layout||"two", enter:shopCfg.enter||"none"});
  document.documentElement.style.setProperty("--size", (shopCfg.scale||100)/100);
  let banner = $("banner");
  if(!banner){ banner = document.createElement("p"); banner.id = "banner"; $("home").after(banner); }
  banner.textContent = [shopCfg.note, d ? d+"% off all phones" : "", shopCfg.tax ? shopCfg.tax+"% tax added at purchase"+(shopCfg.code ? " (tax code "+shopCfg.code+")" : "") : ""].filter(Boolean).join(" · ");
  banner.classList.toggle("empty", !banner.textContent);
  shop(); calc();
}
async function loadLook(){
  const {data} = await db.from("site_settings").select("data").eq("id",1).maybeSingle();
  if(!data) return;
  Object.assign(look, DEFAULTS, data.data.look);
  // a visitor who picked a colour keeps it
  if(!localStorage.getItem("mine")){ theme = data.data.theme || 0; custom = data.data.custom || null; }
  paint(); applyTheme();
  shopCfg = data.data.shop || {}; applyShop();
}
let saveTimer;
function publishLook(){
  if(!isOwner) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const {error} = await db.from("site_settings").upsert({id:1, data:{look, theme, custom, shop:shopCfg}});
    if(error) alert("Could not save the look: "+error.message);
  }, 600);
}
async function checkOwner(){
  const {data:{session}} = await db.auth.getSession();
  if(!session) return;
  const {data} = await db.from("admins").select("user_id").eq("user_id", session.user.id);
  isOwner = !!data?.length;
  document.documentElement.toggleAttribute("data-owner", isOwner);
}

// CHAT between the buyer and the owner
function chatId(){
  let id = localStorage.getItem("chat");
  if(!id){ id = crypto.randomUUID(); localStorage.setItem("chat", id); }
  return id;
}
if(db){
  checkOwner(); loadLook();
  $("panel").addEventListener("input", publishLook);
  ["mode","useOwn","backThemes"].forEach(i=>$(i).addEventListener("click", publishLook));
  $("gear").addEventListener("click", () => { $("tools").hidden = false; $("pinBox").hidden = true; });
  $("reset").onclick = () => { Object.assign(look, DEFAULTS); theme = 0; custom = null; paint(); applyTheme(); publishLook(); };
  $("logout").addEventListener("click", () => { isOwner = false; document.documentElement.removeAttribute("data-owner"); });

  const btn = document.createElement("button");
  btn.type = "button"; btn.id = "chatBtn"; btn.setAttribute("aria-label","Messages");
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4H6a3 3 0 0 0-3 3v13l4-3h9a3 3 0 0 0 3-3v-2"/><path d="M14 11l1-3 5-5 2 2-5 5z"/></svg>';
  const box = document.createElement("dialog");
  box.id = "chat";
  box.innerHTML = '<button type="button" id="chatClose">‹ Back</button><h2>Chat with the shop</h2><div id="chatLog" aria-live="polite"></div><form id="chatForm"><input id="chatText" required maxlength="500" placeholder="Type a message" aria-label="Message"><button>Send</button></form>';
  $("site").append(btn); document.body.append(box);
  let replies = 0;
  async function refresh(){
    const id = localStorage.getItem("chat");
    if(!id){ $("chatLog").textContent = "Book a phone first, then you can chat here."; return; }
    const {data, error} = await db.rpc("chat_read", {c:id});
    if(error) return;
    replies = data.filter(m=>m.from_owner).length;
    $("chatLog").replaceChildren(...data.map(m=>{
      const p = document.createElement("p");
      p.className = m.from_owner ? "them" : "me"; p.textContent = m.body; return p;
    }));
    if(!data.length) $("chatLog").textContent = "No messages yet. Say hello.";
    if(box.open){ localStorage.setItem("seen", replies); $("chatLog").scrollTop = 1e6; }
    btn.classList.toggle("new", replies > Number(localStorage.getItem("seen")||0));
  }
  btn.onclick = () => { if(isOwner){ location.href = "owner.html#messages"; return; } box.showModal(); refresh(); };
  $("chatClose").onclick = () => box.close();
  box.onclick = e => { if(e.target === box) box.close(); };
  $("chatForm").onsubmit = async e => {
    e.preventDefault();
    const id = localStorage.getItem("chat");
    if(!id) return;
    const {error} = await db.rpc("chat_send", {c:id, t:$("chatText").value});
    if(error) alert("Message not sent. Try again."); else { $("chatText").value = ""; refresh(); }
  };
  refresh(); setInterval(refresh, 10000);
}

["mode","useOwn","backThemes"].forEach(i=>$(i).addEventListener("click", ()=>localStorage.setItem("mine","1")));

// REAL CUSTOMER ACCOUNTS: Supabase saves them and scrambles the passwords
if(db){
  const show = authView;
  authView = () => { show(); $("authMsg").textContent = ""; };
  authView();
  submitAccount = async a => {
    $("authGo").disabled = true; $("authMsg").textContent = "Please wait…";
    const {data, error} = creating
      ? await db.auth.signUp({email:a.email, password:a.password, options:{data:{name:a.name, phone:a.phone}}})
      : await db.auth.signInWithPassword({email:a.email, password:a.password});
    $("authGo").disabled = false;
    if(error){ $("authMsg").textContent = error.message; return false; }
    if(!data.session){ $("authMsg").textContent = "Check your email to confirm your account, then log in."; return false; }
    await keepChat(data.user);
    return true;
  };
  // the chat follows the account to any phone or browser
  async function keepChat(user){
    if(user.user_metadata.chat) localStorage.setItem("chat", user.user_metadata.chat);
    else await db.auth.updateUser({data:{chat:chatId()}});
  }
  db.auth.getSession().then(({data}) => { if(data.session) keepChat(data.session.user); });
  $("logout").addEventListener("click", () => { localStorage.removeItem("chat"); localStorage.removeItem("seen"); });
}

// Log out sits at the top of the home screen
$("home").prepend($("logout"));

// After an automatic log-out, show the log-in form
if(localStorage.getItem("expired")){
  localStorage.removeItem("expired");
  creating = false; authView();
  $("authMsg").textContent = "You were away for a while. Please log in again.";
}
