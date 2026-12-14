const $=id=>document.getElementById(id);
const num=id=>{const v=parseFloat($(id).value);return isFinite(v)?v:0};
const rp=n=>(n<0?"−":"")+"Rp"+Math.abs(Math.round(n)).toLocaleString("id-ID");
const pc=(n,d=1)=>n.toLocaleString("id-ID",{minimumFractionDigits:d,maximumFractionDigits:d})+"%";
const fx=(n,d=2)=>n.toLocaleString("id-ID",{minimumFractionDigits:d,maximumFractionDigits:d});
const D=window.SIRKULE,THRESH=D.maggotThreshold,S={};
// Input defaults come from js/data.js so every page shares one set of assumptions.
Object.entries(D.inputs).forEach(([k,v])=>{const el=$(k);if(el)el.value=v});
function tone(el,ok){el.classList.toggle("good",ok);el.classList.toggle("bad",!ok)}
// Farmer calculator: own pond (harvest, feed used, factory price) vs the same pond with Sirkule mixed in.
// scen = change in feed needed per kg fish with Sirkule (0 same, -0.1 thriftier, +0.1 more wasteful).
let scen=0;
const RM=matchMedia("(prefers-reduced-motion:reduce)");
// Roll the result number toward its new value so a change in the inputs reads as cause and effect.
function roll(el,v,fmt){
  const from=el._v===undefined?v:el._v;el._v=v;cancelAnimationFrame(el._raf);
  if(RM.matches||from===v){el.textContent=fmt(v);return}
  const t0=performance.now(),d=420;
  const step=t=>{const k=Math.min(1,(t-t0)/d),e=1-Math.pow(2,-10*k);el.textContent=fmt(from+(v-from)*(k<1?e:1));if(k<1)el._raf=requestAnimationFrame(step)};
  el._raf=requestAnimationFrame(step);
}
const money=v=>(v>=0?"Hemat ":"Rugi ")+rp(Math.abs(v));
function calc1(){
  const panen=Math.max(1,num("panen")),pakan=num("pakan"),pabrik=num("pabrik"),pend=num("pend"),porsi=num("porsi")/100;
  $("porsiV").textContent=Math.round(porsi*100)+"%";
  const fk=pakan/panen,ransum=(1-porsi)*pabrik+porsi*pend,cost=(s)=>pakan*(1+s)*ransum;
  const now=pakan*pabrik,mix=cost(scen),sel=now-mix;
  S.fk=fk;S.fu=fk*(1+scen);S.ransum=ransum;S.bk=fk*pabrik;S.sel=S.bk-S.fu*ransum;S.p=now?sel/now*100:0;
  roll($("r1"),sel,money);tone($("r1"),sel>=0);$("miniTxt").textContent=money(sel)+" per siklus";
  $("r1s").textContent=sel>=0?"Biaya pakan turun "+pc(Math.abs(S.p))+" dibanding pakai pakan pabrik saja.":"Biaya pakan naik "+pc(Math.abs(S.p))+". Campuran ini tidak cocok kalau ikan jadi boros pakan.";
  const mx=Math.max(now,mix,1);
  $("b1").style.width=(now/mx*100)+"%";$("b2").style.width=(mix/mx*100)+"%";
  $("b1n").textContent=rp(now);$("b2n").textContent=rp(mix);
  const f0=n=>fx(n,0),limit=ransum?now/ransum:0;
  $("an").innerHTML=[
    "Sekarang, <b>"+fx(fk)+" kg pakan</b> menghasilkan 1 kg ikan. Biaya pakannya <b>"+rp(fk*pabrik)+"</b> per kg ikan.",
    "Mencampur "+Math.round(porsi*100)+"% Sirkule membuat harga pakan turun dari "+rp(pabrik)+" jadi <b>"+rp(ransum)+"</b> per kg.",
    "Batas aman: kamu tetap untung selama pakan yang habis <b>tidak lebih dari "+f0(limit)+" kg</b> per siklus (sekarang "+f0(pakan)+" kg)."
  ].map(x=>"<li>"+x+"</li>").join("");
  $("scTab").innerHTML=[[0,"Ikan tumbuh sama"],[-0.1,"Lebih irit pakan 10%"],[0.1,"Lebih boros pakan 10%"]].map(([s,l])=>{const v=now-cost(s);
    return "<tr"+(s===scen?" class='on'":"")+"><td>"+l+"</td><td class='"+(v>=0?"good":"bad")+"'>"+(v>=0?"Hemat ":"Rugi ")+rp(Math.abs(v))+"</td></tr>"}).join("");
  document.querySelectorAll("[data-sc]").forEach(c=>c.setAttribute("aria-pressed",String(+c.dataset.sc===scen)));
}
function maggotCost(){const r=num("rend")/100,d=1000*r/D.freshToDry;return d?(num("limbah")+D.bsfInputPerTon)/d+num("kering"):0}
function calc2(){
  const mag=num("mag");$("magV").textContent=mag+"%";$("rendV").textContent=num("rend")+"%";
  const dedakPct=Math.max(0,80-mag),mc=maggotCost();
  const rows=[["Dedak "+dedakPct+"% × "+rp(num("dedak")),dedakPct/100*num("dedak")],["Maggot kering "+mag+"% × "+rp(mc),mag/100*mc],["Bahan lain 20% × "+rp(num("lain")),.2*num("lain")],["Susut dan produk gagal 5%",.05*(dedakPct/100*num("dedak")+mag/100*mc+.2*num("lain"))],["Giling, kemas, antar",D.processCost]];
  const cost=rows.reduce((a,x)=>a+x[1],0),margin=num("hjual")-cost;
  $("rows").innerHTML=rows.map(x=>"<tr><td>"+x[0]+"</td><td>"+rp(x[1])+"</td></tr>").join("")+
    "<tr class='total'><td>Biaya pokok bahan dan proses</td><td>"+rp(cost)+"</td></tr><tr><td>Harga jual</td><td>"+rp(num("hjual"))+"</td></tr>"+
    "<tr class='total'><td>Margin sebelum SDM, sewa, dan susut</td><td style='color:var(--"+(margin>=0?"good":"bad")+")'>"+rp(margin)+"</td></tr><tr><td>Pembanding: pelet pabrik</td><td>≈ "+rp(num("pabrik"))+"</td></tr>";
  $("mc").textContent=rp(mc)+"/kg";
  S.mc=mc;S.margin=margin;const ok=mc<=THRESH;
  $("gate").innerHTML="<span class='status "+(ok?"good":"bad")+"'>"+(ok?"Di bawah ambang ":"Di atas ambang ")+rp(THRESH)+"</span>";
  $("r2c").innerHTML="Kalau dijual langsung (eceran "+rp(D.maggotRetail)+"/kg), maggot "+mag+"% ini bernilai ≈ <strong>"+rp(mag/100*D.maggotRetail)+"</strong>. Harga grosir lebih rendah.";
}
function calc3(){
  const pok=num("pok"),r=num("rend")/100,mag=num("mag")/100;
  $("pokV").textContent=pok;
  const pelet=pok*D.pelletPerPokdakan,dry=pelet*mag+pok*5/22,limbah=r?dry*D.freshToDry/r:0,kas=limbah*D.kasgotPerWaste,hari=limbah/D.operatingDays;
  S.limbahTon=limbah;S.hari=hari;S.sppg=Math.round(hari/D.wastePerSppg);S.pok=pok;
  const f=(n,d=0)=>n.toLocaleString("id-ID",{maximumFractionDigits:d});
  const steps=[["Limbah organik",f(limbah)+" ton/th",f(hari,1)+" ton/hari, ±"+S.sppg+" SPPG"],["Maggot BSF",f(dry,1)+" ton kering",Math.ceil(hari)+" unit BSF"],["Pelet pendamping",f(pelet)+" ton/th","untuk "+pok+" pokdakan"],["Lele di kolam",pok+" pokdakan","FCR dicatat lewat WhatsApp"],["Warung dan SPPG","lele panen","pecel lele, menu MBG"]];
  $("loop").innerHTML=steps.map((s,i)=>"<li><svg class='il' viewBox='0 0 64 64' aria-hidden='true'><use href='#il-"+(i+1)+"'/></svg><h3>"+s[0]+"</h3><div class='n'>"+s[1]+"</div><div class='u'>"+s[2]+"</div></li>").join("");
  $("kas").innerHTML="Bonus: <strong>"+f(kas)+" ton kasgot</strong> per tahun untuk pupuk, harga belum pasti.";
}
function all(){calc1();calc2();calc3();renderLog()}
document.querySelectorAll("input").forEach(i=>i.addEventListener("input",all));
document.querySelectorAll("[data-sc]").forEach(c=>c.addEventListener("click",()=>{scen=+c.dataset.sc;all()}));
// Two tab lists (Aplikasi, Hitungan tim): each tab only toggles the panels of its own list.
const tabs=[...document.querySelectorAll(".tab[role=tab]")];
const sib=t=>[...t.parentElement.querySelectorAll(".tab[role=tab]")];
function show(t){sib(t).forEach(x=>{const on=x===t;x.setAttribute("aria-selected",on);x.tabIndex=on?0:-1;$(x.getAttribute("aria-controls")).hidden=!on})}
tabs.forEach(t=>{t.addEventListener("click",()=>show(t));t.addEventListener("keydown",e=>{if(e.key==="ArrowRight"||e.key==="ArrowLeft"){const v=sib(t),j=v.indexOf(t),n=v[(j+(e.key==="ArrowRight"?1:v.length-1))%v.length];n.focus();show(n)}})});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let sampleFn=null,coll=null,pending=null;const entries=[];
// Team number: the field in Pembukuan wins, else js/data.js. Without a number wa.me lets the user pick a contact.
const waNum=()=>($("wa").value||D.waNumber||"").replace(/\D/g,"");
const waLink=t=>"https://wa.me/"+waNum()+"?text="+encodeURIComponent(t);
function updateWA(){
  const nm=$("nama").value.trim(),who=nm&&nm!=="Pokdakan Contoh"?"kami dari "+nm:"kami pembudidaya lele";
  $("waUji").href=waLink("Halo Sirkule, "+who+" ingin ikut uji kolam gratis pelet pendamping.");
  $("waHero").href=$("waUji").href;$("waLacak").href=$("waUji").href;
  $("waMitra").href=waLink("Halo Sirkule, saya tertarik bermitra (pemasok limbah, pokdakan, atau pendamping).");
  const rows=entries.filter(e=>(e.mitra||"")===$("nama").value.trim()).slice(0,5).map(e=>"Kolam "+e.kolam+": pakan "+e.pakan+" kg, ikan naik "+e.tambah+" kg, "+fx(e.fcr)+" kg pakan per kg ikan");
  $("waRekap").href=waLink("Rekap catatan kolam – "+$("nama").value+"\n"+(rows.join("\n")||"(belum ada catatan)"));
}
function bubble(t,who){const d=document.createElement("div");d.className="b "+who;d.textContent=t;const tm=document.createElement("span");tm.className="tm";tm.innerHTML=new Date().toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"}).replace(".",":")+(who==="me"?'<svg class="tk" viewBox="0 0 16 11" width="16" height="11"><path d="M1 6l3 3 6-8M6 9l1 .5 7-9" fill="none" stroke="#53BDEB" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>':"");d.appendChild(tm);$("chat").appendChild(d);$("chat").scrollTop=1e9;return d}
const dt=t=>new Date(t).toLocaleString("id-ID",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
function renderLog(){
  const me=$("nama").value.trim(),mine=entries.filter(e=>(e.mitra||"")===me),nm=e=>esc(e.mitra||"–")+(e.contoh?" (contoh)":"");
  $("log").innerHTML=mine.slice(0,8).map(e=>"<tr><td>"+esc(e.kolam)+"</td><td>"+fx(+e.pakan,0)+"</td><td>"+fx(+e.tambah,0)+"</td><td>"+fx(+e.fcr)+"</td><td>"+rp(+e.biaya)+"</td></tr>").join("")||"<tr><td colspan='5'>Belum ada catatan untuk "+esc(me||"mitra ini")+".</td></tr>";
  $("ledger").innerHTML=entries.map(e=>"<tr><td>"+dt(e.t)+"</td><td>"+nm(e)+"</td><td>"+esc(e.kolam)+"</td><td>"+fx(+e.pakan,0)+"</td><td>"+fx(+e.tambah,0)+"</td><td>"+fx(+e.fcr)+"</td><td>"+rp(+e.biaya)+"</td></tr>").join("")||"<tr><td colspan='7'>Belum ada catatan. Kirim dari Aplikasi > Catat kolam, atau muat data contoh.</td></tr>";
  const by={};entries.forEach(e=>{const m=nm(e),v=by[m]||(by[m]={n:0,p:0,k:0});v.n++;v.p+=+e.pakan;v.k+=+e.tambah});
  $("sum").innerHTML=Object.entries(by).map(([m,v])=>{const f=v.p/v.k,sel=S.bk-f*S.ransum;return "<tr><td>"+m+"</td><td>"+v.n+"</td><td>"+fx(f)+"</td><td style='color:var(--"+(sel>=0?"good":"bad")+")'>"+(sel>=0?"Hemat ":"Rugi ")+rp(Math.abs(sel))+"</td></tr>"}).join("")||"<tr><td colspan='4'>Belum ada data.</td></tr>";
  updateWA();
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
  const mati=t.match(/mati\D{0,8}(\d+)/i),pk=t.match(/pakan\D{0,14}(\d+[.,]?\d*)/i);
  if(!localParse(t)&&(mati||pk)){
    const k=t.match(/kolam\s+(\S+)/i);
    pending={harian:true,kolam:(k?k[1]:"-").slice(0,20),pakan:pk?parseFloat(pk[1].replace(",",".")):0,mati:mati?+mati[1]:0};
    wait.textContent="Catatan harian kolam "+pending.kolam+": pakan "+fx(pending.pakan,0)+" kg, mati "+pending.mati+" ekor.\nBenar? Balas YA.";return;
  }
  if(sampleFn){try{p=await sampleFn.json("Ekstrak data dari pesan pembudidaya lele (bahasa Indonesia, boleh informal). Balas hanya JSON: {\"kolam\":string,\"pakan_kg\":number,\"tambah_kg\":number}. pakan_kg = total pakan yang diberikan, tambah_kg = pertambahan bobot ikan dalam kg. Isi null bila tidak ada. Pesan: "+t)}catch(e){p=null}}
  if(!p||!(Number(p.pakan_kg)>0&&Number(p.tambah_kg)>0))p=localParse(t);
  if(!p){wait.textContent="Belum terbaca. Tulis seperti: kolam A pakan 120 kg ikan naik 100 kg";return}
  const pakan=Number(p.pakan_kg),tambah=Number(p.tambah_kg);
  pending={kolam:String(p.kolam||"-").slice(0,20),pakan,tambah,raw:t};
  wait.textContent="Kolam "+pending.kolam+": pakan "+fx(pakan,0)+" kg, ikan naik "+fx(tambah,0)+" kg.\nBenar? Balas YA untuk mencatat, atau kirim ulang yang benar.";
}
function commit(){
  const q=pending;pending=null;
  if(q.harian){
    document.dispatchEvent(new CustomEvent("sirkule:harian",{detail:{t:Date.now(),mitra:$("nama").value.trim()||"Tanpa nama",kolam:q.kolam,pakan:q.pakan,mati:q.mati}}));
    bubble("Tercatat. Lihat ringkasannya di tab Rapor Kolam.","bot");return;
  }
  const fcr=q.pakan/q.tambah,biaya=fcr*S.ransum,sel=S.bk-biaya;
  const e={t:Date.now(),mitra:$("nama").value.trim()||"Tanpa nama",kolam:q.kolam,pakan:q.pakan,tambah:q.tambah,fcr,biaya,raw:q.raw};
  entries.unshift(e);if(coll){coll.doc("log_"+e.t).set(e).catch(()=>{})}
  bubble("Tercatat. Kolam "+e.kolam+": "+fx(fcr)+" kg pakan untuk 1 kg ikan.\nBiaya pakan "+rp(biaya)+" per kg ikan, "+(sel>=0?"hemat ":"rugi ")+rp(Math.abs(sel))+" dibanding pakan pabrik saja.","bot");
  renderLog();document.dispatchEvent(new Event("sirkule:catat"));
}
function ctx(){return "Pelet pendamping menggantikan "+num("porsi")+"% ransum. Harga pabrik "+rp(num("pabrik"))+"/kg, pendamping "+rp(num("pend"))+"/kg. FCR kontrol "+S.fk+", FCR uji "+S.fu+". Hasil: "+(S.sel>=0?"hemat ":"rugi ")+rp(Math.abs(S.sel))+" per kg ikan ("+pc(Math.abs(S.p))+"). Biaya maggot kering "+rp(S.mc)+"/kg (ambang "+rp(THRESH)+"). Margin pelet "+rp(S.margin)+"/kg. Rendemen larva "+num("rend")+"%. Tahap: A maggot, kasgot, layanan limbah; B pelet pendamping 25%; C pelet penuh hanya bila biaya maggot di bawah ambang. Gerbang pembuktian: minggu 6 biaya maggot ≤ Rp9.400/kg; minggu 10 hasil lab dan izin; minggu 16 FCR ≥ kontrol dengan biaya per kg ikan lebih rendah."}

// Prepared answers (used when no AI runtime is available, e.g. on Vercel). Numbers are live.
const F=D.finance;
const FAQ={
  hemat:()=>{const drop=num("porsi")/100*(num("pabrik")-num("pend"))/num("pabrik")*100;
    return "Selisih harga pelet ("+rp(num("pend"))+" vs "+rp(num("pabrik"))+") hanya berlaku di "+num("porsi")+"% ransum, jadi harga ransum cuma turun "+pc(drop)+". Hasil akhirnya ditentukan FCR: dengan FCR uji "+fx(S.fu)+" vs kontrol "+fx(S.fk)+", hasilnya "+(S.sel>=0?"hemat ":"rugi ")+rp(Math.abs(S.sel))+" per kg ikan.\n\nKe pokdakan: jangan janjikan angka hemat. Tawarkan uji kolam gratis berdampingan dengan kolam kontrol, catat pakan dan bobot lewat WhatsApp, lalu yang dijanjikan hanya hasil kolam mereka sendiri."},
  beda:()=>"Sirkule bukan pengganti pelet pabrik, tapi pendamping sekitar "+num("porsi")+"% ransum. Bedanya: (1) protein dari tepung maggot BSF hasil limbah dapur, energi dari dedak lokal; (2) harga "+rp(num("pend"))+"/kg vs "+rp(num("pabrik"))+"/kg; (3) setiap karung punya QR batch yang bisa dilacak sampai sumber limbahnya; (4) pembeli dapat pencatatan FCR lewat WhatsApp, jadi manfaatnya terukur di kolam sendiri.\n\nYang belum terbukti: mutu nutrisi (menunggu uji lab proksimat) dan FCR di kolam nyata.",
  tahapc:()=>{const ok=S.mc<=THRESH;return "Biaya maggot kering sekarang "+rp(S.mc)+"/kg, "+(ok?"di bawah":"di atas")+" ambang "+rp(THRESH)+"/kg. "+(ok?"Dari sisi biaya Tahap C mulai masuk akal, tapi tetap menunggu hasil lab (terutama kadar lemak maggot) dan FCR kolam uji yang sama atau lebih baik dari kontrol.":"Jadi Tahap C belum layak. Tuas yang bisa diuji: rendemen larva lebih tinggi (sekarang "+num("rend")+"%), biaya ambil limbah lebih rendah, atau pengeringan lebih murah.")+"\n\nUrutannya tetap A (maggot, kasgot, layanan limbah) → B (pelet pendamping) → C, dan tiap tahap harus lolos gerbang pembuktian dulu."},
  pasokan:()=>"Untuk "+S.pok+" pokdakan, model butuh ±"+fx(S.limbahTon,0)+" ton limbah per tahun atau ±"+fx(S.hari,1)+" ton per hari, setara ±"+S.sppg+" dapur SPPG.\n\nCara menjaganya: (1) lebih dari satu jenis sumber, yaitu dapur SPPG, pasar, dan bank sampah; (2) mulai kecil, satu unit BSF dan satu uji kolam, baru naik skala; (3) layanan ambil limbah gratis di tahap awal supaya mitra mau memilah; (4) setiap setoran dicatat dengan ID limbah sehingga kekurangan pasokan langsung terlihat.\n\nKandidat mitra di BMC belum dikonfirmasi, jadi surat minat dari minimal satu mitra limbah adalah target minggu ke-24.",
  layak:()=>"Menurut model keuangan: investasi awal "+rp(F.investment)+", balik modal ±"+F.paybackMonths+" bulan, IRR "+String(F.irr).replace(".",",")+"%, NPV "+rp(F.npv)+" pada diskonto "+F.discount+"%. Tahun 2027 masih rugi "+rp(Math.abs(F.netProfit[0]))+" karena penjualan "+F.pelletTon[0]+" ton masih di bawah titik impas ±"+F.bepTon2027+" ton.\n\nCatatan jujur: semua angka masih proyeksi dan paling peka terhadap harga jual, FCR, dan biaya bahan baku (61,3% pengeluaran 2029). Itu sebabnya ada gerbang pembuktian sebelum investasi besar.",
  risiko:()=>"Empat risiko utama: (1) mutu fisik pelet, mudah hancur atau tidak sesuai ukuran pelet pabrik; (2) mutu dedak, tengik atau banyak sekam; (3) pasokan dan keamanan maggot dari limbah dapur; (4) izin edar pakan.\n\nCara mengujinya dalam 24 minggu: minggu 6 biaya maggot kering ≤ "+rp(THRESH)+"/kg; minggu 10 hasil lab proksimat dan jalur izin jelas; minggu 16 FCR kolam uji sama atau lebih baik dari kontrol; minggu 24 minimal satu pokdakan membayar dan satu mitra limbah memberi surat minat. Gagal di satu gerbang berarti berhenti atau ganti arah."
};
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
document.querySelectorAll("[data-q]").forEach(c=>c.addEventListener("click",()=>{document.querySelectorAll("[data-faq]").forEach(x=>x.setAttribute("aria-pressed",String(x===c)));if(sampleFn){$("q").value=c.dataset.q;ask(c.dataset.q)}else{$("ans").textContent=FAQ[c.dataset.faq]()}}));
bubble("Halo! Kirim catatan kolam: jumlah pakan dan kenaikan bobot ikan.","bot");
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
  if(sampleFn){$("ask").disabled=false;$("askRow").hidden=false;$("ans").textContent="Pilih pertanyaan atau tulis sendiri. Asisten AI menjawab dengan angka yang sedang kamu atur."}
})();
const PAGES=["beranda","aplikasi","lacak","produk","bisnis"];
const ALIAS={hitung:"aplikasi",tentang:"beranda/tentang"};
let lastPage=null,crumb=null,crumbBack=null;
window.setCrumb=(label,page)=>{crumb={label,page,back:location.hash||"#beranda"}};
function route(){
  // Hash format: #page or #page/param (e.g. #lacak/FB-2701-03 from a batch QR code)
  let raw=decodeURIComponent((location.hash||"#beranda").slice(1));
  if(ALIAS[raw.split("/")[0]]){history.replaceState(null,"","#"+ALIAS[raw.split("/")[0]]);raw=ALIAS[raw.split("/")[0]]}
  const [hs,param]=raw.split("/"),pg=PAGES.includes(hs)?hs:"beranda";
  document.querySelectorAll("[data-page]").forEach(s=>{s.hidden=s.dataset.page!==pg});
  document.querySelectorAll(".nav button").forEach(b=>b.setAttribute("aria-current",b.dataset.go===pg?"page":"false"));
  document.dispatchEvent(new CustomEvent("sirkule:page",{detail:{page:pg,param:param||""}}));
  const anchor=param&&pg!=="lacak"&&document.getElementById(param);
  if(anchor)requestAnimationFrame(()=>anchor.scrollIntoView({block:"start"}));else if(pg!==lastPage)window.scrollTo(0,0);
  // Back link: shown only on the page a cross-page jump (BMC block, 3D hotspot) landed on.
  if(crumb&&crumb.page!==pg){$("crumbLabel").textContent=crumb.label;$("crumb").hidden=false;crumbBack=crumb.back;crumb=null}
  else if(pg!==lastPage||!crumbBack){$("crumb").hidden=true;crumbBack=null}
  lastPage=pg;
}
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>{location.hash="#"+b.dataset.go}));
// data-tab="n" opens tab tn on whichever page holds it (Aplikasi, or Hitungan tim in Bisnis).
document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.from)setCrumb(b.dataset.from,b.dataset.fromPage);const t=$("t"+b.dataset.tab),pg=t.closest("[data-page]").dataset.page;show(t);
  const h=pg==="bisnis"?"#bisnis/alat":"#"+pg;if(location.hash===h)t.scrollIntoView({block:"start"});else location.hash=h;t.focus({preventScroll:true})}));
$("crumbBack").addEventListener("click",()=>{const to=crumbBack;$("crumb").hidden=true;crumbBack=null;location.hash=to||"#beranda"});
window.addEventListener("hashchange",()=>{
  const next=decodeURIComponent(location.hash.slice(1)).split("/")[0];
  if(document.startViewTransition&&!RM.matches&&lastPage&&(ALIAS[next]||next||"beranda").split("/")[0]!==lastPage)document.startViewTransition(route);else route();
});
$("demo").addEventListener("click",()=>{const n=Date.now();[["Pokdakan Sinar Mina","A",120,100],["Pokdakan Sinar Mina","B",110,100],["Pokdakan Tirta Jaya","1",130,100],["Pokdakan Tirta Jaya","2",105,100],["Pokdakan Mina Subur","C",118,100]].forEach((x,i)=>{const fcr=x[2]/x[3];entries.push({t:n-i*864e5,mitra:x[0],kolam:x[1],pakan:x[2],tambah:x[3],fcr,biaya:fcr*S.ransum,contoh:true})});entries.sort((a,b)=>b.t-a.t);renderLog()});
$("copy").addEventListener("click",async()=>{const tsv="Waktu\tMitra\tKolam\tPakan kg\tNaik kg\tFCR\tRp per kg ikan\n"+entries.map(e=>[dt(e.t),e.mitra||"",e.kolam,e.pakan,e.tambah,fx(+e.fcr),Math.round(e.biaya)].join("\t")).join("\n");try{await navigator.clipboard.writeText(tsv);$("copy").textContent="Tersalin, tempel di spreadsheet"}catch(e){$("copy").textContent="Gagal menyalin"}setTimeout(()=>{$("copy").textContent="Salin ke spreadsheet"},2500)});
show($("t1"));show($("t2"));route();all();
// ---- Motion helpers: reveal lists once when they enter the view; pause the hero drift offscreen.
if(document.documentElement.classList.contains("anim")&&"IntersectionObserver" in window){
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.25});
  document.querySelectorAll(".steps,.sdg").forEach(el=>io.observe(el));
  const img=document.querySelector(".gh-img");
  new IntersectionObserver(es=>img.classList.toggle("paused",!es[0].isIntersecting)).observe(img);
}else document.querySelectorAll(".steps,.sdg").forEach(el=>el.classList.add("in"));
// Mobile: a small result bar follows the inputs while the full result card is off screen.
(()=>{const card=document.querySelector("#p1 .result"),bar=$("miniRes");if(!("IntersectionObserver" in window))return;
  bar.hidden=false;bar.classList.add("off");
  const upd=()=>{const r=card.getBoundingClientRect();bar.classList.toggle("off",!card.offsetParent||r.top<innerHeight-40)};
  new IntersectionObserver(upd).observe(card);addEventListener("scroll",upd,{passive:true});document.addEventListener("sirkule:page",()=>requestAnimationFrame(upd));document.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>requestAnimationFrame(upd)));
  bar.addEventListener("click",()=>card.scrollIntoView({behavior:RM.matches?"auto":"smooth",block:"start"}));
})();
// ---- 3D packaging: one renderer shared by the Beranda hero and the Produk page.
window.SIRKULE_QR_URL=location.href.split("#")[0]+"#lacak/"+D.batch.qrId;
let v3d=null,v3dFailed=false;
const HOT_ACTION={
  qr:()=>{setCrumb(lastPage==="produk"?"Produk":"Beranda",lastPage);location.hash="#lacak/"+D.batch.qrId},
  mix:()=>{setCrumb(lastPage==="produk"?"Produk":"Profil",lastPage);const t=$("t1");show(t);location.hash="#aplikasi"},
  pellet:()=>{if(lastPage==="produk")$("specStrip").scrollIntoView({behavior:"smooth",block:"center"});else{setCrumb("Beranda","beranda");location.hash="#produk"}}
};
function get3d(){
  if(v3d||v3dFailed||!window.Sirkule3D||!Sirkule3D.supported()){if(!v3d){v3dFailed=true;$("ph3d").textContent="Perangkat ini tidak mendukung tampilan 3D. Lihat foto prototipe di bawah."}return Promise.resolve(v3d)}
  return Sirkule3D.load().then(api=>{v3d=api;return api}).catch(()=>{v3dFailed=true;$("ph3d").textContent="Tampilan 3D gagal dimuat. Lihat foto prototipe di bawah.";return null});
}
function setPressed(sel,fn){document.querySelectorAll(sel).forEach(b=>b.setAttribute("aria-pressed",String(fn(b))))}
let prodMode="foto";
function show3d(page){
  if(!(page==="produk"&&prodMode==="3d"))return;
  get3d().then(api=>{
    if(!api)return;
    if(page==="beranda"){
      $("heroStage").classList.add("has3d");
      api.attach($("hero3d"),{view:"all",auto:true,offset:[-4,-8],hotspots:true,onHotspot:id=>HOT_ACTION[id]()});
    }else{
      $("ph3d").hidden=true;
      api.attach($("prod3d"),{view:"all",auto:false,zoom:true,hotspots:true,onHotspot:id=>HOT_ACTION[id](),
        onView:(v,o)=>{$("spec3d").innerHTML="<h3>"+o.h+"</h3>"+o.b+"<p class='note'>[A] = asumsi yang perlu dikonfirmasi. Klik titik biru di model untuk membuka fitur terkait.</p>";setPressed("#v3d button",b=>b.dataset.v===v);setPressed("#back3d",()=>false);setPressed("#auto3d",()=>false)}});
    }
  });
}
document.addEventListener("sirkule:page",e=>show3d(e.detail.page));
$("v3d").addEventListener("click",e=>{const v=e.target.closest("[data-v]");if(v&&v3d)v3d.setView(v.dataset.v)});
$("auto3d").addEventListener("click",()=>{if(!v3d)return;const on=$("auto3d").getAttribute("aria-pressed")!=="true";v3d.setAuto(on);setPressed("#auto3d",()=>on)});
$("back3d").addEventListener("click",()=>{if(!v3d)return;const on=$("back3d").getAttribute("aria-pressed")!=="true";v3d.setBack(on);setPressed("#back3d",()=>on);setPressed("#auto3d",()=>false)});
$("full3d").addEventListener("click",()=>{const el=$("prod3d");if(document.fullscreenElement)document.exitFullscreen();else if(el.requestFullscreen)el.requestFullscreen().catch(()=>{})});
document.addEventListener("fullscreenchange",()=>window.dispatchEvent(new Event("resize")));
// ---- Produk: photo viewer (default, instant) + 3D mode on demand.
const PHOTOS=[
  ["set-kemasan","Karung 25 kg, pouch 1 kg, dan pelet","Satu set kemasan: karung, pouch, dan semangkuk pelet"],
  ["karung-depan","Karung 25 kg, sisi depan","Karung anyaman 25 kg, sisi depan"],
  ["karung-depan-belakang","Karung 25 kg, depan dan belakang","Karung 25 kg, sisi depan dan sisi belakang"],
  ["karung-belakang","Cara pakai dan jaminan mutu","Sisi belakang karung berisi cara pakai dan komposisi"],
  ["pouch","Pouch 1 kg untuk sampel uji","Pouch 1 kg berdiri"],
  ["pelet-mangkuk","Butir pelet Ø 3 mm","Mangkuk berisi pelet dengan satu butir diperbesar"],
  ["pelet-tumpukan","Pelet pendamping","Tumpukan pelet berwarna cokelat"],
  ["pelet-melayang","Pelet dari dedak dan tepung maggot","Butir pelet melayang"],
  ["pelet-percikan","Harus tetap utuh di air","Pelet jatuh ke air dan memercik"],
  ["pelet-gelombang","Pelet di dalam air","Pelet terbawa gelombang air"],
  ["pelet-gelombang-putih","Pelet di dalam air","Pelet terbawa gelombang air, latar putih"]
];
let pv=0;
$("pvThumbs").innerHTML=PHOTOS.map((p,i)=>"<button type='button' class='pv-t' data-pv='"+i+"' aria-label='"+p[1]+"'><img src='assets/produk/"+p[0]+"-k.jpg' alt='' loading='lazy' width='240' height='150'></button>").join("");
function showPhoto(i){
  pv=(i+PHOTOS.length)%PHOTOS.length;const p=PHOTOS[pv];
  $("pvImg").src="assets/produk/"+p[0]+".jpg";$("pvImg").alt=p[2];
  $("pvCap").textContent=p[1]+" · "+(pv+1)+"/"+PHOTOS.length;
  document.querySelectorAll(".pv-t").forEach((b,k)=>b.setAttribute("aria-current",String(k===pv)));
  const t=document.querySelector(".pv-t[aria-current='true']");if(t&&!$("fotoPane").hidden)t.scrollIntoView({block:"nearest",inline:"nearest"});
}
$("pvThumbs").addEventListener("click",e=>{const b=e.target.closest("[data-pv]");if(b)showPhoto(+b.dataset.pv)});
$("pvPrev").addEventListener("click",()=>showPhoto(pv-1));
$("pvNext").addEventListener("click",()=>showPhoto(pv+1));
$("fotoPane").addEventListener("keydown",e=>{if(e.key==="ArrowLeft")showPhoto(pv-1);else if(e.key==="ArrowRight")showPhoto(pv+1)});
let sx=null;$("pvImg").addEventListener("pointerdown",e=>{sx=e.clientX});
$("pvImg").addEventListener("pointerup",e=>{if(sx!==null&&Math.abs(e.clientX-sx)>40)showPhoto(pv+(e.clientX<sx?1:-1));sx=null});
showPhoto(0);
function setMode(m){
  prodMode=m;setPressed("#pmode button",b=>b.dataset.mode===m);
  $("fotoPane").hidden=m!=="foto";$("pane3d").hidden=m!=="3d";
  if(m==="3d")show3d("produk");
}
$("pmode").addEventListener("click",e=>{const b=e.target.closest("[data-mode]");if(b)setMode(b.dataset.mode)});
// The first route() already ran above, before these listeners existed: start the 3D view now.
show3d(lastPage);
