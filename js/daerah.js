// Shared by the website and the Telegram bot: areas, weather, Pokdakan comparison,
// fish weight estimate and Kang Sule's ready-made answers.
(function (root) {
  // Kecamatan in Kabupaten Bogor. Coordinates are approximate, good enough for a weather forecast.
  const KECAMATAN = [
    ["parung", "Parung", -6.422, 106.733],
    ["ciseeng", "Ciseeng", -6.448, 106.692],
    ["gunung-sindur", "Gunung Sindur", -6.383, 106.690],
    ["kemang", "Kemang", -6.500, 106.737],
    ["dramaga", "Dramaga", -6.577, 106.738],
    ["ciampea", "Ciampea", -6.557, 106.701],
    ["cibungbulang", "Cibungbulang", -6.578, 106.657],
    ["rumpin", "Rumpin", -6.446, 106.642],
    ["bojonggede", "Bojonggede", -6.495, 106.798],
    ["ciomas", "Ciomas", -6.605, 106.766],
    ["cibinong", "Cibinong", -6.482, 106.854],
    ["caringin", "Caringin", -6.715, 106.828],
  ].map(([id, nama, lat, lon]) => ({ id, nama, lat, lon }));

  // Free text such as "Desa Waru, Parung" still finds its kecamatan.
  function cariKecamatan(text) {
    const t = String(text || "").toLowerCase().replace(/[-\s]+/g, " ");
    return KECAMATAN.find((k) => t.includes(k.nama.toLowerCase())) || null;
  }

  // Open-Meteo: no key needed, free for non-commercial use.
  const cuacaUrl = (k) => "https://api.open-meteo.com/v1/forecast?latitude=" + k.lat + "&longitude=" + k.lon +
    "&current=temperature_2m,relative_humidity_2m,precipitation,weather_code" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum" +
    "&timezone=Asia%2FJakarta&forecast_days=3";

  function langit(code) {
    if (code >= 95) return "⛈️ Hujan petir";
    if (code >= 80) return "🌧️ Hujan lebat sesaat";
    if (code >= 61) return "🌧️ Hujan";
    if (code >= 51) return "🌦️ Gerimis";
    if (code >= 45) return "🌫️ Berkabut";
    if (code >= 2) return "⛅ Berawan";
    return "☀️ Cerah";
  }

  // General pond habits, not a measurement of the user's water.
  function saran(hari) {
    if (hari.peluang >= 70 || hari.hujan >= 20) {
      return "Hujan besar mungkin turun. Kurangi sedikit pakan, jangan beri pakan saat hujan deras, dan cek tinggi air supaya kolam tidak meluap.";
    }
    if (hari.max >= 33) return "Cuaca panas. Beri pakan pagi dan sore, jaga air cukup dalam, dan perhatikan ikan yang naik ke permukaan.";
    return "Cuaca cukup tenang. Beri pakan seperti biasa dan tetap lihat nafsu makan ikan.";
  }

  function ringkasCuaca(data) {
    const c = data.current, d = data.daily;
    const hari = d.time.map((tgl, i) => ({
      tgl, langit: langit(d.weather_code[i]),
      min: Math.round(d.temperature_2m_min[i]), max: Math.round(d.temperature_2m_max[i]),
      peluang: d.precipitation_probability_max[i] || 0, hujan: d.precipitation_sum[i] || 0,
    }));
    return {
      sekarang: { suhu: Math.round(c.temperature_2m), lembap: c.relative_humidity_2m, langit: langit(c.weather_code) },
      hari, saran: saran(hari[0]),
    };
  }

  async function cuaca(k) {
    const r = await fetch(cuacaUrl(k), { signal: AbortSignal.timeout(7000) });
    if (!r.ok) throw new Error("cuaca " + r.status);
    return ringkasCuaca(await r.json());
  }

  const namaHari = (tgl, i) => i === 0 ? "Hari ini" : i === 1 ? "Besok"
    : new Date(tgl + "T12:00:00+07:00").toLocaleDateString("id-ID", { weekday: "long", timeZone: "Asia/Jakarta" });

  function teksCuaca(k, w) {
    return `🌤️ Cuaca ${k.nama}, Kab. Bogor\nSekarang: ${w.sekarang.langit}, ${w.sekarang.suhu}°C, lembap ${w.sekarang.lembap}%\n\n` +
      w.hari.map((h, i) => `${namaHari(h.tgl, i)}: ${h.langit}, ${h.min}–${h.max}°C, peluang hujan ${h.peluang}%`).join("\n") +
      `\n\n💡 ${w.saran}\n\nPrakiraan dari Open-Meteo.`;
  }

  // Permen KP No. 28 Tahun 2024: a Pokdakan has 9 to 25 members (Pasal 7) and its class comes from
  // a score given by penyuluh, 60% general and 40% specific indicators (Pasal 27-28).
  const KELAS = [[250, "Pemula"], [500, "Lanjut"], [750, "Madya"], [1000, "Utama"]];
  const kelas = (nilai) => (KELAS.find(([batas]) => nilai <= batas) || KELAS[3])[1];
  const ANGGOTA = { min: 9, max: 25 };

  // Example data only: these groups are made up to show how the comparison works.
  const POKDAKAN = [
    ["Mina Jaya (contoh)", "parung", 14, 300, 1.12],
    ["Tirta Mandiri (contoh)", "parung", 11, 220, 1.21],
    ["Sumber Rejeki (contoh)", "ciseeng", 18, 540, 1.06],
    ["Lele Makmur (contoh)", "ciseeng", 12, 410, 1.15],
    ["Karya Tani Air (contoh)", "gunung-sindur", 10, 240, 1.19],
    ["Berkah Kolam (contoh)", "kemang", 16, 380, 1.09],
    ["Dramaga Sejahtera (contoh)", "dramaga", 21, 610, 1.04],
    ["Ciampea Bersama (contoh)", "ciampea", 13, 330, 1.14],
  ].map(([nama, kec, anggota, nilai, fcr]) => ({ nama, kec, anggota, nilai, fcr }));

  // Thriftiest (lowest FCR) first. kec "" means every area.
  const banding = (kec, milik) => POKDAKAN.concat(milik || []).filter((p) => !kec || p.kec === kec).sort((a, b) => a.fcr - b.fcr);

  function teksRapor(kec) {
    const area = KECAMATAN.find((k) => k.id === kec);
    const list = banding(area ? area.id : "");
    const nama = (id) => KECAMATAN.find((k) => k.id === id).nama;
    return `📊 Rapor Pokdakan (contoh)\n${area ? "Kecamatan " + area.nama : "Semua daerah"}\n\n` +
      (list.length ? list.map((p, i) => `${i + 1}. ${p.nama} · ${nama(p.kec)}\n   pakan ${p.fcr.toLocaleString("id-ID", { minimumFractionDigits: 2 })} kg per 1 kg ikan · kelas ${kelas(p.nilai)} · ${p.anggota} anggota`).join("\n")
        : "Belum ada data pokdakan di daerah ini.") +
      "\n\nSemakin kecil angka pakannya, semakin efisien. Kelas resmi ditentukan penilaian penyuluh (Permen KP 28/2024), bukan dari angka pakan ini.";
  }

  // Length-weight estimate for farmed catfish: W (g) = 0.0075 × L^3 (cm). Rough; calibrate with a scale.
  const beratLele = (cm, faktor) => 0.0075 * Math.pow(cm, 3) * (faktor || 1);
  const ukuranPasar = (gram) => gram < 70 ? "masih pembesaran" : gram <= 140 ? "sudah ukuran konsumsi" : "ukuran besar";

  // Ready-made answers for the web popup and the bot. Returns null when nothing matches.
  function jawab(tanya) {
    const t = " " + String(tanya || "").toLowerCase() + " ";
    const D = root.SIRKULE, I = D.inputs;
    const rp = (v) => "Rp" + Math.round(v).toLocaleString("id-ID");
    const ada = (re) => re.test(t);
    if (ada(/pokdakan|kelompok|rapor|kelas/)) return "Pokdakan adalah kelompok pembudidaya ikan dengan anggota 9 sampai 25 orang. Kelasnya (Pemula, Lanjut, Madya, Utama) ditentukan penilaian penyuluh. Perbandingan antar pokdakan ada di menu Rapor Pokdakan.";
    if (ada(/cuaca|hujan|panas/)) return "Buka menu Cuaca dan pilih kecamatan Anda untuk melihat prakiraan 3 hari beserta saran pemberian pakan.";
    if (ada(/ukur|timbang|panjang|berat|foto|kamera/)) return "Pakai menu Ukur lele: foto lele di samping kartu seukuran KTP, lalu tandai ujung kepala dan ekor. Hasilnya perkiraan panjang dan berat.";
    if (ada(/lacak|qr|batch|asal/)) return `Pindai QR pada kemasan lewat menu Lacak batch, atau ketik kode batch, contohnya ${D.batch.qrId}.`;
    if (ada(/campur|takaran|dosis|cara pakai/)) return `Campurkan sekitar ${I.porsi}% pelet Sirkule dengan ${100 - I.porsi}% pakan komersial. Mulailah dari jumlah kecil sambil memantau nafsu makan ikan.`;
    if (ada(/harga|berapa rupiah|mahal|murah/)) return `Perkiraan harga pelet Sirkule ${rp(I.hjual)} per kg, sedangkan pakan komersial sekitar ${rp(I.pabrik)} per kg.`;
    if (ada(/hemat|untung|irit|fcr/)) return "Gunakan menu Efisiensi pakan: isi jumlah panen, pakan, dan harga pakan Anda. FCR adalah jumlah pakan (kg) untuk menghasilkan 1 kg ikan; semakin kecil, semakin efisien.";
    if (ada(/bahan|maggot|dedak|protein|gizi|komposisi/)) return `Isinya dedak 50%, tepung maggot ${I.mag}%, dan bahan lain 20% (perekat, mineral, vitamin). Angka gizinya merupakan estimasi dari hitungan bahan.`;
    if (ada(/uji|coba|daftar|mitra|beli|pesan/)) return "Bisa. Tekan Ajukan uji kolam gratis, atau hubungi bot Telegram @sirkulebot. Tim akan membalas melalui Telegram.";
    if (ada(/halo|hai|pagi|siang|sore|malam|assalam/)) return "Halo, ada yang ingin ditanyakan seputar budidaya lele atau pelet Sirkule?";
    return null;
  }

  const api = { KECAMATAN, cariKecamatan, cuacaUrl, ringkasCuaca, cuaca, teksCuaca, namaHari, KELAS, kelas, ANGGOTA, POKDAKAN, banding, teksRapor, beratLele, ukuranPasar, jawab };
  root.DAERAH = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
