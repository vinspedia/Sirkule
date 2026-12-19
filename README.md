# Sirkule web

Situs statis untuk Sirkule: pelet pendamping lele dari maggot BSF dan dedak lokal Bogor. Tanpa build dan tanpa dependensi npm.

## Struktur
- `index.html`: 6 halaman dengan routing hash (`#beranda`, `#aplikasi`, `#lacak`, `#lacak/<ID>`, `#produk`, `#bisnis`, `#tentang`)
- `css/style.css`: semua gaya halaman
- `js/app.js`: kalkulator, chat catat pakan, Tanya AI, routing
- `js/lacak.js`: demo traceability batch (data fiktif) dan QR
- `js/produk3d.js`: tampilan 3D karung, pouch, dan pelet (three.js r128, dimuat saat perlu), dipakai di Beranda dan Produk; `js/logo-data.js` logo untuk label 3D
- `js/data.js`: satu sumber semua angka asumsi dan model keuangan
- `js/bisnis.js`: BMC interaktif dan ringkasan keuangan
- `assets/`: logo, favicon, foto kolam, foto produk

## Menjalankan
Buka `index.html` di browser, atau sajikan folder ini lewat hosting statis (Vercel, GitHub Pages).

## Catatan
- Semua angka berasal dari asumsi proposal dan model keuangan, dan data halaman Lacak adalah simulasi.
- Tanya AI dan penyimpanan catatan memakai `window.claude` (runtime artefak claude.ai). Di hosting lain keduanya nonaktif, sementara kalkulator tetap jalan.
- Library eksternal: Google Fonts, qrcodejs 1.0.0 dan three.js r128 dari cdnjs.

## Bot Telegram (prototipe)
`api/telegram.js` berjalan sebagai fungsi Vercel (catatan pakan disimpan di Supabase bila `SUPABASE_URL` dan `SUPABASE_SECRET_KEY` diisi; tabel: `supabase/schema.sql`). Pasang:
1. Buat bot di `@BotFather`, simpan tokennya di Vercel → Settings → Environment Variables sebagai `TELEGRAM_BOT_TOKEN`.
2. Redeploy, lalu buka `https://sirkule.vercel.app/api/telegram?setup=1` sekali.

Tes: `node --test`.


Permintaan dari tombol web (uji kolam, kerja sama) diteruskan ke chat di env `TEAM_CHAT_ID`. Kirim `/idku` ke bot (atau di grup tim) untuk mendapat angkanya.

## Fitur cuaca, Rapor Pokdakan, QR, ukur lele, dan Kang Sule
- `js/daerah.js` dipakai web dan bot: daftar kecamatan, cuaca Open-Meteo (tanpa key, gratis untuk non-komersial), data contoh pokdakan, rumus perkiraan berat lele, jawaban siap pakai.
- `api/ai.js` (opsional): isi env `GEMINI_API_KEY` di Vercel lalu redeploy supaya Kang Sule menjawab bebas dan foto lele dibaca otomatis. Tanpa key, ukur lele dengan menandai titik. Model bisa diganti lewat `GEMINI_MODEL`.
- Kelas pokdakan mengikuti Permen KP No. 28 Tahun 2024 (9–25 anggota; Pemula, Lanjut, Madya, Utama).
