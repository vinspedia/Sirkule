// Optional AI (Google Gemini): Kang Sule's free-form answers and reading a lele photo.
// It stays off until GCP_SERVICE_ACCOUNT_JSON (Vertex AI, uses Google Cloud credit) or GEMINI_API_KEY is set in Vercel; the site works without it.
const crypto = require("crypto");
globalThis.window = globalThis.window || {};
require("../js/data.js");
const D = globalThis.window.SIRKULE;

// Service account JSON may be pasted as plain JSON or base64.
function sa() {
  const raw = process.env.GCP_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    const j = JSON.parse(raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8"));
    return j.client_email && j.private_key && j.project_id ? j : null;
  } catch { return null; }
}
const MODELS = () => process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : sa() ? ["gemini-3.5-flash-lite", "gemini-2.5-flash", "gemini-flash-latest"] : ["gemini-3.5-flash-lite", "gemini-flash-latest"];
let modelOk = null;
const LOKASI = ["global", "us-central1"];
const aktif = () => !!(sa() || process.env.GEMINI_API_KEY);

let token = { v: "", exp: 0 };
async function accessToken(acc) {
  const now = Math.floor(Date.now() / 1000);
  if (token.v && token.exp - 60 > now) return token.v;
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const head = b64({ alg: "RS256", typ: "JWT" });
  const claim = b64({ iss: acc.client_email, scope: "https://www.googleapis.com/auth/cloud-platform", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 });
  const sig = crypto.sign("RSA-SHA256", Buffer.from(head + "." + claim), acc.private_key).toString("base64url");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: head + "." + claim + "." + sig }),
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) { console.error("gcp token", r.status, (await r.text()).slice(0, 200)); throw new Error("ai"); }
  const out = await r.json();
  token = { v: out.access_token, exp: now + (out.expires_in || 3600) };
  return token.v;
}
const MAX_IMAGE = 3000000; // base64 characters

const konteks = () =>
  "Kamu Kang Sule, asisten Sirkule untuk peternak lele. Jawab dalam bahasa Indonesia sehari-hari yang sopan dan akrab (pakai aku dan kamu), tidak kaku, paling banyak 6 kalimat, tanpa tanda bintang atau format markdown. " +
  `Fakta Sirkule: pelet pendamping dari dedak 50%, tepung maggot ${D.inputs.mag}%, bahan lain 20%; dipakai sekitar ${D.inputs.porsi}% dari pakan, ` +
  `sisanya pakan komersial; perkiraan harga Rp${D.inputs.hjual} per kg. Angka gizi hanya perkiraan. ` +
  "Kemasan: karung 25 kg untuk pemakaian rutin dan pouch 1 kg untuk uji coba. " +
  "Pelacakan: tiap kemasan punya kode QR yang membuka halaman Lacak di web Sirkule; isinya nomor batch, asal bahan baku (misalnya sisa dapur), dan proses pengolahan. Batch di halaman Lacak masih contoh. " +
  "Bahan baku: limbah organik (sisa dapur) diolah maggot BSF, dicampur dedak padi lokal. " +
  "Ukur lele: di menu Aplikasi pengguna memotret lele dengan kamera, lalu web memperkirakan panjang dan berat. Hasilnya perkiraan dan bisa disesuaikan dengan timbangan. " +
  "Modal awal, margin, dan angka keuangan bisnis: jangan menyebut angka, arahkan tanya tim lewat Telegram @sirkulebot. " +
  "Jangan memperkenalkan diri atau menyapa 'Halo' di tiap jawaban; langsung jawab. Jangan memanggil pengguna 'Bos' atau 'Bosku'. " +
  "Untuk pertanyaan umum (budidaya lele: benih, kolam, air, pakan, penyakit, panen, jualan; juga pengetahuan umum lain), jawab dengan pengetahuanmu sendiri secara lengkap dan praktis. Jangan buru-buru bilang tidak tahu. " +
  "Kalau jawabanmu kisaran umum, sebut itu kisaran umum yang bisa beda tiap kolam. Untuk penyakit ikan atau obat, beri langkah aman dan sarankan tanya penyuluh perikanan bila parah. " +
  "Kalau pertanyaannya jauh dari lele dan Sirkule, jawab singkat lalu ajak kembali ke topik kolam. " +
  "Jangan pernah menyarankan memberi ikan pakan basi, busuk, atau berjamur, walau sedikit; jelaskan bahayanya. Jangan menyinggung keuangan atau tim Telegram bila tidak ditanya. " +
  "Kamu tidak bisa mencari di internet, jadi untuk berita atau harga pasar hari ini bilang terus terang kamu tidak bisa mengeceknya. " +
  "Khusus Sirkule (produk, harga, komposisi, hasil uji, layanan), pakai hanya fakta di atas; jangan mengarang angka atau hasil uji.";

async function gemini(parts, json) {
  const acc = sa();
  const auth = acc ? { authorization: "Bearer " + (await accessToken(acc)) } : { "x-goog-api-key": process.env.GEMINI_API_KEY };
  const list = modelOk ? [modelOk] : MODELS().flatMap((m) => (acc ? LOKASI : [""]).map((l) => [m, l]));
  let last = "";
  for (const [m, loc] of list) {
    const url = acc
      ? `https://${loc === "global" ? "" : loc + "-"}aiplatform.googleapis.com/v1/projects/${acc.project_id}/locations/${loc}/publishers/google/models/${m}:generateContent`
      : `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`;
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...auth },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: { ...(json ? { responseMimeType: "application/json" } : {}), ...(m.startsWith("gemini-2.5") ? { thinkingConfig: { thinkingBudget: 0 } } : {}) },
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (r.status === 404 && list.length > 1) { last = m; console.error("gemini 404", m, loc, (await r.text()).slice(0, 400)); continue; }
    if (!r.ok) { console.error("gemini", r.status, m, (await r.text()).slice(0, 200)); throw new Error("ai"); }
    modelOk = [m, loc];
    const out = await r.json();
    return (out.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
  }
  console.error("gemini no model available", last);
  throw new Error("ai");
}

const tanya = (q) => gemini([{ text: konteks() + "\n\nPertanyaan: " + String(q).slice(0, 400) }]);

// Length of one fish in a photo, measured against an ID-card sized reference (8.56 cm wide).
async function ukurFoto(data, mimeType = "image/jpeg") {
  const text = await gemini([
    { text: "Foto ini berisi ikan lele dan, sebagai pembanding, kartu seukuran KTP (lebar 8,56 cm) atau penggaris. " +
      "Perkirakan panjang total lele terbesar dari ujung mulut ke ujung ekor. Balas hanya JSON: " +
      '{"lele": true/false, "pembanding": true/false, "panjang_cm": angka atau null}.' },
    { inline_data: { mime_type: mimeType, data } },
  ], true);
  const out = JSON.parse(text);
  const cm = Number(out.panjang_cm);
  return { lele: !!out.lele, pembanding: !!out.pembanding, cm: out.lele && out.pembanding && cm >= 3 && cm <= 120 ? Math.round(cm * 10) / 10 : null };
}

// Per-instance limit so a public page can't quickly drain the owner's free quota.
const hits = new Map();
function kebanyakan(ip, now = Date.now()) {
  const list = (hits.get(ip) || []).filter((t) => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 500) hits.clear();
  return list.length > 8;
}

module.exports = async (req, res) => {
  if (req.method === "GET") return res.status(200).json({ aktif: aktif() });
  if (req.method !== "POST") return res.status(405).end();
  if (!aktif()) return res.status(503).json({ error: "AI belum diaktifkan." });
  if (kebanyakan(String(req.headers["x-forwarded-for"] || "").split(",")[0])) {
    return res.status(429).json({ error: "Terlalu sering. Coba lagi sebentar." });
  }
  const body = req.body || {};
  try {
    if (body.mode === "ukur" && typeof body.image === "string" && body.image.length <= MAX_IMAGE) {
      return res.status(200).json(await ukurFoto(body.image));
    }
    if (body.mode === "chat" && body.q) return res.status(200).json({ jawab: await tanya(body.q) });
    return res.status(400).json({ error: "Permintaan tidak dikenali." });
  } catch (e) {
    console.error("ai", e.message);
    return res.status(502).json({ error: "AI lagi gangguan. Coba lagi nanti." });
  }
};
Object.assign(module.exports, { aktif, tanya, ukurFoto, kebanyakan });
