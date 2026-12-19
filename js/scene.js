// Beranda: ilustrasi pemandangan (SVG buatan sendiri), paralaks ringan, dan angka bergulir.
(()=>{
const svg=(vb,body,attr="")=>`<svg viewBox="${vb}" ${attr} xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
// Acak berbenih supaya pemandangan selalu sama.
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const el=(cls,html,depth)=>`<div class="fv-el ${cls}"${depth?` style="--d:${depth}"`:""}>${html}</div>`;

const cloud=svg("0 0 200 70",`<path d="M14 62c-18 0-16-26 6-24 0-18 30-26 42-10 8-30 62-30 68 4 16-12 40-2 34 14 34-4 40 16 14 16z" fill="#fff"/>`);
const txt=(x,y,t,size,fill)=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="${size}" fill="${fill}">${t}</text>`;
// Ikan lele: kepala gepeng, kumis, sirip panjang. Menghadap kiri.
const lele=(cls="",c="#3B4657")=>`<g class="${cls}"><path d="M0 2C2-14 30-18 56-10 80-4 96-2 108-4l18-13c-4 12-4 20 0 32l-18-11C92 10 80 14 56 17 28 22 2 18 0 2z" fill="${c}"/><path d="M14 11q26 12 72-3-30 4-72 3z" fill="#E9DFC8"/><path d="M40-13q34-10 66 8-34-4-66-8z" fill="${c}"/><circle cx="13" cy="-3" r="3.4" fill="#fff"/><circle cx="12" cy="-3" r="1.6" fill="#111"/><g stroke="${c}" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M4 0q-18-10-26-2M5 5q-20 0-24 14M10 10q-10 12-6 22M9-7q-8-14-20-14"/></g></g>`;
const maggot=(x,y,r,s=1,delay=0)=>{let g=`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><g class="fv-worm" style="animation-delay:${delay}s">`;for(let i=0;i<7;i++)g+=`<ellipse cx="${i*8}" cy="${Math.sin(i*.9)*4}" rx="7.5" ry="${i===0||i===6?6:9}" fill="${i%2?"#F6DFAE":"#E3BC7A"}"/>`;return g+`<circle cx="53" cy="-3" r="1.6" fill="#3A2418"/></g></g>`};
const pellet=(x,y,r)=>`<rect x="${x}" y="${y}" width="11" height="7" rx="3.5" fill="#B9843F" transform="rotate(${r} ${x} ${y})"/>`;

// Latar: Gunung Salak, atap kampung, dan pohon pisang (Bogor).
const banana=(x,y,s)=>{let g=`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0V-44h6V0z" fill="#7C9A3C"/>`;[-150,-118,-90,-62,-30].forEach((a,i)=>g+=`<path transform="translate(0 -44) rotate(${a})" d="M0 0C14-15 40-13 56 0 40 12 14 13 0 0z" fill="${i%2?"#3E9446":"#2F7E3C"}"/>`);return g+`</g>`};
const house=(x,y,c)=>`<g transform="translate(${x} ${y})"><rect x="4" y="0" width="34" height="22" fill="#F1E7D4"/><path d="M-3 2l24-18 24 18z" fill="${c}"/><rect x="16" y="8" width="9" height="14" fill="#5B4636"/></g>`;
const mountains=svg("0 0 1440 220",`<path d="M0 220v-60C200 150 360 120 520 62l60-22 34 20 40-34 52 30C850 120 1050 140 1440 110v110z" fill="#2E86A6"/><path d="M0 220v-50c260-20 420 16 660-6s520-44 780-6v62z" fill="#27806F"/>`,'preserveAspectRatio="none"');
const village=(()=>{let b="";[[90,44,"#C8553D"],[145,50,"#A9442F"],[560,40,"#C8553D"],[900,46,"#B5503A"],[955,40,"#C8553D"],[1330,44,"#A9442F"]].forEach(a=>b+=house(...a));
  [[40,70,.8],[215,70,.95],[520,66,.7],[620,68,.6],[860,68,.75],[1015,70,.9],[1270,68,.7],[1400,70,.95]].forEach(a=>b+=banana(...a));
  return svg("0 0 1440 70",b,'preserveAspectRatio="xMidYMax slice"')})();
// Halaman produksi: tanah, rumput, dan garis putus alur limbah → maggot → pelet → kolam.
const yard=(()=>{let b=`<path d="M0 40c240-28 480-12 720-4s480 6 720-18v382H0z" fill="#7DB544"/><path d="M0 130c260-40 520 10 760 0s460-40 680-10v280H0z" fill="#D9B988"/><path d="M0 300c280-30 560 20 820 0s420-30 620-6v106H0z" fill="#C9A36F"/>`;
  for(let i=0;i<90;i++)b+=`<ellipse cx="${rnd()*1440}" cy="${150+rnd()*240}" rx="${2+rnd()*6}" ry="${1.5+rnd()*2.5}" fill="#A9855A" opacity=".55"/>`;
  return svg("0 0 1440 400",b,'preserveAspectRatio="none"')})();
const flow=svg("0 0 1440 60",`<path class="fv-flow" d="M60 34C300 70 420 0 620 30s300 40 460 6 180-20 320-6" stroke="#fff" stroke-width="6" stroke-dasharray="4 18" stroke-linecap="round" fill="none"/>`,'preserveAspectRatio="none"');
// 1. Dapur dan tong sisa makanan.
const scraps=(x,y)=>`<g transform="translate(${x} ${y})"><circle cx="0" cy="0" r="9" fill="#6FAE3B"/><circle cx="13" cy="-4" r="8" fill="#E4572E"/><ellipse cx="27" cy="0" rx="10" ry="7" fill="#F4C531"/><path d="M6-7q10-16 24-6" stroke="#F7E3A1" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
const bin=(x,c)=>`<g transform="translate(${x} 0)">${scraps(8,150)}<path d="M0 154h44l-5 66H5z" fill="${c}"/><rect x="-3" y="150" width="50" height="8" rx="3" fill="#1F2A44"/><path d="M14 174h16M14 186h16" stroke="#fff" stroke-width="3" opacity=".6"/></g>`;
const dapur=svg("0 0 280 230",`<rect x="24" y="78" width="180" height="142" fill="#FFF4DD"/><path d="M10 84L114 24l104 60z" fill="#E4572E"/><rect x="164" y="30" width="20" height="36" fill="#8C5A41"/>
<g class="fv-steam" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".85"><path d="M168 24q-10-10 0-20M182 20q-10-10 0-20"/></g>
<rect x="68" y="90" width="92" height="24" rx="4" fill="#1B3F94"/>${txt(114,108,"DAPUR",16,"#fff")}
<rect x="44" y="134" width="44" height="34" fill="#8FD0EA" stroke="#8C5A41" stroke-width="5"/><rect x="118" y="134" width="40" height="86" fill="#8C5A41"/>${bin(186,"#2F9E5B")}${bin(232,"#F5A700")}`);
// 2. Rumah maggot: kandang jaring lalat BSF di atas rak biopond.
const bsf=(()=>{let b=`<path d="M20 70L120 22l100 48z" fill="#2F6B52"/><rect x="28" y="68" width="184" height="150" fill="#EAF6F1" opacity=".85"/>`;
  for(let x=44;x<210;x+=18)b+=`<path d="M${x} 68v60" stroke="#8DB8A8" stroke-width="1"/>`;for(let y=80;y<130;y+=14)b+=`<path d="M28 ${y}h184" stroke="#8DB8A8" stroke-width="1"/>`;
  [134,164,194].forEach((y,i)=>{b+=`<rect x="36" y="${y}" width="168" height="18" rx="3" fill="#8C5A41"/>`;for(let k=0;k<4;k++)b+=maggot(44+k*40,y-1,(k%2?8:-8),.5,(k+i)*.3)});
  b+=`<path d="M28 68v152M212 68v152M120 130v90" stroke="#6E4630" stroke-width="7" fill="none"/><rect x="70" y="50" width="100" height="24" rx="4" fill="#FFC21A"/>${txt(120,67,"MAGGOT BSF",13,"#1B3F94")}`;
  return svg("0 0 240 220",b)})();
// 3. Mesin pelet dan karung Sirkule.
const sackG=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M14 14l12-10h30l12 10-6 8c14 20 16 66 0 66H20C4 88 6 42 20 22z" fill="#F6F8FF" stroke="#C3D5EE" stroke-width="2"/><rect x="14" y="42" width="54" height="28" fill="#1B3F94"/>${txt(41,61,"Sirkule",13,"#FFC21A")}</g>`;
const mesin=(()=>{let b=`<path d="M40 24h96l-24 56H64z" fill="#AEBBD0"/><rect x="34" y="16" width="108" height="12" rx="4" fill="#7B8AA6"/><rect x="34" y="78" width="110" height="68" rx="10" fill="#1B3F94"/><circle class="fv-gear" cx="66" cy="112" r="18" fill="none" stroke="#FFC21A" stroke-width="9" stroke-dasharray="8 6"/>${txt(112,117,"PELET",13,"#fff")}<path d="M144 100l34 16v14l-34-10z" fill="#7B8AA6"/><path d="M46 146l-8 44M132 146l8 44" stroke="#42506E" stroke-width="10"/>`;
  for(let i=0;i<5;i++)b+=`<g class="fv-drop" style="animation-delay:${i*.28}s">${pellet(176+(i%2)*8,130,i*40)}</g>`;
  b+=`<path d="M150 170h60l-6 20h-48z" fill="#8C5A41"/>`;for(let i=0;i<16;i++)b+=pellet(152+rnd()*46,162+rnd()*8,rnd()*180);
  return svg("0 0 300 195",b+sackG(206,100,1)+sackG(252,120,.75))})();
// 4. Kolam terpal dengan lele, dan pembudidaya menebar pelet.
const pond=(()=>{let b=`<ellipse cx="190" cy="80" rx="176" ry="42" fill="#13326F"/><path d="M14 80v52c0 28 78 48 176 48s176-20 176-48V80c0 24-78 44-176 44S14 104 14 80z" fill="#1F55B8"/><ellipse cx="190" cy="82" rx="162" ry="32" fill="#3BAFC4"/>`;
  b+=`<g transform="translate(70 80) scale(.6)" opacity=".75">${lele("fv-swim","#1D2A3D")}</g><g transform="translate(200 94) scale(.5)" opacity=".75">${lele("fv-swim fv-s2","#1D2A3D")}</g><g transform="translate(150 66) scale(.75)">${lele("fv-jump")}</g><g transform="translate(232 76) scale(.55)">${lele("fv-jump fv-j2")}</g>`;
  b+=`<path d="M42 112v56M122 126v52M258 126v52M338 112v56" stroke="#FFC21A" stroke-width="7"/><rect x="132" y="138" width="116" height="28" rx="6" fill="#FFC21A"/>${txt(190,157,"KOLAM LELE",14,"#1B3F94")}`;
  return svg("0 -60 380 250",b)})();
const farmer=(()=>{let b=`<path d="M52 118l-8 58M70 118l12 58" stroke="#25314F" stroke-width="13" stroke-linecap="round"/><path d="M40 62q20-14 40 0l-4 60H44z" fill="#1B3F94"/><circle cx="60" cy="40" r="17" fill="#C98A5E"/><path d="M26 34q34-34 68 0z" fill="#E8B54A"/><path d="M74 70l30 12 14-10" stroke="#C98A5E" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M46 72l-16 22 16 14" stroke="#C98A5E" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M34 96h30l-4 26H38z" fill="#8C5A41"/>`;
  for(let i=0;i<7;i++)b+=`<g class="fv-toss" style="animation-delay:${i*.18}s">${pellet(122,66,i*50)}</g>`;return svg("0 0 170 185",b)})();
// Motor roda tiga pengangkut sisa makanan.
const cart=svg("0 0 220 130",`<rect x="6" y="62" width="120" height="32" rx="5" fill="#2F9E5B"/>${[18,54,90].map((x,i)=>`${scraps(x-2,28)}<rect x="${x-8}" y="32" width="32" height="34" rx="4" fill="${i%2?"#F5A700":"#3B8BEB"}"/>`).join("")}<circle cx="156" cy="32" r="13" fill="#C98A5E"/><path d="M142 30q14-24 28 0z" fill="#E4572E"/><path d="M142 46h24l8 40h-34z" fill="#1B3F94"/><path d="M160 56l24 8" stroke="#C98A5E" stroke-width="8" stroke-linecap="round"/><path d="M182 58l12 44M126 90h58" stroke="#1F2A44" stroke-width="8" fill="none"/><g fill="#1B2233" stroke="#fff" stroke-width="5"><circle cx="40" cy="102" r="20"/><circle cx="194" cy="102" r="20"/></g>`);
const leaf=(x,y,len,ang,c)=>`<g transform="translate(${x} ${y}) rotate(${ang})"><path d="M0 0C${len*.25} ${-len*.3} ${len*.8} ${-len*.24} ${len} 0C${len*.8} ${len*.22} ${len*.25} ${len*.26} 0 0z" fill="${c}"/><path d="M0 0H${len*.92}" stroke="#A9CE5A" stroke-width="2.5"/></g>`;
const bush=()=>{let b="";const cs=["#1F6B38","#2E8B45","#3F9C45","#2A7A3E"];[-150,-120,-96,-70,-44,-18].forEach((a,i)=>b+=leaf(70+i*16,225,110+rnd()*70,a,cs[i%4]));return svg("0 0 260 220",b)};
const fly=svg("0 0 60 46",`<g class="fv-wing" fill="#fff" opacity=".9"><ellipse cx="22" cy="13" rx="15" ry="8" transform="rotate(28 22 13)"/><ellipse cx="40" cy="12" rx="15" ry="8" transform="rotate(-28 40 12)"/></g><ellipse cx="31" cy="27" rx="9" ry="15" fill="#1B2233" transform="rotate(24 31 27)"/><circle cx="37" cy="14" r="7" fill="#1B2233"/><circle cx="40" cy="12" r="2.4" fill="#FFC21A"/>`);
const clouds=el("fv-cloud c1",cloud,.5)+el("fv-cloud c2",cloud,.7)+el("fv-cloud c3",cloud,.6);
const land=el("fv-mount",mountains,.28)+el("fv-village",village,.14)+el("fv-yard",yard)+el("fv-path",flow);
const stations=el("fv-dapur",dapur)+el("fv-bsf",bsf)+el("fv-mesin",mesin)+el("fv-pond",pond)+el("fv-farmer",farmer);

// Bawah air: tanaman air, gelembung, pelet tenggelam, dan lele berenang.
const bed=(()=>{let b=`<path d="M0 340c240-40 480 20 760-6s480-26 680 0v66H0z" fill="#0B3148"/>`;
  for(let i=0;i<46;i++){const x=rnd()*1440,h=40+rnd()*90;b+=`<path class="fv-weed" style="animation-delay:${(rnd()*3).toFixed(2)}s" d="M${x} 400q${-18} ${-h/2} 0 ${-h/1.5}t${6} ${-h/2}" stroke="${i%2?"#1F8A6B":"#146B5C"}" stroke-width="${5+rnd()*5}" fill="none" stroke-linecap="round"/>`}
  return svg("0 0 1440 400",b,'preserveAspectRatio="xMidYMax slice"')})();
const bubbles=(()=>{let b="";for(let i=0;i<34;i++)b+=`<circle class="fv-bubble" style="animation-delay:${(rnd()*6).toFixed(2)}s" cx="${rnd()*1440}" cy="${80+rnd()*300}" r="${2+rnd()*7}" fill="none" stroke="#BDEBF5" stroke-width="1.5" opacity=".6"/>`;
  for(let i=0;i<22;i++)b+=`<g class="fv-sink" style="animation-delay:${(rnd()*7).toFixed(2)}s">${pellet(rnd()*1440,rnd()*180,rnd()*180)}</g>`;
  return svg("0 0 1440 400",b,'preserveAspectRatio="xMidYMax slice"')})();
const school=[1,2,3,4,5].map(i=>el("fv-lele l"+i,svg("-26 -26 156 62",lele("",i%2?"#1C5468":"#2A6E80")))).join("");
// Biopond: sisa makanan dan maggot di bak.
const lip=(()=>{let b=`<rect width="1440" height="26" fill="#9A6A45"/><path d="M0 26h1440" stroke="#5E3D27" stroke-width="7"/>`;for(let x=60;x<1440;x+=160)b+=`<circle cx="${x}" cy="13" r="4" fill="#5E3D27"/>`;
  for(let i=0;i<24;i++)b+=maggot(rnd()*1400,34+rnd()*34,rnd()*40-20,.55,(rnd()*2).toFixed(2));
  return svg("0 0 1440 90",b,'preserveAspectRatio="xMidYMin slice"')})();
const feast=(()=>{let b="";for(let i=0;i<55;i++)b+=`<circle cx="${rnd()*1440}" cy="${20+rnd()*110}" r="${1.5+rnd()*4}" fill="${rnd()>.5?"#F4E7C5":"#4E2A1F"}" opacity=".7"/>`;
  for(let x=50;x<1440;x+=230){b+=`<g transform="translate(${x} ${70+rnd()*20})"><path d="M0 24q34-40 74-8-36-8-74 8z" fill="#F4C531"/><circle cx="100" cy="22" r="14" fill="#E4572E"/><path d="M122 30q14-30 34-6-18 14-34 6z" fill="#6FAE3B"/></g>`;b+=maggot(x+20,104,-12,1.2,(rnd()*2).toFixed(2))+maggot(x+130,86,16,1,(rnd()*2).toFixed(2))}
  return svg("0 0 1440 140",b,'preserveAspectRatio="xMidYMax slice"')})();

const scenes={
  day:clouds+land+stations+el("fv-cart",cart)+el("fv-bush left",bush())+el("fv-bush right",bush())+el("fv-fly",fly)+el("fv-fly f2",fly),
  strip:clouds+land,
  night:el("fv-bubbles",bubbles)+school+el("fv-bed",bed),
  soil:el("fv-lip",lip)+el("fv-feast",feast),
  pApp:clouds+land+el("fv-pond",pond)+el("fv-farmer",farmer),
  pLacak:clouds+land+el("fv-dapur",dapur)+el("fv-bsf",bsf)+el("fv-mesin",mesin)+el("fv-pond",pond),
  pProduk:clouds+land+el("fv-mesin",mesin)+el("fv-pond",pond),
  pBisnis:clouds+land+el("fv-cart",cart)+el("fv-bsf",bsf)+el("fv-mesin",mesin)+el("fv-dapur",dapur),
  end:clouds+land+el("fv-bsf",bsf)+el("fv-pond",pond)+el("fv-farmer",farmer)+el("fv-cart",cart)
};
document.querySelectorAll("[data-scene]").forEach(s=>{s.innerHTML=scenes[s.dataset.scene];s.setAttribute("aria-hidden","true")});
const still=matchMedia("(prefers-reduced-motion:reduce)").matches;
const top=document.querySelector(".top"),hero=document.querySelector(".fv-hero");
let raf=0;
const onScroll=()=>{raf=0;const y=scrollY;top.classList.toggle("solid",y>24);if(!still&&y<innerHeight*1.3)hero.style.setProperty("--sy",y+"px")};
addEventListener("scroll",()=>{if(!raf)raf=requestAnimationFrame(onScroll)},{passive:true});onScroll();

// Angka di bagian Dampak bergulir sekali saat terlihat ("100.386 ton", "60–70%").
if(still||!("IntersectionObserver" in window))return;
const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;io.unobserve(e.target);
  const b=e.target,full=b.textContent,t0=performance.now();
  const step=t=>{const k=Math.min(1,(t-t0)/1300),q=1-Math.pow(1-k,3);
    b.textContent=k<1?full.replace(/\d[\d.]*/g,n=>Math.round(+n.replace(/\./g,"")*q).toLocaleString("id-ID")):full;
    if(k<1)requestAnimationFrame(step)};
  requestAnimationFrame(step)}),{threshold:.6});
document.querySelectorAll(".stats b").forEach(b=>io.observe(b));
})();
