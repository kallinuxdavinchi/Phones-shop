// Connects the shop to Supabase
if(db){
  const clean = t => String(t||"").replace(/[<>"]/g,"");
  db.from("phones").select("*").order("id").then(({data})=>{
    if(!data || !data.length) return;
    PHONES.splice(0, PHONES.length, ...data.map(r=>[clean(r.name),clean(r.brand),clean(r.storage),clean(r.version),r.price,r.swap_value,r.stock,r.photos.map(clean),clean(r.video),clean(r.description)]));
    $("have").length = 1; $("want").length = 0;
    PHONES.forEach((p,i)=>{ $("have").add(new Option(p[0]+" "+p[2],i)); if(p[6]) $("want").add(new Option(full(p),i)); });
    shop(); showPage();
  });
  const prepare = $("form").onsubmit;
  $("form").onsubmit = async e => {
    prepare(e);
    const link = $("done").querySelector("a");
    if(!link) return;
    const message = new URL(link.href).searchParams.get("text");
    const {error} = await db.from("requests").insert({message});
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
    if(inside("#panel,#gear")) return;
    $("closePanel").click();
  } else if(current === "detail" && !inside("#detail,#back,#gear,nav,#logout,dialog")){
    location.hash = "home";
  } else return;
  e.preventDefault(); e.stopPropagation();
}, true);
