// Model bisnis page: interactive Business Model Canvas (each block points to the part of the
// site that demonstrates it) + financial summary, all numbers from js/data.js.
(function(){
const $=id=>document.getElementById(id);
const D=window.SIRKULE,F=D.finance,I=D.inputs;
const rp=n=>"Rp"+Math.round(n).toLocaleString("id-ID");
const jt=n=>(n<0?"−":"")+"Rp"+Math.round(Math.abs(n)/1e6).toLocaleString("id-ID")+" jt";
const m=n=>"Rp"+(n/1e9).toLocaleString("id-ID",{maximumFractionDigits:2})+" miliar";
const pc=n=>n.toLocaleString("id-ID",{maximumFractionDigits:1})+"%";

// status: demo = shown working in this site (simulated data); asumsi = still needs field validation
// go: {page} | {tab} (Aplikasi tab) | {scroll} (element id on this page)
const BMC=[
 {k:"kp",t:"Key Partners",id:"Mitra kunci",status:"asumsi",items:["SPPG, pasar, bank sampah","Penggilingan padi (dedak)","Lab uji pakan"],proof:"Kandidat mitra.",go:{scroll:"gerbang"},cta:"Target pembuktian"},
 {k:"ka",t:"Key Activities",id:"Aktivitas kunci",status:"demo",items:["Olah limbah menjadi maggot","Produksi dan uji pelet","Pencatatan batch + QR"],proof:"Alur batch dirancang dapat ditelusuri.",go:{page:"lacak/"+D.batch.qrId},cta:"Buka Lacak"},
 {k:"kr",t:"Key Resources",id:"Sumber daya kunci",status:"asumsi",items:[F.bsfUnits+" unit BSF ("+jt(F.bsfInvest)+")","Mesin pelet dan pengering ("+jt(F.machineInvest)+")","Sistem batch + QR"],proof:"Investasi awal "+jt(F.investment)+".",go:{scroll:"keuangan"},cta:"Lihat investasi"},
 {k:"vp",t:"Value Propositions",id:"Proposisi nilai",status:"demo",items:[rp(I.pend)+" vs pakan komersial "+rp(I.pabrik)+" per kg","Efisiensi dibuktikan di kolam sendiri","Asal pelet dapat ditelusuri"],proof:"Dapat dicoba di aplikasi.",go:{tab:1},cta:"Hitung efisiensi"},
 {k:"cr",t:"Customer Relationships",id:"Hubungan pelanggan",status:"demo",items:["Uji kolam gratis","Catatan lewat Telegram","Langganan bulanan"],proof:"Bot Telegram Kang Sule.",go:{tab:4},cta:"Coba catatan"},
 {k:"ch",t:"Channels",id:"Saluran",status:"demo",items:["Jual langsung ke pokdakan","Bot Telegram","Pouch 1 kg di toko pakan"],proof:"Kemasan 3D dengan QR.",go:{page:"produk"},cta:"Lihat kemasan"},
 {k:"cs",t:"Customer Segments",id:"Segmen pelanggan",status:"asumsi",items:["Pokdakan lele Bogor","Pemasok limbah organik","Pembeli maggot dan kasgot"],proof:"Sasaran pelanggan pertama.",go:{tab:3},cta:"Lihat skala"},
 {k:"cost",t:"Cost Structure",id:"Struktur biaya",status:"asumsi",items:F.cost2029.slice(0,3).map(c=>c[0]+" "+pc(c[1])),proof:"Pengeluaran "+F.years[2]+".",go:{scroll:"keuangan"},cta:"Rincian biaya"},
 {k:"rev",t:"Revenue Streams",id:"Arus pendapatan",status:"asumsi",items:["Pelet "+pc(F.pelletShare2029)+" ("+F.years[2]+")","Maggot kering dan kasgot","Layanan limbah "+rp(F.wasteServicePrice2027)+"/ton"],proof:"Layanan limbah belum teruji.",go:{scroll:"keuangan"},cta:"Lihat proyeksi"}
];
const ST={demo:["Bisa dicoba","demo"],asumsi:["Perlu validasi","asm"]};

function block(b){
  const go=b.go.page?' data-bgo="'+b.go.page+'"':b.go.tab?' data-tab="'+b.go.tab+'" data-from="Model bisnis" data-from-page="bisnis"':' data-bscroll="'+b.go.scroll+'"';
  return '<article class="bmc-b bmc-'+b.k+'"><header><h3>'+b.id+'</h3><small>'+b.t+'</small></header>'+
    '<ul>'+b.items.map(x=>"<li>"+x+"</li>").join("")+'</ul>'+
    '<p class="bmc-p"><span class="bst '+ST[b.status][1]+'">'+ST[b.status][0]+'</span> '+b.proof+'</p>'+
    '<button type="button" class="bmc-go"'+go+'>'+b.cta+' <svg class="ic" aria-hidden="true"><use href="#i-chev"/></svg></button></article>';
}
$("bmc").innerHTML=BMC.map(block).join("");
const nDemo=BMC.filter(b=>b.status==="demo").length;
$("bmcSum").textContent=nDemo+" dari 9 blok bisa dicoba langsung di web ini.";
document.querySelectorAll("[data-bgo]").forEach(b=>b.addEventListener("click",()=>{if(window.setCrumb)setCrumb("Model bisnis","bisnis");location.hash="#"+b.dataset.bgo}));
document.querySelectorAll("[data-bscroll]").forEach(b=>b.addEventListener("click",()=>$(b.dataset.bscroll).scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})));

// ---- financial summary
$("kpi").innerHTML=[
  [jt(F.investment),"investasi awal (mesin, unit BSF, izin)"],
  [F.paybackMonths+" bulan","perkiraan balik modal ("+String(F.paybackYears).replace(".",",")+" tahun)"],
  [pc(F.irr),"IRR, di atas tingkat diskonto "+F.discount+"%"],
  [jt(F.npv),"NPV pada tingkat diskonto "+F.discount+"%"]
].map(x=>"<div><b>"+x[0]+"</b><span>"+x[1]+"</span></div>").join("");
const mx=Math.max(...F.netProfit.map(Math.abs));
$("yr").innerHTML=F.years.map((y,i)=>{const v=F.netProfit[i];return "<div><span>"+y+"</span><span class='t'><i"+(v<0?" class='neg'":"")+" style='width:"+(Math.abs(v)/mx*100).toFixed(1)+"%'></i></span><span class='v"+(v<0?" bad":"")+"'>"+jt(v)+"</span></div>"}).join("");
$("yr").setAttribute("aria-label","Laba bersih "+F.years.map((y,i)=>y+" "+jt(F.netProfit[i])).join(", "));
$("yrNote").textContent="Penjualan naik dari "+jt(F.sales[0])+" ("+F.pelletTon[0]+" ton pelet) ke "+m(F.sales[2])+" ("+F.pelletTon[2]+" ton). Tahun "+F.years[0]+" masih di bawah titik impas: perlu ±"+F.bepTon2027+" ton pelet, sementara target "+F.pelletTon[0]+" ton.";
$("revH").textContent="Pendapatan "+F.years[2]+" ≈ "+m(F.sales[2]);
const ps=F.pelletShare2029,os=+(100-ps).toFixed(1);
$("revBar").innerHTML="<i style='width:"+ps+"%;background:var(--pond)'></i><i style='width:"+os+"%;background:var(--sun)'></i>";
$("revBar").setAttribute("aria-label","Pelet "+pc(ps)+", produk lain "+pc(os));
$("revLeg").innerHTML="<li><b style='background:var(--pond)'></b>Pelet pendamping "+pc(ps)+": "+F.pelletTon[2]+" ton × "+rp(F.pelletPrice[2])+"/kg</li><li><b style='background:var(--sun)'></b>Maggot kering, kasgot, layanan limbah "+pc(os)+"</li>";
$("revNote").textContent="Harga "+F.years[2]+": maggot kering "+rp(F.prices2029.maggot)+"/kg, kasgot "+rp(F.prices2029.kasgot)+"/kg, layanan limbah "+rp(F.prices2029.wasteService)+"/ton (naik 5% per tahun).";
$("costH").textContent="Pengeluaran "+F.years[2]+" ≈ "+m(F.totalCost2029);
$("costBars").innerHTML=F.cost2029.map(c=>"<div class='hb'><span>"+c[0]+"</span><span class='t'><i style='width:"+c[1]+"%'></i></span><span>"+pc(c[1])+"</span></div>").join("");
$("fund").innerHTML="Kebutuhan dana <b>"+m(F.funding)+"</b>: modal sendiri "+m(F.equity)+" dan pinjaman "+jt(F.loan)+" (bunga "+F.loanRate+"%, "+F.loanYears+" tahun). Investasi alat terbesar ada di "+F.bsfUnits+" unit BSF ("+jt(F.bsfInvest)+") dan mesin pelet, penepung, serta pengering ("+jt(F.machineInvest)+").";
})();
