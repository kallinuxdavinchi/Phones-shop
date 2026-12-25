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
  $("requests").replaceChildren(...r.data.map(x=>card(new Date(x.created_at).toLocaleString()+"\n"+x.message+"\n", [["Done, delete",()=>remove("requests",x.id)]])));
  if(!r.data.length) $("requests").textContent = "No requests yet.";
  const stock = p.data.reduce((n,x)=>n+x.stock,0);
  $("sValue").textContent = "GH₵ "+p.data.reduce((n,x)=>n+x.stock*x.price,0).toLocaleString("en-GH");
  $("sPhones").textContent = p.data.length; $("sStock").textContent = stock; $("sReq").textContent = r.data.length;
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
