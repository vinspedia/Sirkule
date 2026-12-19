// Weather by area, Rapor Pokdakan, QR scanner, lele measuring and the Kang Sule popup.
(function () {
  const DA = window.DAERAH;
  const AREA_KEY = 'sirkule-kecamatan', FAKTOR_KEY = 'sirkule-faktor-lele';
  const load = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const opts = DA.KECAMATAN.map((k) => `<option value="${k.id}">${k.nama}</option>`).join('');
  const area = () => DA.KECAMATAN.find((k) => k.id === load(AREA_KEY)) || DA.KECAMATAN[0];

  let aiAktif = false;
  fetch('api/ai').then((r) => r.ok ? r.json() : {}).then((j) => {
    aiAktif = !!j.aktif;
    document.querySelectorAll('[data-ai]').forEach((el) => { el.hidden = !aiAktif; });
  }).catch(() => {});
  const ai = async (body) => {
    const r = await fetch('api/ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || 'AI lagi gangguan.');
    return j;
  };

  // ---- Weather and area
  const selects = ['areaCuaca', 'areaPok'].map($);
  selects.forEach((s) => { s.innerHTML = opts; s.value = area().id; });
  async function cuaca() {
    const k = area(), box = $('cuaca');
    box.textContent = 'Mengambil prakiraan cuaca…';
    try {
      const w = await DA.cuaca(k);
      if (k !== area()) return;
      box.innerHTML = `<p class="cnow">${w.sekarang.langit} · <b>${w.sekarang.suhu}°C</b> · lembap ${w.sekarang.lembap}%</p>` +
        '<div class="hari">' + w.hari.map((h, i) => `<div><b>${DA.namaHari(h.tgl, i)}</b><span>${h.langit}</span><span>${h.min}–${h.max}°C</span><span>Peluang hujan ${h.peluang}%</span></div>`).join('') + '</div>' +
        `<p class="tips">💡 ${w.saran}</p><p class="note">Prakiraan cuaca dari Open-Meteo.</p>`;
    } catch (e) {
      box.textContent = 'Prakiraan cuaca belum bisa diambil. Cek internet, lalu pilih kecamatan lagi.';
    }
  }
  selects.forEach((s) => s.addEventListener('change', () => {
    store(AREA_KEY, s.value);
    selects.forEach((o) => { o.value = s.value; });
    cuaca();
    pokdakan();
  }));
  $('t8').addEventListener('click', cuaca);

  // ---- Rapor Pokdakan
  function punyaku() {
    const logs = entries.filter((e) => !e.contoh && e.mitra === ($('nama').value.trim() || 'Tanpa nama'));
    const gain = logs.reduce((a, e) => a + (+e.tambah || 0), 0);
    if (!gain) return [];
    const fcr = logs.reduce((a, e) => a + (+e.pakan || 0), 0) / gain;
    return [{ nama: $('nama').value.trim() || 'Kelompok Anda', kec: area().id, anggota: num('anggota'), fcr, saya: true }];
  }
  function pokdakan() {
    const semua = $('lingkup').value === 'semua';
    const list = DA.banding(semua ? '' : area().id, punyaku());
    const nama = (id) => DA.KECAMATAN.find((k) => k.id === id).nama;
    $('pokRows').innerHTML = list.map((p, i) =>
      `<tr${p.saya ? ' class="saya"' : ''}><td>${i + 1}</td><th scope="row">${esc(p.nama)}</th><td>${nama(p.kec)}</td><td>${fx(p.fcr)}</td>` +
      `<td>${p.nilai ? DA.kelas(p.nilai) : 'Belum dinilai'}</td><td>${p.anggota || '–'}</td></tr>`).join('') ||
      "<tr><td colspan='6'>Belum ada data pokdakan di kecamatan ini. Coba lihat semua daerah.</td></tr>";
    const n = num('anggota'), ok = n >= DA.ANGGOTA.min && n <= DA.ANGGOTA.max;
    $('anggotaInfo').textContent = !n ? '' : ok ? 'Jumlah anggota sesuai aturan (9–25 orang).'
      : 'Aturannya 9 sampai 25 anggota. Tanyakan ke penyuluh perikanan setempat.';
  }
  ['lingkup', 'anggota', 'nama'].forEach((id) => $(id).addEventListener('input', pokdakan));
  $('t7').addEventListener('click', pokdakan);
  document.addEventListener('sirkule:catat', pokdakan);

  // ---- QR scanner
  let stream = null, scanning = false;
  const video = $('qrVideo'), qrMsg = $('qrMsg');
  const canvas = document.createElement('canvas');
  const loadJsQr = () => window.jsQR ? Promise.resolve() : new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
    s.onload = ok; s.onerror = fail;
    document.head.appendChild(s);
  });
  async function baca(source, w, h) {
    if (!w || !h) return null;
    if ('BarcodeDetector' in window) {
      try {
        const found = await new BarcodeDetector({ formats: ['qr_code'] }).detect(source);
        if (found[0]) return found[0].rawValue;
      } catch (e) {}
    }
    await loadJsQr();
    const scale = Math.min(1, 1000 / Math.max(w, h));
    canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const found = window.jsQR(img.data, img.width, img.height);
    return found ? found.data : null;
  }
  function berhenti() {
    scanning = false;
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
    video.hidden = true; $('qrStop').hidden = true; $('qrStart').hidden = false;
  }
  // Only Sirkule codes are followed; any other QR content is shown as text, never opened.
  function hasil(text) {
    const m = String(text).match(/(?:#lacak\/|^)([A-Z]{2,4}(?:-[A-Z0-9]{1,8}){1,4})\/?$/i);
    if (!m) { qrMsg.textContent = 'Itu bukan QR kemasan Sirkule.'; return; }
    berhenti();
    qrMsg.textContent = 'Terbaca: ' + m[1].toUpperCase();
    location.hash = '#lacak/' + m[1].toUpperCase();
  }
  $('qrStart').addEventListener('click', async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    } catch (e) {
      qrMsg.textContent = 'Kamera tidak bisa dibuka. Izinkan akses kamera, atau pilih foto QR.';
      return;
    }
    video.srcObject = stream; video.hidden = false; $('qrStop').hidden = false; $('qrStart').hidden = true;
    await video.play();
    qrMsg.textContent = 'Arahkan kamera ke QR pada kemasan.';
    scanning = true;
    while (scanning) {
      try {
        const text = await baca(video, video.videoWidth, video.videoHeight);
        if (text && scanning) hasil(text);
      } catch (e) {
        berhenti();
        qrMsg.textContent = 'Pembaca QR gagal dimuat. Cek internet, lalu coba lagi.';
      }
      await new Promise((r) => setTimeout(r, 250));
    }
  });
  $('qrStop').addEventListener('click', () => { berhenti(); qrMsg.textContent = ''; });
  $('qrFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const img = await createImageBitmap(file);
      const text = await baca(img, img.width, img.height);
      if (text) hasil(text); else qrMsg.textContent = 'QR tidak terlihat di foto itu. Coba foto lebih dekat.';
    } catch (err) {
      qrMsg.textContent = 'Foto itu tidak bisa dibaca.';
    }
  });
  document.addEventListener('sirkule:page', (e) => { if (e.detail.page !== 'lacak') berhenti(); });

  // ---- Lele measuring: two taps on a reference of known length, two taps on the fish.
  const uk = $('ukCanvas'), ux = uk.getContext('2d');
  let foto = null, titik = [], cmTerakhir = 0;
  const faktor = () => +load(FAKTOR_KEY) || 1;
  const PETUNJUK = [
    'Ketuk ujung KIRI benda pembanding (kartu atau penggaris).',
    'Ketuk ujung KANAN benda pembanding.',
    'Ketuk ujung MULUT lele.',
    'Ketuk ujung EKOR lele.',
  ];
  function gambar() {
    if (!foto) return;
    ux.drawImage(foto, 0, 0, uk.width, uk.height);
    const r = Math.max(5, uk.width / 120);
    titik.forEach((p, i) => {
      ux.fillStyle = ux.strokeStyle = i < 2 ? '#FFC21A' : '#2EE6A6';
      ux.beginPath(); ux.arc(p.x, p.y, r, 0, 7); ux.fill();
      if (i % 2) { ux.lineWidth = r / 1.6; ux.beginPath(); ux.moveTo(titik[i - 1].x, titik[i - 1].y); ux.lineTo(p.x, p.y); ux.stroke(); }
    });
  }
  function tampil(cm, sumber) {
    cmTerakhir = cm;
    const g = DA.beratLele(cm, faktor());
    $('ukHasil').hidden = false;
    $('ukBesar').textContent = `${fx(cm, 1)} cm · sekitar ${fx(g, 0)} gram`;
    $('ukKet').textContent = `${sumber}. Kira-kira ${fx(1000 / g, 0)} ekor per kg, ${DA.ukuranPasar(g)}. Ini perkiraan, timbang untuk angka pasti.`;
  }
  function hitung() {
    const [a, b, c, d] = titik, jarak = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
    const ref = +$('ukRef').value, px = jarak(a, b);
    if (px < 10 || !(ref > 0)) { $('ukPetunjuk').textContent = 'Titik pembanding terlalu rapat. Tekan Ulangi titik.'; return; }
    tampil(jarak(c, d) / px * ref, 'Dihitung dari titik yang Anda tandai');
    $('ukPetunjuk').textContent = 'Selesai. Tekan Ulangi titik kalau mau menandai lagi.';
  }
  async function muat(file) {
    try { foto = await createImageBitmap(file); }
    catch (e) { $('ukPetunjuk').textContent = 'Foto itu tidak bisa dibaca.'; return; }
    const scale = Math.min(1, 1200 / Math.max(foto.width, foto.height));
    uk.width = Math.round(foto.width * scale); uk.height = Math.round(foto.height * scale);
    titik = []; uk.hidden = false; $('ukAlat').hidden = false; $('ukHasil').hidden = true;
    $('ukPetunjuk').textContent = PETUNJUK[0];
    gambar();
  }
  ['ukKamera', 'ukFile'].forEach((id) => $(id).addEventListener('change', (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) muat(file);
  }));
  uk.addEventListener('click', (e) => {
    if (titik.length >= 4) return;
    const box = uk.getBoundingClientRect();
    titik.push({ x: (e.clientX - box.left) * uk.width / box.width, y: (e.clientY - box.top) * uk.height / box.height });
    gambar();
    if (titik.length === 4) hitung(); else $('ukPetunjuk').textContent = PETUNJUK[titik.length];
  });
  $('ukUlang').addEventListener('click', () => { titik = []; $('ukHasil').hidden = true; $('ukPetunjuk').textContent = PETUNJUK[0]; gambar(); });
  $('ukAi').addEventListener('click', async () => {
    if (!foto) return;
    $('ukPetunjuk').textContent = 'AI sedang membaca foto…';
    titik = []; gambar();
    try {
      const out = await ai({ mode: 'ukur', image: uk.toDataURL('image/jpeg', 0.8).split(',')[1] });
      if (!out.cm) { $('ukPetunjuk').textContent = 'AI tidak menemukan lele dan pembandingnya. Tandai sendiri saja: ' + PETUNJUK[0]; return; }
      tampil(out.cm, 'Dibaca AI dari foto');
      $('ukPetunjuk').textContent = 'Kalau kurang pas, tandai sendiri titiknya.';
    } catch (e) {
      $('ukPetunjuk').textContent = e.message;
    }
  });
  $('ukKalibrasi').addEventListener('click', () => {
    const g = num('ukAsli');
    if (!cmTerakhir || !(g > 0)) return;
    const f = g / DA.beratLele(cmTerakhir);
    if (f < 0.4 || f > 2.5) { $('ukKet').textContent = 'Berat itu terlalu jauh dari perkiraan. Cek lagi panjang dan timbangannya.'; return; }
    store(FAKTOR_KEY, String(f));
    tampil(cmTerakhir, 'Sudah disesuaikan dengan timbangan Anda');
  });

  // ---- Kang Sule popup
  const panel = $('sulePanel'), fab = $('suleFab'), log = $('suleLog');
  const bubbleSule = (text, dari) => {
    const d = document.createElement('div');
    d.className = 'sm ' + dari;
    d.textContent = text;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  };
  const buka = (on) => {
    panel.hidden = !on;
    fab.setAttribute('aria-expanded', String(on));
    if (on && !log.childElementCount) {
      const pic = document.createElement('img');
      pic.src = 'assets/img/kang-sule.webp'; pic.alt = 'Kang Sule, maskot Sirkule'; pic.width = 120; pic.height = 160; pic.className = 'sule-pic';
      log.appendChild(pic);
      bubbleSule('Halo! Aku Kang Sule 👋 Tanya apa saja soal kolam lele atau pelet Sirkule ya.', 'bot');
    }
    if (on) $('suleInput').focus();
  };
  async function kirim(q) {
    q = q.trim();
    if (!q) return;
    bubbleSule(q, 'me');
    $('suleInput').value = '';
    const siap = DA.jawab(q);
    if (/cuaca|hujan/i.test(q)) {
      const k = DA.cariKecamatan(q) || area(), d = bubbleSule('Sebentar, aku cek cuacanya…', 'bot');
      try { d.textContent = DA.teksCuaca(k, await DA.cuaca(k)); }
      catch (e) { d.textContent = 'Cuaca belum bisa diambil sekarang.'; }
      log.scrollTop = log.scrollHeight;
      return;
    }
    if (!aiAktif) return bubbleSule(siap || 'Hmm, yang itu aku belum bisa jawab. Coba tanya soal harga, cara campur, cuaca, ukur lele, atau pokdakan. Atau chat tim lewat Telegram @sirkulebot.', 'bot');
    const d = bubbleSule('', 'bot');
    d.classList.add('ngetik'); d.setAttribute('aria-label', 'Kang Sule sedang mengetik'); d.innerHTML = '<i></i><i></i><i></i>';
    try { const j = (await ai({ mode: 'chat', q })).jawab; d.classList.remove('ngetik'); d.textContent = j || siap || 'Maaf, aku belum tahu jawabannya.'; }
    catch (e) { d.classList.remove('ngetik'); d.textContent = siap || e.message; }
    log.scrollTop = log.scrollHeight;
  }
  // Pertanyaan cepat menyesuaikan halaman yang sedang dibuka.
  const CEPAT = {
    beranda: [['Apa itu Sirkule?', 'Apa itu Sirkule?'], ['Harga', 'Berapa harganya?'], ['Cara campur', 'Bagaimana cara campurnya?'], ['Cuaca', 'Cuaca hari ini']],
    produk: [['Komposisi', 'Apa saja komposisi pelet Sirkule?'], ['Cara campur', 'Bagaimana cara campurnya?'], ['Harga', 'Berapa harganya?'], ['Ukuran kemasan', 'Ada kemasan ukuran berapa saja?']],
    lacak: [['Cara lacak', 'Bagaimana cara melacak batch pelet?'], ['Isi QR', 'Apa isi informasi di QR kemasan?'], ['Asal bahan', 'Dari mana asal bahan pelet Sirkule?']],
    aplikasi: [['Ukur lele', 'Bagaimana cara mengukur lele pakai kamera?'], ['Cuaca', 'Cuaca hari ini'], ['Hitung pakan', 'Bagaimana cara menghitung efisiensi pakan?'], ['Pokdakan', 'Apa itu Rapor Pokdakan?']],
    bisnis: [['Modal awal', 'Berapa kebutuhan modal awal?'], ['Target pasar', 'Siapa target pasar Sirkule?'], ['Margin', 'Berapa margin Sirkule?']]
  };
  const chips = panel.querySelector('.chips');
  const isiChip = (pg) => {
    chips.replaceChildren(...(CEPAT[pg] || CEPAT.beranda).map(([t, q]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = t;
      b.addEventListener('click', () => kirim(q));
      return b;
    }));
  };
  isiChip((location.hash.slice(1).split('/')[0]) || 'beranda');
  document.addEventListener('sirkule:page', (e) => isiChip(e.detail.page));
  fab.addEventListener('click', () => buka(panel.hidden));
  $('suleClose').addEventListener('click', () => { buka(false); fab.focus(); });
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { buka(false); fab.focus(); } });
  $('suleForm').addEventListener('submit', (e) => { e.preventDefault(); kirim($('suleInput').value); });
  document.querySelectorAll('[data-sule]').forEach((b) => b.addEventListener('click', () => kirim(b.dataset.sule)));

  // #aplikasi/ukur and #aplikasi/cuaca open the matching tab (used by the Telegram bot's buttons).
  const TAB = { ukur: 't9', cuaca: 't8', rapor: 't7' };
  const bukaTab = (page, param) => { if (page === 'aplikasi' && TAB[param]) $(TAB[param]).click(); };
  document.addEventListener('sirkule:page', (e) => bukaTab(e.detail.page, e.detail.param));
  const [page, param] = location.hash.slice(1).split('/');
  bukaTab(page, param);
  cuaca();
  pokdakan();
})();
