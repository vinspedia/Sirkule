// Model bisnis page: the canvas text is static HTML (from the team's BMC poster);
// this file draws the money parts (cost donut, revenue mix, growth, feasibility) from js/data.js.
(function(){
const $=id=>document.getElementById(id);
const F=window.SIRKULE.finance;
const jt=n=>(n<0?"−":"")+"Rp"+Math.round(Math.abs(n)/1e6).toLocaleString("id-ID")+" jt";
const m=n=>"Rp"+(n/1e9).toLocaleString("id-ID",{maximumFractionDigits:2})+" M";
const pc=n=>n.toLocaleString("id-ID",{maximumFractionDigits:1})+"%";
const rp=n=>"Rp"+Math.round(n).toLocaleString("id-ID");
const Y=F.years.length-1;

// ---- Cost structure: donut + legend
$("costTot").textContent="Total "+F.years[Y]+": "+m(F.totalCost2029);
let acc=0;
$("donut").style.background="conic-gradient("+F.cost2029.map(c=>{const a=acc;acc+=c[1];return c[2]+" "+a+"% "+acc+"%"}).join(",")+")";
$("donut").setAttribute("aria-label","Komposisi biaya "+F.years[Y]+": "+F.cost2029.map(c=>c[0]+" "+pc(c[1])).join(", "));
$("dleg").innerHTML=F.cost2029.map(c=>"<li><i style='background:"+c[2]+"'></i><b>"+pc(c[1])+"</b><span>"+c[0]+(c[3]?"<small>"+c[3]+"</small>":"")+"</span></li>").join("");

// ---- Revenue: mix bar, streams, growth
$("revTot").textContent="Omzet "+F.years[Y]+": "+m(F.sales[Y]);
$("rbar").innerHTML=F.streams.map(s=>"<i style='flex:"+s.share+";background:"+s.color+"'>"+(s.share>=8?pc(s.share):"")+"</i>").join("");
$("rbar").setAttribute("aria-label","Komposisi omzet "+F.years[Y]+": "+F.streams.map(s=>s.name+" "+pc(s.share)).join(", "));
$("streams").innerHTML=F.streams.map(s=>"<li><i style='background:"+s.color+"'></i><b>"+s.name+"</b><span>"+s.calc+"</span><em>"+pc(s.share)+"</em></li>").join("");
const mx=Math.max(...F.sales),GC=["#F2B92B","#7DC242","#2F7FE0"];
$("grow").innerHTML=F.years.map((y,i)=>"<div><b>"+(F.sales[i]<1e9?jt(F.sales[i]):m(F.sales[i]))+"</b><i style='--h:"+(F.sales[i]/mx*100).toFixed(1)+"%;background:"+GC[i]+"'></i><span>"+y+"</span></div>").join("");
$("grow").setAttribute("aria-label","Omzet "+F.years.map((y,i)=>y+" "+m(F.sales[i])).join(", "));

// ---- Feasibility
$("kpi").innerHTML=[
  [F.paybackMonths+" bulan","perkiraan balik modal"],
  [pc(F.irr),"IRR (diskonto "+F.discount+"%)"],
  [jt(F.npv),"NPV"],
  ["Rp"+(F.capexStart/1e6).toLocaleString("id-ID",{maximumFractionDigits:1})+" jt","CAPEX awal, bertahap sampai "+jt(F.capexTotal)]
].map(x=>"<div><b>"+x[0]+"</b><span>"+x[1]+"</span></div>").join("");
const pm=Math.max(...F.netProfit.map(Math.abs));
$("yr").innerHTML=F.years.map((y,i)=>{const v=F.netProfit[i];return "<div><span>"+y+"</span><span class='t'><i"+(v<0?" class='neg'":"")+" style='width:"+(Math.abs(v)/pm*100).toFixed(1)+"%'></i></span><span class='v"+(v<0?" bad":"")+"'>"+jt(v)+"</span></div>"}).join("");
$("yr").setAttribute("aria-label","Laba bersih "+F.years.map((y,i)=>y+" "+jt(F.netProfit[i])).join(", "));
$("yrNote").textContent="Tahun "+F.years[0]+" masih rugi karena penjualan "+F.pelletTon[0]+" ton pelet di bawah titik impas ±"+F.bepTon2027+" ton.";
$("fund").innerHTML="Kebutuhan dana <b>"+m(F.funding)+"</b>: modal sendiri "+m(F.equity)+" dan pinjaman "+jt(F.loan)+" (bunga "+F.loanRate+"%, "+F.loanYears+" tahun).";
})();
