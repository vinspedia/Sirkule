const $=id=>document.getElementById(id);
const num=id=>{const v=parseFloat($(id).value);return isFinite(v)?v:0};
const rp=n=>(n<0?"−":"")+"Rp"+Math.abs(Math.round(n)).toLocaleString("id-ID");
const pc=(n,d=1)=>n.toLocaleString("id-ID",{minimumFractionDigits:d,maximumFractionDigits:d})+"%";
const fx=(n,d=2)=>n.toLocaleString("id-ID",{minimumFractionDigits:d,maximumFractionDigits:d});
const THRESH=9400,S={};
function tone(el,ok){el.classList.toggle("good",ok);el.classList.toggle("bad",!ok)}
function calc1(){
  const pabrik=num("pabrik"),pend=num("pend"),porsi=num("porsi")/100,fk=num("fk"),fu=num("fu"),panen=num("panen");
  $("porsiV").textContent=Math.round(porsi*100)+"%";
  const ransum=(1-porsi)*pabrik+porsi*pend,bk=fk*pabrik,bu=fu*ransum,sel=bk-bu,p=bk?sel/bk*100:0;
  const txt=(sel>=0?"Hemat ":"Rugi ")+rp(Math.abs(sel));
  $("r1").textContent=txt;tone($("r1"),sel>=0);
  $("hH").textContent=txt;tone($("hH"),sel>=0);$("sH").textContent=txt;tone($("sH"),sel>=0);
  if(document.activeElement!==$("fuH"))$("fuH").value=fu;
  $("fuHV").textContent=fx(fu);
  document.querySelectorAll("[data-fu]").forEach(c=>c.setAttribute("aria-pressed",String(Math.abs(+c.dataset.fu-fu)<.001)));
  $("r1s").textContent="per kg ikan ("+pc(Math.abs(p))+" dari biaya pakan kontrol)";
  const mx=Math.max(bk,bu,1);
  $("b1").style.width=(bk/mx*100)+"%";$("b2").style.width=(bu/mx*100)+"%";
  $("b1n").textContent=rp(bk);$("b2n").textContent=rp(bu);
  S.ransum=ransum;S.bk=bk;S.sel=sel;S.p=p;
  const maxFcr=ransum?fk*pabrik/ransum:0;
  $("r1c").innerHTML="Agar tidak rugi, FCR kolam uji harus ≤ <strong>"+fx(maxFcr,3)+"</strong>. Selisih harga saja menghemat sedikit, jadi satu angka FCR menentukan untung atau rugi.";
  $("r1t").textContent="Per siklus "+fx(panen,0)+" kg ikan: "+(sel>=0?"hemat ":"rugi ")+rp(Math.abs(sel*panen))+".";
}
function maggotCost(){const r=num("rend")/100,d=1000*r/3;return d?(num("limbah")+20000)/d+num("kering"):0}
function calc2(){
  const mag=num("mag");$("magV").textContent=mag+"%";$("rendV").textContent=num("rend")+"%";
  const dedakPct=Math.max(0,80-mag),mc=maggotCost();
  const rows=[["Dedak "+dedakPct+"% × "+rp(num("dedak")),dedakPct/100*num("dedak")],["Maggot kering "+mag+"% × "+rp(mc),mag/100*mc],["Bahan lain 20% × "+rp(num("lain")),.2*num("lain")],["Susut dan produk gagal 5%",.05*(dedakPct/100*num("dedak")+mag/100*mc+.2*num("lain"))],["Giling, kemas, antar",1400]];
  const cost=rows.reduce((a,x)=>a+x[1],0),margin=num("hjual")-cost;
  $("rows").innerHTML=rows.map(x=>"<tr><td>"+x[0]+"</td><td>"+rp(x[1])+"</td></tr>").join("")+
    "<tr class='total'><td>Biaya pokok bahan dan proses</td><td>"+rp(cost)+"</td></tr><tr><td>Harga jual</td><td>"+rp(num("hjual"))+"</td></tr>"+
    "<tr class='total'><td>Margin sebelum SDM, sewa, dan susut</td><td style='color:var(--"+(margin>=0?"good":"bad")+")'>"+rp(margin)+"</td></tr><tr><td>Pembanding: pelet pabrik</td><td>≈ Rp12.000</td></tr>";
  $("mc").textContent=rp(mc)+"/kg";$("sM").textContent=rp(mc)+"/kg";
  S.mc=mc;S.margin=margin;const ok=mc<=THRESH;tone($("sM"),ok);
  $("gate").innerHTML="<span class='status "+(ok?"good":"bad")+"'>"+(ok?"Di bawah ambang Rp9.400":"Di atas ambang Rp9.400")+"</span>";
  $("r2c").innerHTML="Maggot sebanyak "+mag+"% dalam 1 kg pelet bernilai ≈ <strong>"+rp(mag/100*35000)+"</strong> bila dijual langsung di harga eceran online Rp35.000/kg, dibanding harga seluruh pelet "+rp(num("hjual"))+". Harga grosir hampir pasti lebih rendah, jadi cek ke pembeli sebelum mengandalkan angka ini.";
}
function calc3(){
  const pok=num("pok"),r=num("rend")/100,mag=num("mag")/100;
  $("pokV").textContent=pok;
  const pelet=pok*12,dry=pelet*mag+pok*.25,limbah=r?dry*3/r:0,kas=limbah*.15,hari=limbah/300;
  const f=(n,d=0)=>n.toLocaleString("id-ID",{maximumFractionDigits:d});
  const steps=[["Limbah organik",f(limbah)+" ton/th",f(hari,1)+" ton/hari, ±"+Math.round(hari/.7)+" SPPG"],["Maggot BSF",f(dry,1)+" ton kering",Math.ceil(hari)+" unit BSF"],["Pelet pendamping",f(pelet)+" ton/th","untuk "+pok+" pokdakan"],["Lele di kolam",pok+" pokdakan","FCR dicatat lewat WhatsApp"],["Warung dan SPPG","lele panen","pecel lele, menu MBG"]];
  $("loop").innerHTML=steps.map((s,i)=>"<li><svg class='il' viewBox='0 0 64 64' aria-hidden='true'><use href='#il-"+(i+1)+"'/></svg><h3>"+s[0]+"</h3><div class='n'>"+s[1]+"</div><div class='u'>"+s[2]+"</div></li>").join("");
  $("kas").innerHTML="Dari proses yang sama keluar <strong>"+f(kas)+" ton kasgot</strong> per tahun untuk pupuk dan media tanam. Harganya masih asumsi (Rp1.000/kg), jadi anggap bonus sampai ada pembeli.";
}
function all(){calc1();calc2();calc3();renderLog()}
document.querySelectorAll("input").forEach(i=>i.addEventListener("input",all));
$("fuH").addEventListener("input",()=>{$("fu").value=$("fuH").value;all()});
document.querySelectorAll(".chip[data-fu]").forEach(c=>c.addEventListener("click",()=>{$("fu").value=c.dataset.fu;all()}));
const ROLE={t1:"mitra tim",t4:"mitra",t6:"tim",t2:"tim",t3:"mitra tim",t5:"tim"};
const tabs=[...document.querySelectorAll(".tab")];
function setRole(r,keep){document.querySelectorAll("[data-role]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.role===r)));tabs.forEach(t=>t.hidden=!ROLE[t.id].includes(r));if(!keep)show($(r==="mitra"?"t4":"t6"))}
function show(t){if(t.hidden)setRole(ROLE[t.id].includes("mitra")?"mitra":"tim",true);tabs.forEach(x=>{const on=x===t;x.setAttribute("aria-selected",on);x.tabIndex=on?0:-1;$(x.getAttribute("aria-controls")).hidden=!on});t.scrollIntoView({block:"nearest",inline:"center"})}
tabs.forEach((t,i)=>{t.addEventListener("click",()=>show(t));t.addEventListener("keydown",e=>{if(e.key==="ArrowRight"||e.key==="ArrowLeft"){const v=tabs.filter(x=>!x.hidden),j=v.indexOf(t),n=v[(j+(e.key==="ArrowRight"?1:v.length-1))%v.length];n.focus();show(n)}})});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let sampleFn=null,coll=null,pending=null;const entries=[];
const waLink=t=>"https://wa.me/"+$("wa").value.replace(/\D/g,"")+"?text="+encodeURIComponent(t);
function updateWA(){
  $("waUji").href=waLink("Halo, kami dari "+$("nama").value+" ingin ikut uji kolam gratis pelet pendamping Sirkule.");
  $("waHero").href=$("waUji").href;
  const rows=entries.filter(e=>(e.mitra||"")===$("nama").value.trim()).slice(0,5).map(e=>"Kolam "+e.kolam+": pakan "+e.pakan+" kg, naik "+e.tambah+" kg, FCR "+fx(e.fcr));
  $("waRekap").href=waLink("Rekap catatan kolam – "+$("nama").value+"\n"+(rows.join("\n")||"(belum ada catatan)"));
}
function bubble(t,who){const d=document.createElement("div");d.className="b "+who;d.textContent=t;const tm=document.createElement("span");tm.className="tm";tm.innerHTML=new Date().toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"}).replace(".",":")+(who==="me"?'<svg class="tk" viewBox="0 0 16 11" width="16" height="11"><path d="M1 6l3 3 6-8M6 9l1 .5 7-9" fill="none" stroke="#53BDEB" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>':"");d.appendChild(tm);$("chat").appendChild(d);$("chat").scrollTop=1e9;return d}
const dt=t=>new Date(t).toLocaleString("id-ID",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
function renderLog(){
  const me=$("nama").value.trim(),mine=entries.filter(e=>(e.mitra||"")===me),nm=e=>esc(e.mitra||"–")+(e.contoh?" (contoh)":"");
  $("log").innerHTML=mine.slice(0,8).map(e=>"<tr><td>"+esc(e.kolam)+"</td><td>"+fx(+e.pakan,0)+"</td><td>"+fx(+e.tambah,0)+"</td><td>"+fx(+e.fcr)+"</td><td>"+rp(+e.biaya)+"</td></tr>").join("")||"<tr><td colspan='5'>Belum ada catatan untuk "+esc(me||"mitra ini")+".</td></tr>";
  $("ledger").innerHTML=entries.map(e=>"<tr><td>"+dt(e.t)+"</td><td>"+nm(e)+"</td><td>"+esc(e.kolam)+"</td><td>"+fx(+e.pakan,0)+"</td><td>"+fx(+e.tambah,0)+"</td><td>"+fx(+e.fcr)+"</td><td>"+rp(+e.biaya)+"</td></tr>").join("")||"<tr><td colspan='7'>Belum ada catatan masuk. Kirim dari tab Catatan (peran mitra), atau muat data contoh.</td></tr>";
  const by={};entries.forEach(e=>{const m=nm(e),v=by[m]||(by[m]={n:0,p:0,k:0});v.n++;v.p+=+e.pakan;v.k+=+e.tambah});
  $("sum").innerHTML=Object.entries(by).map(([m,v])=>{const f=v.p/v.k,sel=S.bk-f*S.ransum;return "<tr><td>"+m+"</td><td>"+v.n+"</td><td>"+fx(f)+"</td><td style='color:var(--"+(sel>=0?"good":"bad")+")'>"+(sel>=0?"Hemat ":"Rugi ")+rp(Math.abs(sel))+"</td></tr>"}).join("")||"<tr><td colspan='4'>Belum ada data.</td></tr>";
  $("sC").textContent=entries.length;updateWA();
}
function localParse(t){
  const n=m=>m?parseFloat(m[1].replace(",",".")):0;
  const pakan=n(t.match(/pakan\D{0,14}(\d+[.,]?\d*)/i)),tambah=n(t.match(/(?:naik|tambah|bertambah|panen|bobot)\D{0,14}(\d+[.,]?\d*)/i)),k=t.match(/kolam\s+(\S+)/i);
  return pakan>0&&tambah>0?{kolam:k?k[1]:"-",pakan_kg:pakan,tambah_kg:tambah}:null;
}
async function sendMsg(t){
  t=t.trim();if(!t)return;
  bubble(t,"me");
  if(pending&&/^(ya|y|benar|betul|ok|oke)\b/i.test(t)){commit();return}
  const wait=bubble("Membaca catatan…","bot");let p=null;
  if(sampleFn){try{p=await sampleFn.json("Ekstrak data dari pesan pembudidaya lele (bahasa Indonesia, boleh informal). Balas hanya JSON: {\"kolam\":string,\"pakan_kg\":number,\"tambah_kg\":number}. pakan_kg = total pakan yang diberikan, tambah_kg = pertambahan bobot ikan dalam kg. Isi null bila tidak ada. Pesan: "+t)}catch(e){p=null}}
  if(!p||!(Number(p.pakan_kg)>0&&Number(p.tambah_kg)>0))p=localParse(t);
  if(!p){wait.textContent="Belum terbaca. Tulis seperti: kolam A pakan 120 kg ikan naik 100 kg";return}
  const pakan=Number(p.pakan_kg),tambah=Number(p.tambah_kg);
  pending={kolam:String(p.kolam||"-").slice(0,20),pakan,tambah,raw:t};
  wait.textContent="Kolam "+pending.kolam+": pakan "+fx(pakan,0)+" kg, ikan naik "+fx(tambah,0)+" kg.\nBenar? Balas YA untuk mencatat, atau kirim ulang yang benar.";
}
function commit(){
  const q=pending;pending=null;
  const fcr=q.pakan/q.tambah,biaya=fcr*S.ransum,sel=S.bk-biaya;
  const e={t:Date.now(),mitra:$("nama").value.trim()||"Tanpa nama",kolam:q.kolam,pakan:q.pakan,tambah:q.tambah,fcr,biaya,raw:q.raw};
  entries.unshift(e);if(coll){coll.doc("log_"+e.t).set(e).catch(()=>{})}
  bubble("Tercatat di buku. Kolam "+e.kolam+": FCR "+fx(fcr)+".\nBiaya pakan "+rp(biaya)+" per kg ikan, "+(sel>=0?"hemat ":"rugi ")+rp(Math.abs(sel))+" dibanding kontrol (FCR "+fx(num("fk"))+", pelet pabrik).","bot");
  renderLog();
}
function ctx(){return "Pelet pendamping menggantikan "+num("porsi")+"% ransum. Harga pabrik "+rp(num("pabrik"))+"/kg, pendamping "+rp(num("pend"))+"/kg. FCR kontrol "+num("fk")+", FCR uji "+num("fu")+". Hasil: "+(S.sel>=0?"hemat ":"rugi ")+rp(Math.abs(S.sel))+" per kg ikan ("+pc(Math.abs(S.p))+"). Biaya maggot kering "+rp(S.mc)+"/kg (ambang "+rp(THRESH)+"). Margin pelet "+rp(S.margin)+"/kg. Rendemen larva "+num("rend")+"%. Tahap: A maggot, kasgot, layanan limbah; B pelet pendamping 25%; C pelet penuh hanya bila biaya maggot di bawah ambang. Gerbang pembuktian: minggu 6 biaya maggot ≤ Rp9.400/kg; minggu 10 hasil lab dan izin; minggu 16 FCR ≥ kontrol dengan biaya per kg ikan lebih rendah."}
async function ask(q){
  q=q.trim();if(!q||!sampleFn)return;
  const a=$("ans");a.textContent="Menyusun jawaban…";$("ask").disabled=true;
  try{await sampleFn("Kamu asisten usaha Sirkule (maggot BSF + dedak untuk pokdakan lele Bogor). Jawab dalam bahasa Indonesia, maksimal 120 kata, hanya pakai angka dari konteks, tandai asumsi, jangan mengarang data lapangan.\nKonteks: "+ctx()+"\nPertanyaan: "+q,{cache:false,onText:({text})=>{a.textContent=text}})}
  catch(e){a.textContent=e&&e.code==="not_granted"?"Izin AI ditolak, jadi pertanyaan tidak bisa dijawab di sesi ini.":e&&e.code==="rate_limited"?"Terlalu sering bertanya. Coba lagi sebentar lagi.":"Jawaban gagal dibuat. Coba lagi nanti."}
  $("ask").disabled=false;
}
const go=()=>{sendMsg($("msg").value);$("msg").value=""};
$("sendBtn").addEventListener("click",go);
$("msg").addEventListener("keydown",e=>{if(e.key==="Enter")go()});
document.querySelectorAll("[data-msg]").forEach(c=>c.addEventListener("click",()=>sendMsg(c.dataset.msg)));
$("ask").addEventListener("click",()=>ask($("q").value));
$("q").addEventListener("keydown",e=>{if(e.key==="Enter")ask($("q").value)});
document.querySelectorAll("[data-q]").forEach(c=>c.addEventListener("click",()=>{$("q").value=c.dataset.q;ask(c.dataset.q)}));
bubble("Halo! Kirim catatan kolam hari ini, misalnya jumlah pakan dan kenaikan bobot ikan.","bot");
renderLog();$("ask").disabled=true;
(async()=>{
  const c=window.claude;
  if(c&&c.use){
    try{sampleFn=await c.use("sample")}catch(e){}
    try{const db=await c.use("db"),user=await c.use("user");
      if(db&&user){const id=await user.id();coll=db.collection("data/users/"+id);
        const snap=await coll.orderBy("t","desc").limit(20).get();snap.docs.forEach(d=>{const v=d.data();if(v&&v.fcr)entries.push(v)});renderLog()}
    }catch(e){}
  }
  if(sampleFn){$("ask").disabled=false}else{$("ans").textContent="Asisten AI tidak tersedia di tampilan ini. Kalkulator dan catatan kolam tetap bisa dipakai."}
})();
const PAGES=["beranda","aplikasi","lacak","produk","bisnis","tentang"];
let lastPage=null;
function route(){
  // Hash format: #page or #page/param (e.g. #lacak/FB-2701-03 from a batch QR code)
  const [hs,param]=decodeURIComponent((location.hash||"#beranda").slice(1)).split("/"),pg=PAGES.includes(hs)?hs:"beranda";
  document.querySelectorAll("[data-page]").forEach(s=>{s.hidden=s.dataset.page!==pg});
  document.querySelectorAll(".nav button").forEach(b=>b.setAttribute("aria-current",b.dataset.go===pg?"page":"false"));
  document.dispatchEvent(new CustomEvent("sirkule:page",{detail:{page:pg,param:param||""}}));
  if(pg!==lastPage)window.scrollTo(0,0);
  lastPage=pg;
}
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>{location.hash="#"+b.dataset.go}));
document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{const t=$("t"+b.dataset.tab);show(t);if(location.hash==="#aplikasi")route();else location.hash="#aplikasi";t.focus({preventScroll:true})}));
window.addEventListener("hashchange",route);
document.querySelectorAll("[data-role]").forEach(b=>b.addEventListener("click",()=>setRole(b.dataset.role)));
$("demo").addEventListener("click",()=>{const n=Date.now();[["Pokdakan Sinar Mina","A",120,100],["Pokdakan Sinar Mina","B",110,100],["Pokdakan Tirta Jaya","1",130,100],["Pokdakan Tirta Jaya","2",105,100],["Pokdakan Mina Subur","C",118,100]].forEach((x,i)=>{const fcr=x[2]/x[3];entries.push({t:n-i*864e5,mitra:x[0],kolam:x[1],pakan:x[2],tambah:x[3],fcr,biaya:fcr*S.ransum,contoh:true})});entries.sort((a,b)=>b.t-a.t);renderLog()});
$("copy").addEventListener("click",async()=>{const tsv="Waktu\tMitra\tKolam\tPakan kg\tNaik kg\tFCR\tRp per kg ikan\n"+entries.map(e=>[dt(e.t),e.mitra||"",e.kolam,e.pakan,e.tambah,fx(+e.fcr),Math.round(e.biaya)].join("\t")).join("\n");try{await navigator.clipboard.writeText(tsv);$("copy").textContent="Tersalin, tempel di spreadsheet"}catch(e){$("copy").textContent="Gagal menyalin"}setTimeout(()=>{$("copy").textContent="Salin ke spreadsheet"},2500)});
setRole("mitra");route();all();
// Produk page: load the three.js showcase only when asked (keeps first load light).
$("p3dLoad").addEventListener("click",()=>{const box=$("p3dbox");box.classList.add("on");box.innerHTML='<iframe src="produk-3d.html" title="Prototipe 3D karung, pouch, dan pelet Sirkule" loading="lazy" allow="fullscreen"></iframe>'});
