const $ = id => document.getElementById(id);
const say = t => { $("msg").textContent = t; scrollTo(0,0); };
const FIELDS = ["name","brand","storage","version","price","swap_value","stock","description","screen","camera","front_camera","ram","battery","processor"];
let editing = null;

function show(tab){
  ["dash","add","phones","requests","shop"].forEach(t=>$("tab-"+t).hidden = t!==tab);
  document.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-pressed", b.dataset.tab===tab));
  scrollTo(0,0);
}
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>show(b.dataset.tab));

function card(text, buttons){
  const a = document.createElement("article");
  a.textContent = text; // textContent keeps customer messages harmless
  buttons.forEach(([label,run])=>{
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label; b.onclick = run; a.append(b);
  });
  return a;
}
async function remove(table,id){
  if(!confirm("Delete this?")) return;
  const {error} = await db.from(table).delete().eq("id",id);
  if(error) say(error.message); else load();
}
async function load(){
  const r = await db.from("requests").select("*").order("id",{ascending:false});
  const p = await db.from("phones").select("*").order("id");
  const m = await db.from("messages").select("*").order("id");
  const last = Object.fromEntries((m.data||[]).map(x=>[x.chat,(x.from_owner?"You: ":"Buyer: ")+x.body]));
  if(r.error || p.error) return say((r.error||p.error).message);
  $("requests").replaceChildren(...r.data.map(x=>card(new Date(x.created_at).toLocaleString()+"\n"+x.message+(last[x.chat] ? "\n\n"+last[x.chat] : "")+"\n", [...(x.chat ? [["Reply / chat",()=>openChat(x.chat)]] : []), ["Done, delete",()=>remove("requests",x.id)]])));
  if(!r.data.length) $("requests").textContent = "No messages yet. When a buyer books a phone, it appears here.";
  const stock = p.data.reduce((n,x)=>n+x.stock,0);
  countUp("sValue", p.data.reduce((n,x)=>n+x.stock*x.price,0), "GH₵ ");
  countUp("sPhones",p.data.length); countUp("sStock",stock); countUp("sReq",r.data.length);
  $("list").replaceChildren(...p.data.map(x=>{ const c = card(x.name+" "+(x.storage||"")+", GH₵ "+x.price+", stock "+x.stock+"\n", [
    ["Mark as sold",()=>sell(x)],
    ["Edit",()=>{ editing = x.id; FIELDS.forEach(f=>$(f).value = x[f] ?? ""); $("formTitle").textContent = "Edit "+x.name; show("add"); }],
    ["Delete",()=>remove("phones",x.id)]
  ]);
    if(x.photos?.[0]){ const img = document.createElement("img"); img.src = x.photos[0]; img.alt = x.name; c.prepend(img); }
    return c;
  }));
  if(!p.data.length) $("list").textContent = "No phones yet.";
  dashboard(p.data, r.data);
}
async function upload(file){
  const path = Date.now()+"-"+file.name.replace(/[^a-z0-9.]+/gi,"-");
  const {error} = await db.storage.from("media").upload(path,file);
  if(error) throw error;
  return db.storage.from("media").getPublicUrl(path).data.publicUrl;
}
async function enter(){
  const {data:{user}} = await db.auth.getUser();
  if(!user) return;
  const {data} = await db.from("admins").select("user_id").eq("user_id",user.id);
  if(!data?.length){ await db.auth.signOut(); return say("This account is not the owner."); }
  $("login").hidden = true; document.querySelector("main>h1").hidden = true; $("area").hidden = false; say(""); load();
}
$("login").onsubmit = async e => {
  e.preventDefault();
  if(!db) return say("Add your Supabase URL and key in database.js first.");
  const {error} = await db.auth.signInWithPassword({email:$("email").value, password:$("pass").value});
  if(error) say(error.message); else enter();
};
$("phone").onsubmit = async e => {
  e.preventDefault();
  $("save").disabled = true; say("Saving…");
  try{
    const row = Object.fromEntries(FIELDS.map(f=>[f,$(f).value]));
    ["storage","ram","battery","camera","front_camera","screen"].forEach(f=>row[f] = tidy(f,row[f]));
    const pics = [...$("photos").files].slice(0,4), clip = $("video").files[0];
    if(pics.length) row.photos = await Promise.all(pics.map(upload));
    if(clip) row.video = await upload(clip);
    if(pending) row.codes = [pending.key];
    const {data:saved, error} = await (editing ? db.from("phones").update(row).eq("id",editing) : db.from("phones").insert(row)).select("id").single();
    if(!error && pending?.imei) await db.from("units").insert({imei:pending.imei, phone_id:saved.id});
    if(!error) pending = null;
    if(error) throw error;
    editing = null; $("phone").reset(); $("formTitle").textContent = "Add a phone"; say("Saved."); load();
  }catch(err){ say(err.message); }
  $("save").disabled = false;
};
$("refresh").onclick = load;
$("out").onclick = async () => { await db.auth.signOut(); location.reload(); };
if(db) enter();

// Numbers count up, and a spotlight follows your finger
function countUp(id, end, before=""){
  const start = performance.now();
  (function step(now){
    const t = Math.min(1, Math.max(0, (now-start)/900));
    $(id).textContent = before + Math.round(end*(1-(1-t)**3)).toLocaleString("en-GH");
    if(t<1) requestAnimationFrame(step);
  })(start);
}
addEventListener("pointerdown", e=>{
  document.body.style.setProperty("--x", e.clientX+"px");
  document.body.style.setProperty("--y", e.clientY+"px");
});

// Chat with a buyer
const chatBox = document.createElement("dialog");
chatBox.innerHTML = '<button type="button" id="cBack">‹ Back</button><div id="cLog"></div><form id="cForm"><input id="cText" required maxlength="500" placeholder="Type your reply" aria-label="Reply"><button>Send</button></form>';
chatBox.style.cssText = "width:min(420px,calc(100% - 24px));padding:14px;border:3px solid #000;border-radius:24px;background:#fff;color:#000";
document.body.append(chatBox);
let openId = null, timer;
async function showChat(){
  const {data, error} = await db.from("messages").select("*").eq("chat",openId).order("id");
  if(error) return;
  $("cLog").replaceChildren(...data.map(m=>{
    const p = document.createElement("p");
    p.textContent = (m.from_owner ? "You: " : "Buyer: ")+m.body;
    p.style.cssText = "padding:10px 14px;border-radius:14px;white-space:pre-wrap;"+(m.from_owner ? "background:#000;color:#fff;margin-left:40px" : "background:#eee;margin-right:40px");
    return p;
  }));
  if(!data.length) $("cLog").textContent = "No messages yet.";
}
function openChat(id){ openId = id; $("cLog").textContent = "Loading…"; chatBox.showModal(); showChat(); timer = setInterval(showChat, 8000); }
chatBox.onclose = () => clearInterval(timer);
chatBox.onclick = e => { if(e.target === chatBox) chatBox.close(); };
$("cBack").onclick = () => chatBox.close();
$("cForm").onsubmit = async e => {
  e.preventDefault();
  const {error} = await db.from("messages").insert({chat:openId, from_owner:true, body:$("cText").value});
  if(error) alert(error.message); else { $("cText").value = ""; showChat(); }
};

// Sample phones become your own, so you can edit them. Stock starts at 0.
const SAMPLES = [["Galaxy A07","Samsung","128GB","New",1300,720,"6.7 inch","50MP","5000mAh"],["Galaxy A15","Samsung","128GB","New",2000,1100,"6.5 inch","50MP","5000mAh"],["Galaxy A55","Samsung","256GB","New",4800,2640,"6.6 inch","50MP","5000mAh"],["Galaxy S22","Samsung","256GB","UK used",3800,2660,"6.1 inch","50MP","3700mAh"],["Galaxy S24 Ultra","Samsung","256GB","UK used",9500,6650,"6.8 inch","200MP","5000mAh"],["iPhone 11","Apple","64GB","UK used",2800,1960,"6.1 inch","12MP",""],["iPhone 13","Apple","128GB","UK used",4800,3360,"6.1 inch","12MP",""],["iPhone 14 Pro","Apple","128GB","UK used",7500,5250,"6.1 inch","48MP",""],["iPhone 15 Pro Max","Apple","256GB","UK used",11500,8050,"6.7 inch","48MP",""],["Pixel 7","Google","128GB","UK used",3500,2450,"6.3 inch","50MP","4355mAh"],["Pixel 8 Pro","Google","128GB","UK used",6200,4340,"6.7 inch","50MP","5050mAh"],["Camon 30","Tecno","256GB","New",2700,1490,"","",""],["Spark 30","Tecno","128GB","New",1600,880,"","",""],["Hot 50","Infinix","128GB","New",1500,830,"","",""],["Note 40","Infinix","256GB","New",2600,1430,"","",""],["itel S25","itel","128GB","New",1200,660,"","",""],["itel A70","itel","64GB","New",850,470,"","",""],["Redmi 14C","Xiaomi","128GB","New",1400,770,"","",""],["Redmi Note 13","Xiaomi","256GB","New",2500,1380,"","",""],["Oppo A60","Oppo","128GB","New",2200,1210,"","",""],["Oppo Reno 11","Oppo","256GB","New",4500,2480,"","",""],["Vivo Y28","Vivo","128GB","New",2100,1160,"","",""],["Huawei Nova 11i","Huawei","128GB","New",2400,1320,"","",""],["Honor X8b","Honor","256GB","New",2900,1600,"","",""],["Nokia G42","Nokia","128GB","New",1900,1040,"","",""],["Moto G84","Motorola","256GB","New",2800,1540,"","",""],["OnePlus 11","OnePlus","256GB","UK used",4600,3220,"","",""],["Realme C67","Realme","128GB","New",1900,1040,"","",""],["Xperia 5 IV","Sony","128GB","UK used",3300,2310,"","",""]];
$("samples").onclick = async () => {
  const have = await db.from("phones").select("name");
  if(have.error) return say(have.error.message);
  const names = new Set(have.data.map(x=>x.name));
  const add = SAMPLES.filter(s=>!names.has(s[0])).map(([name,brand,storage,version,price,swap_value,screen,camera,battery])=>({name,brand,storage,version,price,swap_value,screen,camera,battery,stock:0}));
  if(!add.length) return say("The sample phones are already added.");
  const {error} = await db.from("phones").insert(add);
  say(error ? error.message : add.length+" phones added. Edit each one to set the real price, stock and photos.");
  load();
};
$("find").oninput = () => document.querySelectorAll("#list article").forEach(a =>
  a.hidden = !a.textContent.toLowerCase().includes($("find").value.toLowerCase()));
if(location.hash === "#messages") show("requests");

// Our own version list, in the site's style
const verList = document.createElement("dialog");
verList.id = "verList";
const syncVersion = () => {
  $("verBtn").textContent = $("version").value+" ▾";
  [...verList.children].forEach(b=>b.setAttribute("aria-pressed", b.textContent===$("version").value));
};
[...$("version").options].forEach(o=>{
  const b = document.createElement("button");
  b.type = "button"; b.textContent = o.value;
  b.onclick = () => { $("version").value = o.value; syncVersion(); verList.close(); };
  verList.append(b);
});
document.body.append(verList);
$("verBtn").onclick = () => { syncVersion(); verList.showModal(); };
verList.onclick = e => { if(e.target === verList) verList.close(); };
$("phone").addEventListener("reset", () => setTimeout(syncVersion));
const showTab = show;
show = tab => { showTab(tab); syncVersion(); };

// DASHBOARD, SALES AND SHOP SETTINGS
const cedi = n => "GH₵ "+Math.round(n).toLocaleString("en-GH");
let settings = {look:{}, shop:{}};
const lines = (id, list, empty) => $(id).textContent = list.length ? list.join("\n") : empty;
async function dashboard(phones, requests){
  const {data:sales, error} = await db.from("sales").select("*").order("id",{ascending:false});
  if(error) return say("Sales are not set up yet: run the new database code.");
  const day = d => new Date(d).toDateString(), sum = list => list.reduce((n,s)=>n+Number(s.total),0);
  const week = [6,5,4,3,2,1,0].map(i=>{ const d = new Date(); d.setDate(d.getDate()-i); return [d, sum(sales.filter(s=>day(s.created_at)===d.toDateString()))]; });
  $("money").textContent = "All time: "+cedi(sum(sales))+"\nLast 7 days: "+cedi(week.reduce((n,w)=>n+w[1],0))+"\nPhones sold: "+sales.reduce((n,s)=>n+s.qty,0);
  const top = Math.max(1,...week.map(w=>w[1]));
  $("chart").replaceChildren(...week.map(([d,v])=>{
    const bar = document.createElement("div"), tag = document.createElement("span");
    bar.style.height = (v/top*85)+"%"; bar.title = cedi(v);
    tag.textContent = d.toLocaleDateString("en-GB",{weekday:"short"}); bar.append(tag); return bar;
  }));
  const count = {};
  sales.forEach(s=>count[s.phone_name] = (count[s.phone_name]||0)+s.qty);
  lines("best", Object.entries(count).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([n,q])=>n+": "+q+" sold"), "No sales yet.");
  lines("low", phones.filter(p=>p.stock<=2).map(p=>p.name+": "+p.stock+" left"), "Stock is fine.");
  const people = new Set(sales.filter(s=>s.customer).map(s=>s.customer));
  requests.forEach(r=>{ const n = /Name: (.*)/.exec(r.message), t = /Phone: (.*)/.exec(r.message); if(n) people.add(n[1]+(t ? " "+t[1] : "")); });
  lines("people", [...people], "No customers yet.");
}
const saleBox = document.createElement("dialog");
saleBox.id = "sale";
saleBox.innerHTML = '<form><h2 id="saleName"></h2><label>Quantity<input id="q" type="number" min="1" required></label><label>Price each<input id="pr" type="number" min="0" required></label><label>Discount %<input id="dc" type="number" min="0" max="90"></label><label>Tax %<input id="tx" type="number" min="0" max="50"></label><label>Customer name and number<input id="who"></label><p id="tot"></p><button>Record sale</button><button type="button" id="noSale">Cancel</button></form>';
document.body.append(saleBox);
let item;
const total = () => $("q").value*$("pr").value*(1-$("dc").value/100)*(1+$("tx").value/100);
function sell(x){
  if(x.stock<1) return say("No stock. Edit the phone and set the number in stock first.");
  item = x; $("saleName").textContent = x.name;
  $("q").value = 1; $("q").max = x.stock; $("pr").value = x.price; $("who").value = "";
  $("dc").value = settings.shop.discount||0; $("tx").value = settings.shop.tax||0;
  $("tot").textContent = "Total: "+cedi(total()); saleBox.showModal();
}
saleBox.oninput = () => $("tot").textContent = "Total: "+cedi(total());
$("noSale").onclick = () => saleBox.close();
saleBox.querySelector("form").onsubmit = async e => {
  e.preventDefault();
  const qty = Number($("q").value);
  const {error} = await db.from("sales").insert({phone_name:item.name, qty, total:total().toFixed(2), customer:$("who").value.trim()});
  saleBox.close();
  if(error) return say(error.message);
  const u = await db.from("phones").update({stock:item.stock-qty}).eq("id",item.id);
  say(u.error ? u.error.message : "Sale recorded."); load();
};
const KEYS = {note:"shop", discount:"shop", tax:"shop", code:"shop", layout:"shop", enter:"shop", scale:"shop", dash:"look", speed:"look", aurora:"look", timeout:"shop"};
const START = {timeout:10, layout:"two", enter:"none", scale:100, dash:"float", speed:6, discount:0, tax:0};
const ownAnim = () => { const a = settings.look.dash||"float"; document.body.style.setProperty("--own", a); document.body.style.setProperty("--speed", (settings.look.speed||6)+"s"); };
async function readSettings(){
  const {data} = await db.from("site_settings").select("data").eq("id",1).maybeSingle();
  if(data) settings = {look:{}, shop:{}, ...data.data};
  Object.entries(KEYS).forEach(([k,g])=>{ const v = settings[g][k] ?? START[k] ?? ""; $("s-"+k).value = k==="aurora" ? (v ? "1" : "") : v; });
  ownAnim();
}
$("shop").onsubmit = async e => {
  e.preventDefault();
  await readFresh();
  const {error} = await db.from("site_settings").upsert({id:1, data:settings});
  say(error ? error.message : (localStorage.setItem("timeout", settings.shop.timeout), "Saved. Visitors see it when they open or reload the shop.")); ownAnim();
};
// keep colours chosen on the shop page, then add this form's values
async function readFresh(){
  const {data} = await db.from("site_settings").select("data").eq("id",1).maybeSingle();
  settings = {look:{}, shop:{}, ...(data ? data.data : {})};
  Object.entries(KEYS).forEach(([k,g])=>{ const v = $("s-"+k).value; settings[g][k] = k==="aurora" ? !!v : ["discount","tax","scale","speed","timeout"].includes(k) ? Number(v) : v; });
}
if(db) readSettings();

if(localStorage.getItem("expired")){ localStorage.removeItem("expired"); say("You were away for a while. Please log in again."); }

// SCANNER: box barcode, QR code or IMEI
let pending = null, stream = null;
const note = t => $("scanNote").textContent = t;
function isImei(n){
  if(!/^\d{15}$/.test(n)) return false;
  return [...n].reduce((sum,d,i)=>{ const x = d*(i%2 ? 2 : 1); return sum + (x>9 ? x-9 : x); },0) % 10 === 0;
}
async function found(raw){
  const code = raw.replace(/\s/g,"");
  if(!code) return;
  const imei = isImei(code) ? code : null;
  // the first 8 digits of an IMEI stand for the model
  const key = imei ? code.slice(0,8) : code;
  if(imei){
    const old = await db.from("units").select("imei").eq("imei",imei);
    if(old.error) return note("Run the scanner database code first.");
    if(old.data.length) return note("This phone was already added: "+imei);
  }
  const {data, error} = await db.from("phones").select("*").contains("codes",[key]);
  if(error) return note("Run the scanner database code first.");
  editing = null; $("phone").reset(); pending = {key, imei};
  const match = data[0];
  if(!match) return note("New model. Fill in the form below once, then Save.");
  if(confirm("Found "+match.name+" "+(match.storage||"")+". Add 1 to its stock?")){
    const now = await db.from("phones").update({stock:match.stock+1}).eq("id",match.id);
    if(now.error) return note(now.error.message);
    if(imei) await db.from("units").insert({imei, phone_id:match.id});
    pending = null; note("Added 1 "+match.name+". Stock is now "+(match.stock+1)+"."); load();
  } else {
    FIELDS.forEach(f=>$(f).value = match[f] ?? ""); $("stock").value = 1; show("add");
    note("Details copied. Change what is different, such as storage, then Save.");
  }
}
function stopCam(){ stream?.getTracks().forEach(t=>t.stop()); stream = null; $("cam").hidden = true; $("camBtn").textContent = "Scan with camera"; }
$("camBtn").onclick = async () => {
  if(stream) return stopCam();
  if(!("BarcodeDetector" in window)) return note("This browser can't scan. Use Chrome on Android, or type the number.");
  try{ stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}}); }
  catch(e){ return note("Allow camera access, then try again."); }
  $("cam").srcObject = stream; $("cam").hidden = false; await $("cam").play();
  $("camBtn").textContent = "Stop camera"; note("Hold one barcode inside the picture.");
  const detector = new BarcodeDetector();
  (async function look(){
    if(!stream) return;
    const hits = await detector.detect($("cam")).catch(()=>[]);
    // a box has several barcodes: an IMEI is the most useful
    const hit = hits.find(h=>isImei(h.rawValue)) || hits[0];
    if(hit){ stopCam(); $("codeIn").value = hit.rawValue; return found(hit.rawValue); }
    setTimeout(look, 250);
  })();
};
$("scanForm").onsubmit = e => { e.preventDefault(); found($("codeIn").value); };
document.querySelectorAll("nav button").forEach(b=>b.addEventListener("click", stopCam));
