// SHOP OWNER: edit these. Number format: 233XXXXXXXXX
const WHATSAPP = "";
// OWNER: one line per phone:
// [name, brand, storage, version, selling price, swap value, number in stock]
// PHOTOS: each phone has 4. Name them after the phone, then -1 to -4.
// "Galaxy A07" -> galaxy-a07-1.jpg ... galaxy-a07-4.jpg
// Sample figures only.
const PHONES = [
["Galaxy A07", "Samsung", "128GB", "New", 1300, 720, 6],
["Galaxy A15", "Samsung", "128GB", "New", 2000, 1100, 3],
["Galaxy A55", "Samsung", "256GB", "New", 4800, 2640, 2],
["Galaxy S22", "Samsung", "256GB", "UK used", 3800, 2660, 2],
["Galaxy S24 Ultra", "Samsung", "256GB", "UK used", 9500, 6650, 1],
["iPhone 11", "Apple", "64GB", "UK used", 2800, 1960, 4],
["iPhone 13", "Apple", "128GB", "UK used", 4800, 3360, 2],
["iPhone 14 Pro", "Apple", "128GB", "UK used", 7500, 5250, 2],
["iPhone 15 Pro Max", "Apple", "256GB", "UK used", 11500, 8050, 1],
["Pixel 7", "Google", "128GB", "UK used", 3500, 2450, 0],
["Pixel 8 Pro", "Google", "128GB", "UK used", 6200, 4340, 2],
["Camon 30", "Tecno", "256GB", "New", 2700, 1490, 5],
["Spark 30", "Tecno", "128GB", "New", 1600, 880, 7],
["Hot 50", "Infinix", "128GB", "New", 1500, 830, 6],
["Note 40", "Infinix", "256GB", "New", 2600, 1430, 3],
["itel S25", "itel", "128GB", "New", 1200, 660, 5],
["itel A70", "itel", "64GB", "New", 850, 470, 8],
["Redmi 14C", "Xiaomi", "128GB", "New", 1400, 770, 4],
["Redmi Note 13", "Xiaomi", "256GB", "New", 2500, 1380, 3],
["Oppo A60", "Oppo", "128GB", "New", 2200, 1210, 2],
["Oppo Reno 11", "Oppo", "256GB", "New", 4500, 2480, 1],
["Vivo Y28", "Vivo", "128GB", "New", 2100, 1160, 2],
["Huawei Nova 11i", "Huawei", "128GB", "New", 2400, 1320, 1],
["Honor X8b", "Honor", "256GB", "New", 2900, 1600, 3],
["Nokia G42", "Nokia", "128GB", "New", 1900, 1040, 2],
["Moto G84", "Motorola", "256GB", "New", 2800, 1540, 2],
["OnePlus 11", "OnePlus", "256GB", "UK used", 4600, 3220, 1],
["Realme C67", "Realme", "128GB", "New", 1900, 1040, 3],
["Xperia 5 IV", "Sony", "128GB", "UK used", 3300, 2310, 0]
];
const $ = id => document.getElementById(id);
const money = n => "GH₵ " + Math.round(n).toLocaleString("en-GH");
// VIDEOS OF PHONES: upload galaxy-a07.mp4 and so on, one per phone
const clip = (slug,name,url) => '<div class="shot"><span>Video coming soon</span><video controls playsinline preload="metadata" aria-label="'+name+' video" src="'+(url||slug+'.mp4')+'" onloadedmetadata="this.previousSibling.remove()" onerror="this.remove()"></video></div>';
const full = p => p[0]+" "+p[2]+" ("+p[3]+")";
let deal = "swap", brand = "All", range = 0;
$("have").add(new Option("Choose your phone", ""));
PHONES.forEach((p,i)=>{ $("have").add(new Option(p[0]+" "+p[2],i)); if(p[6]) $("want").add(new Option(full(p),i)); });
function calc(){
  const h = deal==="buy" ? null : PHONES[$("have").value], w = deal==="sell" ? null : PHONES[$("want").value];
  const trade = h ? h[5]*$("cond").value : 0;
  const ready = (deal==="buy" || h) && (deal==="sell" || w);
  const diff = (w ? w[4] : 0) - trade;
  $("label").textContent = !ready ? "Choose your phone to see the price" : diff>=0 ? "You pay about" : "We pay you about";
  $("total").textContent = ready ? money(Math.abs(diff)) : "";
  $("math").textContent = ready && deal==="swap" ? money(w[4])+" minus "+money(trade)+" for your "+h[0] : "";
}
["have","cond","want"].forEach(id=>$(id).onchange=()=>{calc();$("done").textContent="";});

const RANGES = [["Any price",0,1e9],["Under GH₵ 3K",0,2999],["GH₵ 3K to 5K",3000,5000],["Over GH₵ 5K",5001,1e9]];
function chips(box, names, current, pick){
  $(box).replaceChildren(...names.map((n,i)=>{
    const b = document.createElement("button");
    b.type="button"; b.textContent=n; b.setAttribute("aria-pressed", current(n,i));
    b.onclick=()=>{pick(n,i); shop();};
    return b;
  }));
}
function shop(){
  chips("brands", ["All",...new Set(PHONES.map(p=>p[1]))], n=>n===brand, n=>brand=n);
  chips("prices", RANGES.map(r=>r[0]), (n,i)=>i===range, (n,i)=>range=i);
  const [,lo,hi] = RANGES[range];
  const cards = PHONES.map((p,i)=>{
    if(!(p[1]+" "+p[0]).toLowerCase().includes($("search").value.trim().toLowerCase()) || (brand!=="All" && p[1]!==brand) || p[4]<lo || p[4]>hi) return null;
    const c = document.createElement("article");
    const slug = p[0].toLowerCase().replace(/[^a-z0-9]+/g,"-");
    const slides = [1,2,3,4].map(n=>'<div class="shot"><span>Photo '+n+' of 4</span><img src="'+((p[7]||[])[n-1]||slug+'-'+n+'.jpg')+'" alt="'+p[0]+', photo '+n+'" loading="lazy" onload="this.previousSibling.remove()" onerror="this.remove()"></div>').join("");
    c.onclick = e => { if(!e.target.closest("button,a,video")) location.hash = "phone-"+i; };
    c.innerHTML = '<div class="gallery" tabindex="0">'+clip(slug,p[0],p[8])+slides+'</div>'
      +'<b>'+money(p[4])+'</b><h3>'+p[0]+'</h3><span>'+p[2]+', '+p[3]+'</span><span class="'+(p[6]?"in":"out")+'">'+(p[6]?p[6]+" available":"Sold out")+'</span>';
    ["buy","swap"].forEach(kind=>{
      const b = document.createElement("button");
      b.type="button"; b.textContent = kind==="buy" ? "Buy" : "Swap"; b.disabled = !p[6];
      b.onclick=()=>{ $("want").value=i; location.hash=kind; };
      c.append(b);
    });
    return c;
  }).filter(Boolean);
  $("grid").replaceChildren(...cards);
  if(!cards.length) $("grid").textContent = "No phones match. Try another name, brand or price.";
}
$("search").oninput = shop;
shop();
const d = new Date();
$("date").min = d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
$("how").onchange = () => { const on = $("how").selectedIndex===1; $("addrBox").hidden=!on; $("addr").required=on; };
$("form").oninput = () => $("done").textContent="";
$("form").onsubmit = e => {
  e.preventDefault();
  calc();
  if(!$("total").textContent){ $("done").textContent = "Choose your phone first on the Swap or Sell screen."; return; }
  const h = PHONES[$("have").value], w = PHONES[$("want").value];
  const msg = ["New booking ("+deal+")", "Name: "+$("name").value, "Phone: "+$("tel").value,
    deal==="buy" ? "" : "Has: "+h[0]+" "+h[2]+" ("+$("cond").selectedOptions[0].text+")",
    deal==="sell" ? "" : "Wants: "+full(w),
    $("label").textContent+" "+$("total").textContent,
    $("how").value+($("addr").required ? ": "+$("addr").value : ""),
    "When: "+$("date").value+" at "+$("time").value].join("\n");
  const a = document.createElement("a");
  a.href = "https://wa.me/"+WHATSAPP+"?text="+encodeURIComponent(msg);
  a.target = "_blank"; a.rel = "noopener";
  a.textContent = "Send booking on WhatsApp";
  $("done").replaceChildren("Almost done. Your booking isn’t sent yet. ", a);
};

// Light/dark switch with a circle that spreads from the button
$("mode").onclick = e => {
  const root = document.documentElement;
  const flip = () => {
    const light = root.dataset.mode !== "light";
    root.dataset.mode = light ? "light" : "dark";
    $("mode").textContent = light ? "Dark mode" : "Light mode";
  };
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return flip();
  const r = e.currentTarget.getBoundingClientRect(), x = r.x+r.width/2, y = r.y+r.height/2;
  document.startViewTransition(flip).ready.then(() => root.animate(
    {clipPath:["circle(0 at "+x+"px "+y+"px)","circle(150% at "+x+"px "+y+"px)"]},
    {duration:600, easing:"ease-in-out", pseudoElement:"::view-transition-new(root)"}));
};

// OWNER: upload these video files next to phones.html, or edit the list
const VIDEOS = [["video-1.mp4","Phone review"],["video-2.mp4","How swapping works"],["video-3.mp4","New arrivals"]];
VIDEOS.forEach(([file,title])=>{
  const box = document.createElement("figure");
  box.innerHTML = '<video controls playsinline preload="metadata" src="'+file+'"></video><figcaption>'+title+'</figcaption>';
  box.firstChild && (box.firstChild.onerror = () => box.firstChild.replaceWith("Video coming soon"));
  $("videoList").append(box);
});

// OWNER: [screen, main camera, battery]. Check these against your actual units.
const SPECS = {
"Galaxy A07":["6.7 inch","50MP","5000mAh"], "Galaxy A15":["6.5 inch","50MP","5000mAh"],
"Galaxy A55":["6.6 inch","50MP","5000mAh"], "Galaxy S22":["6.1 inch","50MP","3700mAh"],
"Galaxy S24 Ultra":["6.8 inch","200MP","5000mAh"], "iPhone 11":["6.1 inch","12MP"],
"iPhone 13":["6.1 inch","12MP"], "iPhone 14 Pro":["6.1 inch","48MP"],
"iPhone 15 Pro Max":["6.7 inch","48MP"], "Pixel 7":["6.3 inch","50MP","4355mAh"],
"Pixel 8 Pro":["6.7 inch","50MP","5050mAh"]
};
function details(i){
  const p = PHONES[i], s = SPECS[p[0]] || [], own = p[10] || [];
  const slug = p[0].toLowerCase().replace(/[^a-z0-9]+/g,"-");
  const rows = [["Brand",p[1]],["Storage",p[2]],["Version",p[3]],["Quantity",p[6] ? p[6]+" available" : "Sold out"],
    ["Screen",own[0]||s[0]],["Main camera",own[1]||s[1]],["Front camera",own[3]],["RAM",own[4]],["Battery",own[2]||s[2]],["Processor",own[5]],["Swap value we pay",money(p[5])+" in very good condition"]];
  $("detail").innerHTML = '<h2>'+p[0]+'</h2><div class="gallery" tabindex="0">'+clip(slug,p[0],p[8])
    +[1,2,3,4].map(n=>'<div class="shot"><span>Photo '+n+' of 4</span><img src="'+((p[7]||[])[n-1]||slug+'-'+n+'.jpg')+'" alt="'+p[0]+', photo '+n+'" onload="this.previousSibling.remove()" onerror="this.remove()"></div>').join("")
    +'</div><p class="result">'+money(p[4])+'</p>'+(p[9]?'<p>'+p[9]+'</p>':'')+'<dl>'+rows.filter(r=>r[1]).map(r=>'<dt>'+r[0]+'</dt><dd>'+(r[1]||"Ask the shop")+'</dd>').join("")+'</dl>'
    +(p[6] ? '<a class="next" href="#buy" data-i="'+i+'">Buy this phone</a><a class="next" href="#swap" data-i="'+i+'">Swap for this phone</a>' : '');
  $("detail").querySelectorAll && $("detail").querySelectorAll("a[data-i]").forEach(a=>a.onclick=()=>{$("want").value=i;});
}

// Each button opens its own screen
let current = "home", homeY = 0;
addEventListener("scroll", () => { if(current==="home") homeY = scrollY; }, {passive:true});
$("back").onclick = () => { location.hash = "home"; };
function showPage(){
  const hash = location.hash.slice(1);
  const isDeal = ["buy","swap","sell"].includes(hash);
  const found = /^phone-(\d+)$/.exec(hash), id = found && PHONES[found[1]] ? Number(found[1]) : null;
  const page = id!==null ? "detail" : isDeal ? "deal" : hash==="book" || hash==="videos" ? hash : "home";
  if(isDeal) deal = hash;
  const returning = current==="detail" && page==="home", y = homeY;
  current = page;
  document.documentElement.dataset.page = page;
  $("home").hidden = $("shop").hidden = page!=="home";
  $("deal").hidden = page!=="deal";
  $("detail").hidden = page!=="detail";
  if(id!==null) details(id);
  $("book").hidden = page!=="book";
  $("videos").hidden = page!=="videos";
  if(page!=="videos") document.querySelectorAll("video").forEach(v=>v.pause());
  $("haveBox").hidden = deal==="buy";
  $("wantBox").hidden = deal==="sell";
  $("dealTitle").textContent = {buy:"Buy a phone",swap:"Swap your phone",sell:"Sell your phone"}[deal];
  document.querySelectorAll("nav a").forEach(a => a.toggleAttribute("aria-current", a.hash==="#"+(hash||"home")));
  calc();
  if(page!=="detail") document.querySelectorAll("#detail video").forEach(v=>v.pause());
  else document.querySelectorAll("#shop video").forEach(v=>v.pause());
  requestAnimationFrame(() => scrollTo(0, returning ? y : 0));
}
addEventListener("hashchange", showPage);
showPage();

// ACCOUNTS. Preview only: nothing is saved or checked yet.
// When you add a database, send "account" to your server inside submitAccount.
const CODES = "Ghana 233,Nigeria 234,Côte d’Ivoire 225,Togo 228,Benin 229,Burkina Faso 226,Liberia 231,Sierra Leone 232,Senegal 221,Gambia 220,Guinea 224,Mali 223,Niger 227,Cameroon 237,DR Congo 243,Gabon 241,Kenya 254,Uganda 256,Tanzania 255,Rwanda 250,Ethiopia 251,South Africa 27,Zambia 260,Zimbabwe 263,Botswana 267,Namibia 264,Malawi 265,Mozambique 258,Angola 244,Egypt 20,Morocco 212,Algeria 213,Tunisia 216,United Kingdom 44,United States 1,Canada 1,France 33,Germany 49,Italy 39,Spain 34,Netherlands 31,Belgium 32,Switzerland 41,Sweden 46,Norway 47,Ireland 353,Portugal 351,UAE 971,Saudi Arabia 966,Qatar 974,Turkey 90,India 91,Pakistan 92,China 86,Japan 81,South Korea 82,Malaysia 60,Australia 61,New Zealand 64,Brazil 55,Mexico 52,Jamaica 1";
const openCodes = open => { $("codeList").hidden = !open; $("codeBtn").setAttribute("aria-expanded", open); };
CODES.split(",").forEach(c=>{
  const i = c.lastIndexOf(" "), dial = "+"+c.slice(i+1);
  const b = document.createElement("button");
  b.type = "button"; b.textContent = c.slice(0,i)+" ("+dial+")";
  b.setAttribute("aria-pressed", dial==="+233");
  b.onclick = () => {
    $("code").value = dial; $("codeBtn").textContent = dial+" ▾";
    document.querySelectorAll("#codeList button").forEach(x=>x.setAttribute("aria-pressed", x===b));
    openCodes(false); $("num").focus();
  };
  $("codeList").append(b);
});
$("codeBtn").onclick = () => openCodes($("codeList").hidden);
// close the list on Escape or a tap elsewhere
document.onkeydown = e => { if(e.key==="Escape") openCodes(false); };
document.onclick = e => { if(!e.target.closest("#codeBtn,#codeList")) openCodes(false); };
let creating = true, method = "email";
async function submitAccount(account){
  return true; // replace with your database call. Never store plain passwords.
}
const enter = inside => { $("gate").hidden = inside; $("site").hidden = !inside; };
function authView(){
  const useEmail = creating || method==="email", usePhone = creating || method==="phone";
  $("authTitle").textContent = creating ? "Create your account" : "Welcome back";
  $("authGo").textContent = creating ? "Create account" : "Log in";
  $("authSwitch").textContent = creating ? "I already have an account" : "Create a new account";
  $("methods").hidden = creating;
  $("nameBox").hidden = $("confirmBox").hidden = !creating;
  $("emailBox").hidden = !useEmail; $("phoneBox").hidden = !usePhone;
  $("full").required = $("pass2").required = creating;
  $("email").required = useEmail; $("num").required = usePhone;
  // disabled fields are skipped by the form's checks
  $("email").disabled = !useEmail; $("num").disabled = !usePhone;
  $("pass").autocomplete = creating ? "new-password" : "current-password";
  document.querySelectorAll("#methods button").forEach(b=>b.setAttribute("aria-pressed", b.dataset.m===method));
  $("authMsg").textContent = "Preview mode: nothing is saved. Don’t type a real password.";
}
document.querySelectorAll("#methods button").forEach(b=>b.onclick=()=>{ method=b.dataset.m; authView(); });
$("authSwitch").onclick = () => { creating = !creating; authView(); };
$("authForm").onsubmit = async e => {
  e.preventDefault();
  if(creating && $("pass").value !== $("pass2").value){ $("authMsg").textContent = "The two passwords don’t match."; return; }
  const phone = $("code").value + $("num").value.replace(/\D/g,"").replace(/^0/,"");
  const account = {name:$("full").value, email:$("email").value, phone, password:$("pass").value};
  if(await submitAccount(account)){ $("authForm").reset(); authView(); enter(true); }
};
$("logout").onclick = () => { creating = false; authView(); enter(false); };
authView();

// OWNER SETTINGS
// This PIN only hides the panel. It is NOT real security, because anyone can read this file.
const OWNER_PIN = "1234";
// To give every visitor your look, paste the copied settings here
const DEFAULT_LOOK = {scheme:"mono", blur:14, tint:18, dash:"float", speed:6, round:24, text:16, glow:true, pop:false, aurora:false};
const SCHEMES = {mono:null, orange:["#e87722","#0a4f96","#062c66"], ocean:["#0a84ff","#0a4f7a","#03243d"], green:["#12a05c","#0f5c3a","#062a1b"], purple:["#8b5cf6","#4c2a85","#23104a"]};
let look = {...DEFAULT_LOOK};
try{ Object.assign(look, JSON.parse(localStorage.getItem("look")||"{}")); }catch(e){}
function paint(){
  const root = document.documentElement, s = SCHEMES[look.scheme];
  ["--orange","--hero","--hero2"].forEach((v,i)=> s ? root.style.setProperty(v,s[i]) : root.style.removeProperty(v));
  if(s) root.style.setProperty("--on","#fff"); else root.style.removeProperty("--on");
  root.style.setProperty("--blur", look.blur+"px");
  root.style.setProperty("--tint", look.tint/100);
  root.style.setProperty("--speed", look.speed+"s");
  root.style.setProperty("--round", look.round+"px");
  root.style.fontSize = look.text+"px";
  Object.assign(root.dataset, {dash:look.dash, glow:look.glow, pop:look.pop, aurora:look.aurora});
}
Object.keys(DEFAULT_LOOK).forEach(key=>{
  const el = $("set-"+key), box = el.type==="checkbox";
  el[box?"checked":"value"] = look[key];
  el.oninput = () => {
    look[key] = box ? el.checked : el.type==="range" ? Number(el.value) : el.value;
    paint();
    try{ localStorage.setItem("look", JSON.stringify(look)); }catch(e){}
  };
});
const panel = open => { $("panel").hidden = !open; if(!open){ $("tools").hidden = true; $("pinBox").hidden = false; $("pin").value = ""; } };
$("gear").onclick = () => panel($("panel").hidden);
$("closePanel").onclick = () => panel(false);
$("pin").oninput = () => { if($("pin").value===OWNER_PIN){ $("tools").hidden = false; $("pinBox").hidden = true; } };
$("copy").onclick = () => {
  const text = JSON.stringify(look);
  $("copied").textContent = text;
  navigator.clipboard?.writeText(text).catch(()=>{});
};
$("reset").onclick = () => { try{ localStorage.removeItem("look"); }catch(e){} location.reload(); };
paint();

// Ripple where the user taps
addEventListener("pointerdown", e => {
  if(!e.target.closest("button,a,article") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const dot = document.createElement("span");
  dot.className = "ripple";
  dot.style.left = e.clientX+"px"; dot.style.top = e.clientY+"px";
  document.body.append(dot);
  setTimeout(() => dot.remove(), 600);
});

// COLOUR THEMES: each tap on the top button shows the next one
// [name, light or dark, background, card, field, text, soft text, lines, header 1, header 2, accent, text on accent, effect]
const THEMES = [
["Black","dark","#000","#111","#1c1c1c","#fff","#c4c4c4","#555","#2a2a2a","#111","#fff","#000","shine"],
["White","light","#e9e9e9","#fff","#f1f1f1","#000","#333","#000","#222","#000","#000","#fff","shine"],
["Neon","dark","#05010f","#0f0826","#190f3a","#fff","#b9c0ff","#00f0ff","#3b0a75","#12002e","#00f0ff","#001014","neon"],
["Glow gold","dark","#0d0900","#1b1404","#261d08","#fff6d8","#d9c58a","#7a5c12","#7a5c12","#2b2004","#ffc928","#1b1200","glow"],
["Ocean","dark","#021521","#06263a","#0a344e","#eafaff","#9cc9dd","#16597d","#0b77a8","#043955","#33d6ff","#00202d","glow"],
["Emerald","dark","#021409","#072514","#0c331d","#eafff1","#9fd3b2","#1c6b40","#0f8a4d","#05492a","#35f29a","#002612","shrink"],
["Rose","light","#ffe9f1","#fff","#fff2f7","#3a0b22","#7d3a58","#f3a9c6","#e0347a","#8d1247","#d81b68","#fff","shrink"],
["Sunset","dark","#1a0710","#2c0e1c","#3d1527","#fff0ea","#e3b1a5","#7e2e3f","#ff6a3d","#a1145a","#ff8a4c","#220800","glow"],
["Snap yellow","dark","#000","#121212","#1e1e1e","#fff","#b8b8b8","#333","#2b2a00","#121212","#fffc00","#000","shine"],
["Rainbow","dark","#08080c","#14141c","#1e1e29","#fff","#c9c9d8","#55556a","#c4166d","#4318c9","#ffd60a","#111","rainbow"]
];
const VARS = ["--bg","--card","--field","--ink","--soft","--line","--hero","--hero2","--orange","--on"];
let theme = 0, custom = null;
try{ const t = JSON.parse(localStorage.getItem("theme")); if(t){ theme = t.theme; custom = t.custom; } }catch(e){}
function applyTheme(){
  const root = document.documentElement;
  const t = custom ? ["My colour","dark","#07070a","#121218","#1c1c24","#fff","#c8c8d0",custom,custom,"#0b0b10",custom,"#000","glow"] : (THEMES[theme] || THEMES[0]);
  root.dataset.mode = t[1]; root.dataset.fx = t[12];
  VARS.forEach((v,i)=>root.style.setProperty(v,t[i+2]));
  // dark custom colours need white writing on them
  if(custom){ const n = parseInt(custom.slice(1),16); if(((n>>16)*299+((n>>8)&255)*587+(n&255)*114)/1000 < 140) root.style.setProperty("--on","#fff"); }
  $("mode").textContent = "🎨 "+t[0];
}
const saveTheme = () => { try{ localStorage.setItem("theme", JSON.stringify({theme,custom})); }catch(e){} };
const picker = document.createElement("dialog");
picker.id = "picker";
picker.innerHTML = '<h2>Your own colour</h2><input type="color" id="own" value="#7c3aed" aria-label="Pick a colour"><button type="button" id="useOwn">Use this colour</button><button type="button" id="backThemes">Back to themes</button>';
document.body.append(picker);
$("mode").onclick = () => {
  if(!custom && theme === THEMES.length-1) return picker.showModal();
  if(custom){ custom = null; theme = 0; } else theme++;
  const flip = () => { applyTheme(); saveTheme(); };
  if(!document.startViewTransition) return flip();
  const r = $("mode").getBoundingClientRect(), at = (r.x+r.width/2)+"px "+(r.y+r.height/2)+"px";
  document.startViewTransition(flip).ready.then(() => document.documentElement.animate(
    {clipPath:["circle(0 at "+at+")","circle(150% at "+at+")"]},
    {duration:700, easing:"ease-in-out", pseudoElement:"::view-transition-new(root)"}));
};
$("useOwn").onclick = () => { custom = $("own").value; applyTheme(); saveTheme(); picker.close(); };
$("backThemes").onclick = () => { custom = null; theme = 0; applyTheme(); saveTheme(); picker.close(); };
picker.onclick = e => { if(e.target === picker) picker.close(); };
$("panel").addEventListener("input", applyTheme);
applyTheme();
