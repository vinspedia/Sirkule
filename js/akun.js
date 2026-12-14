// Simulated (demo only) sign-in: no real account, no message sent.
(function () {
  const KEY = 'sirkule-demo-user';
  const bar = document.querySelector('header.top > div');
  if (!bar) return;
  let user = null, pending = null;
  try { user = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'lg-btn';
  bar.appendChild(btn);
  const dlg = document.createElement('dialog');
  dlg.className = 'lg-dlg';
  dlg.setAttribute('aria-label', 'Masuk (simulasi)');
  document.body.appendChild(dlg);

  const label = () => { btn.textContent = user ? user.role : 'Masuk'; };
  const save = (u) => {
    user = u;
    try { u ? sessionStorage.setItem(KEY, JSON.stringify(u)) : sessionStorage.removeItem(KEY); } catch (e) {}
    label();
    window.sirkuleUser = u;
    document.dispatchEvent(new Event('sirkule:user'));
  };
  const el = (tag, props, parent = dlg) => parent.appendChild(Object.assign(document.createElement(tag), props));
  const action = (text, fn, cls) => el('button', { type: 'button', textContent: text, onclick: fn, className: cls || '' });

  function home() {
    dlg.textContent = '';
    if (user) {
      el('h3', { textContent: 'Sudah masuk' });
      el('p', { textContent: `${user.role} · ${user.id} · lewat ${user.method} (simulasi)` });
      action('Keluar', () => { save(null); home(); });
    } else {
      el('h3', { textContent: 'Masuk ke Sirkule' });
      el('p', { textContent: 'Simulasi prototipe: tidak ada akun asli yang dibuat dan tidak ada data yang dikirim.' });
      const role = el('select', { ariaLabel: 'Peran' });
      ['Admin tim', 'Penyuluh', 'SPPG', 'Mitra', 'Ketua pokdakan'].forEach((r) => el('option', { textContent: r }, role));
      action('Lanjut dengan Google (demo)', () => { save({ role: role.value, id: 'akun.demo@gmail.com', method: 'Google' }); home(); });
      action('Lanjut dengan email', () => ask(role.value, 'Email', 'email', 'nama@contoh.com', /^[^@\s]+@[^@\s]+\.[^@\s]+$/));
      action('Lanjut dengan nomor WhatsApp', () => ask(role.value, 'WhatsApp', 'tel', '08xxxxxxxxxx', /^(\+?62|0)8\d{7,12}$/));
    }
    action('Tutup', () => dlg.close());
  }

  function ask(role, method, type, hint, rule) {
    dlg.textContent = '';
    el('h3', { textContent: 'Masuk dengan ' + method });
    const input = el('input', { type, placeholder: hint, ariaLabel: method });
    const msg = el('p', { textContent: 'Gunakan data contoh saja.' });
    action('Kirim kode', () => {
      const value = input.value.replace(/[\s-]/g, '');
      if (!rule.test(value)) { msg.textContent = 'Format ' + method + ' belum benar.'; return; }
      const id = method === 'Email' ? value[0] + '***' + value.slice(value.indexOf('@')) : '****' + value.slice(-4);
      pending = { role, id, method, code: String(100000 + Math.floor(Math.random() * 900000)) };
      verify();
    }, 'pri');
    action('Kembali', home);
  }

  function verify() {
    dlg.textContent = '';
    el('h3', { textContent: 'Masukkan kode' });
    el('p', { textContent: `Simulasi: tidak ada pesan terkirim. Kode demo: ${pending.code}` });
    const input = el('input', { inputMode: 'numeric', maxLength: 6, ariaLabel: 'Kode 6 angka' });
    const msg = el('p', { textContent: '' });
    action('Verifikasi', () => {
      if (input.value !== pending.code) { msg.textContent = 'Kode tidak cocok.'; return; }
      save({ role: pending.role, id: pending.id, method: pending.method });
      home();
    }, 'pri');
    action('Kembali', home);
  }

  btn.onclick = () => { home(); dlg.showModal(); };
  save(user);
})();
