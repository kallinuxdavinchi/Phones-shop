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
