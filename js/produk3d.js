// Sirkule 3D packaging viewer (three.js r128, loaded on demand).
// One WebGL renderer for the whole site: the canvas moves between containers
// (Beranda hero, Produk page) instead of opening a second GPU context.
(function(){
"use strict";
var THREE_URL="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
var LOGO_URL="js/logo-data.js";
var C={royal:'#2456C9',sky:'#6197D8',navy:'#0E2A6B',gold:'#EDB93C',gold2:'#F7DB86',ink:'#12264F'};
var FONT='Figtree, system-ui, sans-serif';
var reduced=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

function loadScript(src){return new Promise(function(res,rej){var s=document.createElement('script');s.src=src;s.onload=res;s.onerror=function(){rej(new Error('Gagal memuat '+src))};document.head.appendChild(s)})}
function hasWebGL(){try{var c=document.createElement('canvas');return !!(window.WebGLRenderingContext&&(c.getContext('webgl')||c.getContext('experimental-webgl')))}catch(e){return false}}
function img(src){return new Promise(function(res){if(!src)return res(null);var i=new Image();i.onload=function(){res(i)};i.onerror=function(){res(null)};i.src=src})}
function fonts(){if(!document.fonts||!document.fonts.load)return Promise.resolve();return Promise.race([Promise.all(['600 40px Figtree','800 40px Figtree'].map(function(f){return document.fonts.load(f)})),new Promise(function(r){setTimeout(r,2000)})]).catch(function(){})}
// Real, scannable QR on the label (qrcodejs draws into a canvas synchronously).
function qrCanvas(text){
  if(!window.QRCode||!text)return null;
  try{var d=document.createElement('div');new QRCode(d,{text:text,width:256,height:256,colorDark:C.navy,colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.M});return d.querySelector('canvas')}catch(e){return null}
}

var ready=null;
function load(){
  if(ready)return ready;
  if(!hasWebGL())return Promise.reject(new Error('WebGL tidak tersedia'));
  ready=Promise.all([window.THREE?null:loadScript(THREE_URL),window.SIRKULE_LOGO?null:loadScript(LOGO_URL).catch(function(){}),fonts()])
    .then(function(){return img(window.SIRKULE_LOGO)})
    .then(function(logo){return build(logo)})
    .catch(function(e){ready=null;throw e});
  return ready;
}

function build(logoImg){
var THREE=window.THREE;
function lin(h){return new THREE.Color(h).convertSRGBToLinear()}
var canvas=document.createElement('canvas');canvas.className='c3d';canvas.tabIndex=0;
canvas.setAttribute('aria-label','Tampilan 3D karung, pouch, dan pelet Sirkule. Seret untuk memutar.');
var renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
var scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,1,1000);

// Studio light: procedural softbox environment for believable reflections.
var pm=new THREE.PMREMGenerator(renderer),es=new THREE.Scene();
es.add(new THREE.Mesh(new THREE.BoxGeometry(80,50,80),new THREE.MeshBasicMaterial({color:0x9aa8c2,side:THREE.BackSide})));
function lamp(w,h,x,y,z,k){var p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(1,1,1).multiplyScalar(k)}));p.position.set(x,y,z);p.lookAt(0,0,0);es.add(p)}
lamp(34,16,0,24,0,14);lamp(14,30,-32,6,16,10);lamp(12,24,32,5,10,4);lamp(30,10,0,10,-34,7);
scene.environment=pm.fromScene(es,0.03).texture;
var sun=new THREE.DirectionalLight(0xffffff,0.9);sun.position.set(-50,110,80);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);var sc=sun.shadow.camera;sc.left=-110;sc.right=110;sc.top=110;sc.bottom=-60;sc.far=400;sun.shadow.bias=-0.0004;sun.shadow.radius=6;
scene.add(sun);
var floor=new THREE.Mesh(new THREE.PlaneGeometry(700,700),new THREE.ShadowMaterial({opacity:0.2}));
floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
var world=new THREE.Group();scene.add(world);

// ---- label art helpers
function mk(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
function txt(x,s,px,py,size,color,weight,align){x.font=(weight||'600')+' '+size+'px '+FONT;x.fillStyle=color;x.textAlign=align||'left';x.fillText(s,px,py)}
function fish(x,cx,cy,s,fill,stroke){x.save();x.translate(cx,cy);x.scale(s,s);x.beginPath();x.moveTo(-60,0);x.bezierCurveTo(-30,-42,30,-42,62,-6);x.lineTo(98,-34);x.lineTo(88,0);x.lineTo(98,34);x.lineTo(62,6);x.bezierCurveTo(30,42,-30,42,-60,0);x.closePath();x.fillStyle=fill;x.fill();x.lineWidth=4;x.strokeStyle=stroke;x.stroke();x.beginPath();x.arc(-36,-6,5,0,7);x.fillStyle='#fff';x.fill();x.restore()}
function larva(x,cx,cy,s,fill,stroke){x.save();x.translate(cx,cy);x.scale(s,s);rr(x,-40,-14,80,28,14);x.fillStyle=fill;x.fill();x.lineWidth=3;x.strokeStyle=stroke;x.stroke();for(var i=-2;i<=2;i++){x.beginPath();x.moveTo(i*14,-12);x.lineTo(i*14,12);x.stroke()}x.restore()}
var QR=qrCanvas(window.SIRKULE_QR_URL);
function qr(x,a,b,s,seed){
  x.fillStyle='#fff';rr(x,a,b,s,s,10);x.fill();
  if(QR){x.imageSmoothingEnabled=false;x.drawImage(QR,a+10,b+10,s-20,s-20);x.imageSmoothingEnabled=true;return}
  var n=11,c=(s-28)/n,r=seed;for(var i=0;i<n;i++)for(var j=0;j<n;j++){r=(r*9301+49297)%233280;var fin=(i<3&&j<3)||(i>n-4&&j<3)||(i<3&&j>n-4);if(fin||(r/233280)>0.52){x.fillStyle=C.navy;x.fillRect(a+14+i*c,b+14+j*c,c-1,c-1)}}
}
function wavePath(x,W,y,amp){x.beginPath();x.moveTo(0,y);x.bezierCurveTo(W*.28,y-amp,W*.5,y+amp,W*.72,y-amp*.4);x.bezierCurveTo(W*.86,y-amp*.8,W*.95,y-amp*.2,W,y-amp*.5);x.lineTo(W,2000);x.lineTo(0,2000);x.closePath()}
function weaveOverlay(x,W,H){x.save();x.globalAlpha=0.035;x.fillStyle='#000';for(var i=0;i<W;i+=7)x.fillRect(i,0,2,H);for(var j=0;j<H;j+=7)x.fillRect(0,j,W,2);x.restore()}
function finish(c){var t=new THREE.CanvasTexture(c);t.anisotropy=8;t.encoding=THREE.sRGBEncoding;return t}

// ---- label art: white substrate, two spot colours (blue + gold) so printing stays cheap
function frontTex(kind){
  var W=1024,H=1600,c=mk(W,H),x=c.getContext('2d');
  x.fillStyle='#FBFCFE';x.fillRect(0,0,W,H);
  if(kind==='pouch'){x.strokeStyle='rgba(40,60,110,.38)';x.lineWidth=2;for(var i=10;i<W;i+=9){x.beginPath();x.moveTo(i,16);x.lineTo(i+6,150);x.stroke()}
    x.setLineDash([3,9]);x.strokeStyle='rgba(60,80,120,.35)';x.lineWidth=3;x.beginPath();x.moveTo(60,198);x.lineTo(W-60,198);x.stroke();x.setLineDash([])}
  x.fillStyle=C.royal;x.fillRect(0,230,W,230);x.fillStyle=C.gold;x.fillRect(0,460,W,12);
  var px=90,py=252,pw=W-180,ph=186;
  x.save();x.shadowColor='rgba(14,42,107,.28)';x.shadowBlur=18;x.shadowOffsetY=6;x.fillStyle='#FFFFFF';rr(x,px,py,pw,ph,30);x.fill();x.restore();
  var g=x.createLinearGradient(0,py,0,py+ph);g.addColorStop(0,'#FFFFFF');g.addColorStop(1,'#F1F5FB');x.fillStyle=g;rr(x,px,py,pw,ph,30);x.fill();
  x.lineWidth=8;x.strokeStyle=C.gold;rr(x,px+4,py+4,pw-8,ph-8,26);x.stroke();
  if(logoImg&&logoImg.naturalWidth){var lh=124,lw=lh*logoImg.naturalWidth/logoImg.naturalHeight;x.drawImage(logoImg,W/2-lw/2,py+(ph-lh)/2,lw,lh)}
  else txt(x,'Sirkule',W/2,py+ph/2+28,90,C.royal,'800','center');
  txt(x,'PELET PENDAMPING',W/2,570,70,C.navy,'800','center');
  txt(x,'LELE',W/2,715,170,C.royal,'800','center');
  txt(x,'Maggot BSF + dedak lokal',W/2,780,42,C.ink,'500','center');
  fish(x,235,850,1.3,C.sky,C.navy);larva(x,400,925,1.4,C.gold,C.navy);
  x.beginPath();x.arc(745,880,102,0,7);x.fillStyle=C.gold;x.fill();x.lineWidth=7;x.strokeStyle=C.navy;x.stroke();
  txt(x,'25%',745,898,82,C.navy,'800','center');txt(x,'ganti ransum',745,938,24,C.navy,'600','center');
  x.fillStyle=C.gold;wavePath(x,W,1000,34);x.fill();
  x.fillStyle=C.royal;wavePath(x,W,1016,34);x.fill();
  x.fillStyle=C.gold;rr(x,80,1070,250,66,33);x.fill();txt(x,'Ø 3 mm [A]',205,1115,32,C.navy,'700','center');
  x.strokeStyle='#fff';x.lineWidth=3;rr(x,340,1070,360,66,33);x.stroke();txt(x,'Pakan pendamping',520,1114,28,'#fff','600','center');
  txt(x,kind==='sack'?'NETTO 25 kg':'NETTO 1 kg',70,1235,100,'#fff','800','left');
  var L=['Protein min. ____ %','Lemak min. ____ %','Serat maks. ____ %','Abu maks. ____ %','Air maks. ____ %'];
  for(var k=0;k<L.length;k++)txt(x,L[k],70,1292+k*40,30,'#E6EEFB','500','left');
  txt(x,'No. pendaftaran: dalam proses',70,1500,26,C.gold2,'600','left');
  qr(x,700,1262,205,7);txt(x,'Pindai: lacak batch',802,1490,24,'#E6EEFB','600','center');
  if(kind==='sack')weaveOverlay(x,W,H);
  return finish(c);
}
function backTex(kind){
  var W=1024,H=1600,c=mk(W,H),x=c.getContext('2d');
  x.fillStyle='#FBFCFE';x.fillRect(0,0,W,H);
  x.fillStyle=C.royal;x.fillRect(0,230,W,150);x.fillStyle=C.gold;x.fillRect(0,380,W,10);
  txt(x,'CARA PAKAI',W/2,328,72,'#fff','800','center');
  var S=[['1','Campur pelet pendamping ±25% dengan','75% pelet pabrik.'],['2','Aduk rata; pilih ukuran pelet yang sama','dengan pelet pabrik.'],['3','Beri 2–3 kali sehari; catat jumlah pakan','dan bobot panen.'],['4','Kirim catatan lewat WhatsApp untuk','menghitung FCR.']];
  for(var i=0;i<S.length;i++){var y=470+i*118;x.beginPath();x.arc(100,y-12,30,0,7);x.fillStyle=C.gold;x.fill();txt(x,S[i][0],100,y,36,C.navy,'800','center');txt(x,S[i][1],160,y-12,32,C.ink,'600','left');txt(x,S[i][2],160,y+30,32,C.ink,'500','left')}
  x.fillStyle=C.navy;rr(x,60,980,W-120,330,24);x.fill();
  txt(x,'KOMPOSISI & JAMINAN MUTU',W/2,1040,34,C.gold,'800','center');
  var R=['Bahan: dedak, tepung maggot BSF, premiks','Protein min. ____ %   Lemak min. ____ %','Serat maks. ____ %   Abu maks. ____ %','Kadar air maks. ____ %','Diproduksi oleh: Sirkule, Bogor'];
  for(var j=0;j<R.length;j++)txt(x,R[j],100,1100+j*46,28,'#E6EEFB','500','left');
  txt(x,'Tgl produksi: ______   Batch: ______',70,1380,28,C.ink,'600','left');
  txt(x,'Simpan di tempat kering dan sejuk',70,1425,26,'#475B85','500','left');
  qr(x,720,1330,170,3);
  if(kind==='sack')weaveOverlay(x,W,H);
  return finish(c);
}
function weaveBump(){var c=mk(64,64),x=c.getContext('2d');x.fillStyle='#808080';x.fillRect(0,0,64,64);for(var i=0;i<64;i+=4){x.fillStyle='#d8d8d8';x.fillRect(i,0,2,64);x.fillStyle='#2a2a2a';x.fillRect(0,i,64,2)}var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(16,26);return t}
function noiseTex(){var c=mk(256,256),x=c.getContext('2d'),d=x.createImageData(256,256);for(var i=0;i<d.data.length;i+=4){var v=90+Math.random()*130;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}x.putImageData(d,0,0);var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
function sm(a,b,v){var t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}

// ---- pouch 1 kg, 18 x 28 x 8 cm [A]
var pouchG=new THREE.Group();
(function(){
  var w=18,h=28,d=8,geo=new THREE.BoxGeometry(w,h,d,36,56,16),p=geo.attributes.position;
  for(var i=0;i<p.count;i++){
    var x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=x/(w/2),v=y/(h/2),wz=z/(d/2);
    var depth=(1-0.55*Math.pow(Math.abs(u),2))*(1-0.93*sm(0.78,0.92,v))*(0.55+0.45*sm(-1,-0.55,v))*(1-0.9*Math.pow(Math.abs(u),10));
    var nz=wz*depth*(d/2)+Math.sin(v*14+u*5)*0.06*Math.sign(wz)*depth;
    p.setXYZ(i,x*(1-0.035*Math.max(0,v)),y,nz);
  }
  geo.computeVertexNormals();
  var film=new THREE.MeshPhysicalMaterial({color:lin('#F4F7FC'),roughness:0.42,clearcoat:0.7,clearcoatRoughness:0.3});
  function face(t){return new THREE.MeshPhysicalMaterial({map:t,roughness:0.4,clearcoat:0.7,clearcoatRoughness:0.3})}
  var m=new THREE.Mesh(geo,[film,film,film,film,face(frontTex('pouch')),face(backTex('pouch'))]);
  m.castShadow=m.receiveShadow=true;m.position.y=h/2;pouchG.add(m);
})();

// ---- sack 25 kg, woven PP, 42 x 68 x 17 cm [A]
var sackG=new THREE.Group();
(function(){
  var w=42,h=68,d=17,geo=new THREE.BoxGeometry(w,h,d,40,64,18),p=geo.attributes.position;
  for(var i=0;i<p.count;i++){
    var x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=x/(w/2),v=y/(h/2),wz=z/(d/2);
    var depth=(1-0.9*Math.pow(Math.abs(u),4))*(1-0.92*sm(0.9,1.0,Math.abs(v)))*(0.82+0.18*Math.cos(v*1.4));
    var nz=wz*depth*(d/2)+Math.sin(v*9+u*3)*0.12*Math.sign(wz)*depth;
    p.setXYZ(i,x*(1-0.05*Math.pow(Math.abs(v),3)),y,nz);
  }
  geo.computeVertexNormals();
  var bw=weaveBump();
  function M(t){return new THREE.MeshStandardMaterial({map:t||null,color:t?0xffffff:lin('#EEF2F8'),bumpMap:bw,bumpScale:0.35,roughness:0.82,metalness:0})}
  var m=new THREE.Mesh(geo,[M(),M(),M(),M(),M(frontTex('sack')),M(backTex('sack'))]);
  m.castShadow=m.receiveShadow=true;m.position.y=h/2;sackG.add(m);
  function seam(y){var s=new THREE.Mesh(new THREE.BoxGeometry(w*0.97,0.7,d*0.1),new THREE.MeshStandardMaterial({color:lin('#EDB93C'),roughness:0.7}));s.position.set(0,y,0);s.castShadow=true;return s}
  sackG.add(seam(h-1.4));sackG.add(seam(1.4));
})();

// ---- pellets: irregular extruded cylinders with rough ends
var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
function pelletGeo(){
  var prof=[[0,-.5],[.38,-.5],[.48,-.44],[.5,-.3],[.5,.3],[.48,.44],[.38,.5],[0,.5]].map(function(a){return new THREE.Vector2(a[0],a[1])});
  var g=new THREE.LatheGeometry(prof,14),p=g.attributes.position;
  for(var i=0;i<p.count;i++){var x=p.getX(i),y=p.getY(i),z=p.getZ(i);var k=1+(rnd()-.5)*.16;p.setXYZ(i,x*k,y*(1+(rnd()-.5)*.05)+(Math.abs(y)>.45?(rnd()-.5)*.1:0),z*k)}
  g.computeVertexNormals();return g;
}
var pelletMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.95,bumpMap:noiseTex(),bumpScale:1.4});
function pelletColor(c){return c.setHSL(0.075+rnd()*0.02,0.38+rnd()*0.18,0.22+rnd()*0.12).convertSRGBToLinear()}
function heap(count,R){
  var N=3,per=Math.ceil(count/N),g=new THREE.Group(),dm=new THREE.Object3D(),col=new THREE.Color();
  for(var m=0;m<N;m++){var im=new THREE.InstancedMesh(pelletGeo(),pelletMat,per);im.castShadow=im.receiveShadow=true;
    for(var i=0;i<per;i++){
      var r=R*Math.sqrt(rnd()),th=rnd()*6.283,t=Math.asin(Math.min(1,Math.max(0,(r-3)/15)));
      var ys=7-7*Math.cos(t),top=7.4+8*(1-Math.pow(r/(R+1),2)),y=ys+1.4+rnd()*Math.max(0.2,top-ys-1.4);
      dm.position.set(r*Math.cos(th),y,r*Math.sin(th));dm.rotation.set(rnd()*6.28,rnd()*6.28,rnd()*6.28);
      var s=0.85+rnd()*0.3;dm.scale.set(1.0*s,2.0*s*(0.85+rnd()*0.3),1.0*s);dm.updateMatrix();im.setMatrixAt(i,dm.matrix);im.setColorAt(i,pelletColor(col));
    }
    im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true;g.add(im)}
  return g;
}
var pelletG=new THREE.Group(),bigPellet;
(function(){
  var prof=[];for(var a=0;a<=14;a++){var t=a/14*Math.PI/2;prof.push(new THREE.Vector2(3+15*Math.sin(t),7-7*Math.cos(t)))}
  prof.push(new THREE.Vector2(18.5,7.4));prof.push(new THREE.Vector2(18,7.7));
  var bowl=new THREE.Mesh(new THREE.LatheGeometry(prof,72),new THREE.MeshPhysicalMaterial({color:lin('#F3F6FB'),roughness:0.3,clearcoat:1,clearcoatRoughness:0.12,side:THREE.DoubleSide}));
  bowl.castShadow=bowl.receiveShadow=true;pelletG.add(bowl);
  var rim=new THREE.Mesh(new THREE.TorusGeometry(18.3,0.5,12,72),new THREE.MeshPhysicalMaterial({color:lin('#2456C9'),roughness:0.3,clearcoat:1}));rim.rotation.x=Math.PI/2;rim.position.y=7.6;pelletG.add(rim);
  pelletG.add(heap(1800,14.2));
  bigPellet=new THREE.Mesh(pelletGeo(),new THREE.MeshStandardMaterial({color:lin('#8B6A44'),roughness:0.95,bumpMap:noiseTex(),bumpScale:1.6}));
  bigPellet.scale.set(5.4,10.8,5.4);bigPellet.rotation.z=Math.PI/2.4;bigPellet.position.set(0,27,0);bigPellet.castShadow=true;pelletG.add(bigPellet);
})();
world.add(sackG);world.add(pouchG);world.add(pelletG);

// ---- hotspots: points in each group's local space; n = outward normal (null = always visible)
var HOT=[
  {id:'qr',g:sackG,p:new THREE.Vector3(11.9,10,7.8),n:new THREE.Vector3(0,0,1),side:'left',label:'QR batch: lacak asal pelet'},
  {id:'mix',g:pouchG,p:new THREE.Vector3(4.1,12.6,4.1),n:new THREE.Vector3(0,0,1),label:'25% ransum: hitung hemat'},
  {id:'pellet',g:pelletG,p:new THREE.Vector3(0,33,0),n:null,label:'Pelet Ø 3 mm: komposisi'}
];

// ---- views
var V={
 all:{t:[2,32,4],d:166,p:0.17,h:'Satu keluarga kemasan',b:'<p>Karung 25 kg untuk langganan pokdakan, pouch 1 kg untuk sampel uji, dan semangkuk pelet yang diperbesar sekitar 12×.</p><ul><li>Dasar putih dengan dua warna cetak, biru dan emas.</li><li>QR di label bisa dipindai dan membuka halaman Lacak batch.</li><li>Isian bertanda ____ menunggu hasil uji laboratorium.</li></ul>'},
 sack:{t:[0,34,0],d:140,p:0.12,h:'Karung 25 kg',b:'<p>Anyaman PP putih dengan lapisan dalam, dijahit di atas dan bawah.</p><ul><li>Kira-kira 42 × 68 cm saat berdiri, tebal terisi ±17 cm [A]</li><li>Cetak 2 warna (biru + emas), tanpa laminasi penuh [A]</li><li>Sisi belakang memuat cara pakai dan jaminan mutu</li></ul>'},
 pouch:{t:[0,14,0],d:78,p:0.1,h:'Pouch 1 kg',b:'<p>Untuk sampel uji kolam, repack ritel, dan pembeli kecil.</p><ul><li>Kira-kira 18 × 28 cm, gusset dasar 8 cm [A]</li><li>Zip, film putih, label depan memuat nama, netto, jaminan mutu, QR batch</li><li>Stiker label supaya angka lab bisa diperbarui tanpa cetak ulang [A]</li></ul>'},
 pellet:{t:[0,14,0],d:78,p:0.3,h:'Pelet pendamping, diperbesar',b:'<p>Butir besar di atas mangkuk digambar ±60× dari ukuran asli.</p><ul><li>Diameter 3 mm, panjang 5–8 mm [A]</li><li>Warna cokelat dari dedak dan tepung maggot</li><li>Ukuran harus sama dengan pelet pabrik yang dicampur</li></ul>'}
};

var host=null,layer=null,opts={},cur='all',running=false,visible=false,raf=0;
var dist=150,tdist=150,pit=0.2,tpit=0.2,tgt=new THREE.Vector3(4,30,4),yaw=0,tyaw=0,auto=false;
// Pause when the host is off-screen or its page section is hidden; re-measure when it comes back.
var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){visible=es[es.length-1].isIntersecting;if(visible){resize();loop()}}):null;
var ro=('ResizeObserver' in window)?new ResizeObserver(function(){resize();loop()}):null;

function applyView(v){
  cur=V[v]?v:'all';var o=V[cur];tdist=o.d;tpit=o.p;
  sackG.visible=(cur==='all'||cur==='sack');pouchG.visible=(cur==='all'||cur==='pouch');pelletG.visible=(cur==='all'||cur==='pellet');
  if(cur==='all'){sackG.position.set(-27,0,-2);sackG.rotation.y=0.2;pouchG.position.set(7,0,12);pouchG.rotation.y=-0.26;pelletG.position.set(40,0,6)}
  else{[sackG,pouchG,pelletG].forEach(function(g){g.position.set(0,0,0);g.rotation.set(0,0,0)})}
  var off=opts.offset||[0,0];tgt.set(o.t[0]+off[0],o.t[1]+off[1],o.t[2]);
  tyaw=yaw=0;
  if(opts.onView)opts.onView(cur,o);
}
function resize(){if(!host)return;var r=host.getBoundingClientRect();if(!r.width||!r.height)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix()}
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',function(){if(!document.hidden)loop()});

// ---- input: horizontal drag rotates (vertical page scroll stays native on touch), wheel zoom only when enabled
var drag=false,lx=0,ly=0,moved=0;
canvas.addEventListener('pointerdown',function(e){drag=true;moved=0;lx=e.clientX;ly=e.clientY;auto=false;if(e.pointerType==='mouse')canvas.setPointerCapture(e.pointerId)});
window.addEventListener('pointerup',function(){drag=false});
canvas.addEventListener('pointercancel',function(){drag=false});
canvas.addEventListener('pointermove',function(e){if(!drag)return;var dx=e.clientX-lx,dy=e.clientY-ly;moved+=Math.abs(dx)+Math.abs(dy);tyaw+=dx*0.01;yaw=tyaw;if(e.pointerType==='mouse')tpit=Math.max(-0.05,Math.min(0.9,tpit+dy*0.004));lx=e.clientX;ly=e.clientY;loop()});
canvas.addEventListener('wheel',function(e){if(!opts.zoom)return;e.preventDefault();tdist=Math.max(40,Math.min(260,tdist*(1+e.deltaY*0.001)));loop()},{passive:false});
canvas.addEventListener('keydown',function(e){var k=e.key;if(k==='ArrowLeft')tyaw-=0.12;else if(k==='ArrowRight')tyaw+=0.12;else if(k==='ArrowUp')tpit=Math.min(0.9,tpit+0.05);else if(k==='ArrowDown')tpit=Math.max(-0.05,tpit-0.05);else return;auto=false;e.preventDefault();loop()});

var tmp=new THREE.Vector3(),nrm=new THREE.Vector3(),toCam=new THREE.Vector3(),q=new THREE.Quaternion();
function placeHotspots(){
  if(!layer)return;
  var w=host.clientWidth,h=host.clientHeight;
  HOT.forEach(function(s){
    var b=s.btn;if(!b)return;
    var show=s.g.visible;
    if(show){
      tmp.copy(s.p);s.g.localToWorld(tmp);
      if(s.n){s.g.getWorldQuaternion(q);nrm.copy(s.n).applyQuaternion(q);toCam.copy(camera.position).sub(tmp);show=nrm.dot(toCam)>0}
      if(show){tmp.project(camera);show=tmp.z<1&&Math.abs(tmp.x)<1&&Math.abs(tmp.y)<1}
    }
    b.hidden=!show;
    if(show){b.style.transform='translate('+((tmp.x+1)/2*w)+'px,'+((1-tmp.y)/2*h)+'px)';b.classList.toggle('left',s.side==='left'||tmp.x>0.45)}
  });
}
function frame(){
  raf=0;
  if(!host||!running||document.hidden||(io&&!visible))return;
  if(auto)tyaw+=0.004;
  yaw+=(tyaw-yaw)*0.14;dist+=(tdist-dist)*0.12;pit+=(tpit-pit)*0.12;
  world.rotation.y=yaw;
  // widen the shot on narrow stages so the whole family stays in frame
  var d=dist*Math.max(1,(cur==='all'?1.8:1.25)/camera.aspect);
  camera.position.set(tgt.x,tgt.y+Math.sin(pit)*d,tgt.z+Math.cos(pit)*d);camera.lookAt(tgt);
  if(pelletG.visible)bigPellet.rotation.y+=0.004;
  renderer.render(scene,camera);
  placeHotspots();
  // keep animating while moving or easing; otherwise idle (no GPU work when nothing changes)
  var settling=Math.abs(tyaw-yaw)>1e-4||Math.abs(tdist-dist)>1e-3||Math.abs(tpit-pit)>1e-4;
  if(auto||settling||pelletG.visible)loop();
}
function loop(){if(!raf)raf=requestAnimationFrame(frame)}

function attach(el,o){
  if(io&&host)io.unobserve(host);
  if(ro&&host)ro.unobserve(host);
  if(layer&&layer.parentNode)layer.parentNode.removeChild(layer);
  host=el;opts=o||{};
  el.appendChild(canvas);
  layer=document.createElement('div');layer.className='hot3d';
  if(opts.hotspots!==false){HOT.forEach(function(s){var b=document.createElement('button');b.type='button';b.className='hs';b.hidden=true;b.innerHTML='<i aria-hidden="true"></i><span>'+s.label+'</span>';b.addEventListener('click',function(){if(opts.onHotspot)opts.onHotspot(s.id)});s.btn=b;layer.appendChild(b)})}
  else HOT.forEach(function(s){s.btn=null});
  el.appendChild(layer);
  canvas.style.cursor=opts.zoom?'grab':'grab';
  running=true;auto=!!opts.auto&&!reduced;
  applyView(opts.view||'all');
  resize();
  if(io)io.observe(el);else visible=true;
  if(ro)ro.observe(el);
  loop();
}
return {
  attach:attach,
  setView:function(v){applyView(v);loop()},
  setBack:function(on){tyaw=on?Math.PI:0;auto=false;loop()},
  setAuto:function(on){auto=!!on&&!reduced;loop()},
  isAuto:function(){return auto},
  views:V,
  canvas:canvas
};
}

window.Sirkule3D={load:load,supported:hasWebGL};
})();
