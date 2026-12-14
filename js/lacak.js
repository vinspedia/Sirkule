// Batch traceability demo. All records are fictional demo data (one consistent batch),
// following the chain Waste -> BSF -> Feed batch -> Distribution -> Feeding log -> Harvest.
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const f0=n=>n.toLocaleString("id-ID",{maximumFractionDigits:0});
const f2=n=>n.toLocaleString("id-ID",{minimumFractionDigits:2,maximumFractionDigits:2});
const rp=n=>"Rp"+f0(Math.round(n));

// Demo numbers are derived from the same assumptions as the Aplikasi tab:
// larva yield 12% of waste, 3 kg fresh larva = 1 kg dried, 30% maggot in pellet, 25% ration replaced.
const D=window.SIRKULE,I=D.inputs,B=D.batch,MIX=I.porsi/100;
const WASTE=B.waste,LARVA=WASTE*I.rend/100,DRY=LARVA/D.freshToDry,KASGOT=WASTE*D.kasgotPerWaste,PELLET=DRY/(I.mag/100);
const SENT=B.sentKg,RATION=SENT/MIX,FACTORY=RATION-SENT,GAIN=B.gainKg,FCR=RATION/GAIN;
const P_FACTORY=I.pabrik,P_SIRKULE=I.pend,FCR_CTRL=I.pakan/I.panen;
const COST_TEST=FCR*((1-MIX)*P_FACTORY+MIX*P_SIRKULE),COST_CTRL=FCR_CTRL*P_FACTORY;

// pub:true = safe to show on the public QR page; other fields are internal (team view only).
const CHAIN=[
 {id:"WST-270104-01",stage:"Limbah organik",il:1,date:"4 Jan 2027",status:"ok",by:"Petugas jemput limbah",
  rows:[["Jenis","Sisa sayur dan nasi dapur, sudah dipilah dari plastik",1],["Asal","Dapur SPPG, Dramaga, Kabupaten Bogor",1],["Pemasok","SPPG Contoh (nama mitra disembunyikan di QR)",0],["Berat timbang",f0(WASTE)+" kg",1],["Biaya ambil","Rp0 (layanan limbah gratis tahap awal)",0]]},
 {id:"BSF-2701-A",stage:"Pengolahan BSF",il:2,date:"5–18 Jan 2027",status:"ok",by:"Operator unit BSF",from:"WST-270104-01",
  rows:[["Metode","Biopond larva BSF, 14 hari",1],["Larva segar dipanen",f0(LARVA)+" kg (rendemen "+I.rend.toLocaleString("id-ID")+"%)",1],["Maggot kering",f0(DRY)+" kg ("+D.freshToDry+" kg segar → 1 kg kering)",1],["Kasgot (pupuk)",f0(KASGOT)+" kg",1],["Unit dan rak","Biopond 2, rak 1–4",0]]},
 {id:"FB-2701-03",stage:"Produksi pelet",il:3,date:"21 Jan 2027",status:"wait",by:"Tim produksi",from:"BSF-2701-A",
  rows:[["Formulasi","Dedak "+(80-I.mag)+"% · tepung maggot "+I.mag+"% · bahan lain 20%",1],["Hasil produksi",f0(PELLET)+" kg pelet pendamping, Ø 3 mm",1],["Uji fisik internal","Bentuk utuh setelah 10 menit di air",1],["Uji lab proksimat","Sampel dikirim, hasil belum keluar",1],["Mesin","Pencetak pelet #1, pengering #2",0]]},
 {id:"DST-2701-07",stage:"Distribusi",il:5,date:"23 Jan 2027",status:"ok",by:"Kurir tim",from:"FB-2701-03",
  rows:[["Kemasan",(SENT/25)+" karung 25 kg + 10 pouch 1 kg",1],["Tujuan","Pokdakan mitra, Kabupaten Bogor",1],["Penerima","Ketua Pokdakan Contoh A",0],["Bukti terima","Foto tanda terima di WhatsApp",0]]},
 {id:"FEED-PKA-A",stage:"Pemakaian di kolam",il:4,date:"24 Jan – 27 Mar 2027",status:"ok",by:"Mitra pokdakan (lewat WhatsApp)",from:"DST-2701-07",
  rows:[["Kolam","Kolam terpal A",1],["Pelet Sirkule dipakai",f0(SENT)+" kg ("+I.porsi+"% pakan)",1],["Pelet pabrik",f0(FACTORY)+" kg ("+(100-I.porsi)+"% pakan)",1],["Catatan masuk","9 pesan, tiap pesan dikonfirmasi mitra dengan YA",0]]},
 {id:"HRV-PKA-A-2703",stage:"Panen",il:6,date:"28 Mar 2027",status:"wait",by:"Mitra pokdakan, diverifikasi tim",from:"FEED-PKA-A",
  rows:[["Pertambahan bobot",f0(GAIN)+" kg ikan",1],["Pakan per kg ikan",f2(FCR)+" kg (pakan pabrik saja "+f2(FCR_CTRL)+" kg)",1],["Biaya pakan per kg ikan",rp(COST_TEST)+" vs pakan pabrik saja "+rp(COST_CTRL),1],["Pembeli","Warung pecel lele dan dapur SPPG",1],["Verifikasi","Menunggu timbang ulang oleh tim",0]]}
];
const BY_ID={};CHAIN.forEach((s,i)=>BY_ID[s.id]=i);
const QR_ID=B.qrId;
let view="pub";

function stageHtml(s){
  const rows=s.rows.filter(r=>view==="tim"||r[2]);
  const st=s.status==="ok"?"<span class='tst ok'>Terverifikasi</span>":"<span class='tst wait'>Menunggu verifikasi</span>";
  return "<li class='tstep' id='st-"+s.id+"'><svg class='il' viewBox='0 0 64 64' aria-hidden='true'><use href='#il-"+s.il+"'/></svg><div class='tbody'>"+
    "<div class='thead'><h3>"+esc(s.stage)+"</h3>"+st+"</div>"+
    "<div class='tmeta'><code>"+esc(s.id)+"</code><span>"+esc(s.date)+"</span>"+(s.from?"<span>dari <a href='#lacak/"+esc(s.from)+"'>"+esc(s.from)+"</a></span>":"")+"</div>"+
    "<table><tbody>"+rows.map(r=>"<tr><th scope='row'>"+esc(r[0])+"</th><td>"+esc(r[1])+"</td></tr>").join("")+"</tbody></table>"+
    (view==="tim"?"<p class='tby'>Dicatat oleh: "+esc(s.by)+"</p>":"")+"</div></li>";
}
function render(focusId,scroll){
  $("trace").innerHTML=CHAIN.map(stageHtml).join("");
  $("tImpact").innerHTML=[
    [f0(WASTE)+" kg","limbah dapur tidak masuk TPA"],
    [f0(PELLET)+" kg","pelet dari batch ini"],
    [f0(KASGOT)+" kg","kasgot untuk pupuk"],
    [f2(FCR),"kg pakan per kg ikan (pakan pabrik saja "+f2(FCR_CTRL)+")"]
  ].map(x=>"<div><b>"+x[0]+"</b><span>"+x[1]+"</span></div>").join("");
  document.querySelectorAll("[data-tview]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tview===view)));
  if(focusId&&BY_ID[focusId]!=null){
    const el=$("st-"+focusId);el.classList.add("hit");
    if(scroll!==false)requestAnimationFrame(()=>el.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"}));
  }
}
function lookup(raw,scroll){
  const id=String(raw||"").trim().toUpperCase();
  if(!id){$("tMsg").textContent="";render();return}
  if(BY_ID[id]==null){$("tMsg").textContent="ID "+id+" tidak ditemukan. Coba salah satu ID contoh di bawah.";render();return}
  $("tMsg").textContent="Menampilkan rantai lengkap untuk "+id+".";
  render(id,scroll);
}
// Plain-language summary for someone who just scanned the sack.
function summary(){
  const w=CHAIN[0],f=CHAIN[2];
  $("tSumH").textContent="Pelet batch "+QR_ID+" berasal dari sisa dapur di Bogor";
  $("tSumP").textContent="Dibuat "+f.date+" dari "+f0(WASTE)+" kg sisa makanan dapur SPPG di Kabupaten Bogor yang diolah larva BSF menjadi tepung maggot. Uji fisik lolos, uji lab gizi masih menunggu hasil. Di kolam mitra, 1 kg ikan butuh "+f2(FCR)+" kg pakan (pakan pabrik saja "+f2(FCR_CTRL)+" kg).";
}
function qr(){
  const box=$("tQr");if(!box||box.dataset.done)return;box.dataset.done="1";
  const url=location.href.split("#")[0]+"#lacak/"+QR_ID;
  if(window.QRCode){try{new QRCode(box,{text:url,width:148,height:148,colorDark:"#132C68",colorLight:"#ffffff",correctLevel:QRCode.CorrectLevel.M});return}catch(e){}}
  box.textContent="QR tidak bisa dibuat (library gagal dimuat). Tautan batch ada di bawah.";
}
document.addEventListener("sirkule:page",e=>{
  if(e.detail.page!=="lacak")return;
  qr();
  if(e.detail.param==="jalur"){if(!$("trace").innerHTML)render();requestAnimationFrame(()=>$("jalur").scrollIntoView({block:"start"}))}
  else if(e.detail.param){$("tId").value=e.detail.param;lookup(e.detail.param,e.detail.param.toUpperCase()!==QR_ID)}else if(!$("trace").innerHTML)render();
});
$("tForm").addEventListener("submit",e=>{e.preventDefault();location.hash="#lacak/"+encodeURIComponent($("tId").value.trim().toUpperCase())});
$("tIds").innerHTML=CHAIN.map(s=>"<button type='button' class='chip' data-tid='"+s.id+"'>"+s.id+"</button>").join("");
document.querySelectorAll("[data-tid]").forEach(b=>b.addEventListener("click",()=>{location.hash="#lacak/"+b.dataset.tid}));
document.querySelectorAll("[data-tview]").forEach(b=>b.addEventListener("click",()=>{view=b.dataset.tview;const id=$("tId").value.trim().toUpperCase();render(BY_ID[id]!=null?id:null)}));
summary();render();
})();
