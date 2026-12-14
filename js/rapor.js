// Rapor Kolam, penyuluh verification and SPPG impact report (demo, stored in this browser only).
(function () {
  const KEY = 'sirkule-demo-catatan';
  let daily = [];
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved) { entries.push(...saved.entries); daily = saved.daily; }
  } catch (e) {}

  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ entries: entries.filter((e) => !e.contoh), daily })); } catch (e) {}
  };
  const mine = (list) => list.filter((e) => e.mitra === $('nama').value.trim());
  const sum = (list, key) => list.reduce((a, x) => a + (+x[key] || 0), 0);

  function render() {
    const logs = mine(entries), days = mine(daily), stock = Math.max(1, num('tebar'));
    const dead = sum(days, 'mati'), gain = sum(logs, 'tambah'), fcr = gain ? sum(logs, 'pakan') / gain : 0;
    const checked = logs.length && logs.every((e) => e.verified);
    $('rapor').innerHTML = [
      [pc(Math.max(0, (stock - dead) / stock * 100)), `sintasan (mati ${dead} dari ${stock} ekor)`],
      [fcr ? fx(fcr) : '–', 'FCR: kg pakan per kg ikan'],
      [fcr ? rp(fcr * S.ransum) : '–', 'biaya pakan per kg ikan'],
      [checked ? 'Terverifikasi' : 'Dilaporkan', `status data · pakan harian ${fx(sum(days, 'pakan'), 0)} kg`]
    ].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('');

    const officer = window.sirkuleUser && window.sirkuleUser.role === 'Penyuluh';
    $('verif').innerHTML = logs.map((e) => {
      const status = e.verified ? "<span class='tst ok'>Terverifikasi</span>"
        : officer ? `<button type="button" class="chip" data-v="${e.t}">Verifikasi</button>`
          : "<span class='tst wait'>Dilaporkan</span>";
      return `<tr><td>${esc(e.kolam)}</td><td>${fx(+e.pakan, 0)}</td><td>${fx(+e.tambah, 0)}</td><td>${fx(+e.fcr)}</td><td>${status}</td></tr>`;
    }).join('') || "<tr><td colspan='5'>Belum ada catatan. Kirim dari tab Catat kolam, lalu balas YA.</td></tr>";

    const D = window.SIRKULE, waste = D.batch.waste, dried = waste * D.inputs.rend / 100 / D.freshToDry;
    const kg = (n) => fx(n, 0) + ' kg';
    $('dampakRows').innerHTML = [
      ['Batch', D.batch.qrId],
      ['Sisa makanan diolah', kg(waste)],
      ['Maggot kering', kg(dried)],
      ['Pelet pendamping', kg(dried / (D.inputs.mag / 100))],
      ['Kasgot (pupuk)', kg(waste * D.kasgotPerWaste)],
      ['Target 2029', '1.956 ton sisa makanan per tahun']
    ].map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('');
  }

  document.addEventListener('sirkule:harian', (e) => { daily.push(e.detail); save(); render(); });
  document.addEventListener('sirkule:catat', () => { save(); render(); });
  document.addEventListener('sirkule:user', render);
  $('verif').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-v]');
    if (!b) return;
    const entry = entries.find((e) => String(e.t) === b.dataset.v);
    if (entry) { entry.verified = true; save(); render(); }
  });
  ['tebar', 'nama'].forEach((id) => $(id).addEventListener('input', render));
  $('t7').addEventListener('click', render);
  $('cetak').addEventListener('click', () => { document.body.classList.add('cetak'); window.print(); });
  window.addEventListener('afterprint', () => document.body.classList.remove('cetak'));
  renderLog();
  render();
})();
