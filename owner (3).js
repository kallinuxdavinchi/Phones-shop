const $ = id => document.getElementById(id);
const say = t => { $("msg").textContent = t; scrollTo(0,0); };
const FIELDS = ["name","brand","storage","version","price","swap_value","stock","description"];
let editing = null;

function show(tab){
  ["add","phones","requests"].forEach(t=>$("tab-"+t).hidden = t!==tab);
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
  if(r.error || p.error) return say((r.error||p.error).message);
  $("requests").replaceChildren(...r.data.map(x=>card(new Date(x.created_at).toLocaleString()+"\n"+x.message+"\n", [...(x.chat ? [["Reply / chat",()=>openChat(x.chat)]] : []), ["Done, delete",()=>remove("requests",x.id)]])));
  if(!r.data.length) $("requests").textContent = "No requests yet.";
  const stock = p.data.reduce((n,x)=>n+x.stock,0);
  countUp("sValue", p.data.reduce((n,x)=>n+x.stock*x.price,0), "GH₵ ");
  countUp("sPhones",p.data.length); countUp("sStock",stock); countUp("sReq",r.data.length);
  $("list").replaceChildren(...p.data.map(x=>{ const c = card(x.name+" "+(x.storage||"")+", GH₵ "+x.price+", stock "+x.stock+"\n", [
    ["Edit",()=>{ editing = x.id; FIELDS.forEach(f=>$(f).value = x[f] ?? ""); $("formTitle").textContent = "Edit "+x.name; show("add"); }],
    ["Delete",()=>remove("phones",x.id)]
  ]);
    if(x.photos?.[0]){ const img = document.createElement("img"); img.src = x.photos[0]; img.alt = x.name; c.prepend(img); }
    return c;
  }));
  if(!p.data.length) $("list").textContent = "No phones yet.";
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
    const pics = [...$("photos").files].slice(0,4), clip = $("video").files[0];
    if(pics.length) row.photos = await Promise.all(pics.map(upload));
    if(clip) row.video = await upload(clip);
    const {error} = editing ? await db.from("phones").update(row).eq("id",editing) : await db.from("phones").insert(row);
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
