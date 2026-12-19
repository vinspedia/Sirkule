// Optional AI (Google Gemini): Kang Sule's free-form answers and reading a lele photo.
// It stays off until GEMINI_API_KEY is set in Vercel; the site works without it.
globalThis.window = globalThis.window || {};
require("../js/data.js");
const D = globalThis.window.SIRKULE;

const MODEL = () => process.env.GEMINI_MODEL || "gemini-flash-latest";
const aktif = () => !!process.env.GEMINI_API_KEY;
const MAX_IMAGE = 3000000; // base64 characters

const konteks = () =>
  "Kamu Kang Sule, asisten Sirkule untuk peternak lele. Jawab dalam bahasa Indonesia yang profesional namun ramah, menyapa dengan kata Anda, paling banyak 4 kalimat. " +
  `Fakta Sirkule: pelet pendamping dari dedak 50%, tepung maggot ${D.inputs.mag}%, bahan lain 20%; dipakai sekitar ${D.inputs.porsi}% dari pakan, ` +
  `sisanya pakan pabrik; perkiraan harga Rp${D.inputs.hjual} per kg. Angka gizi hanya perkiraan. ` +
  "Jangan mengarang angka atau hasil uji. Kalau tidak tahu, bilang tidak tahu. Tolak dengan sopan pertanyaan di luar budidaya ikan dan Sirkule.";

async function gemini(parts, json) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL()}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      generationConfig: json ? { responseMimeType: "application/json" } : {},
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) { console.error("gemini", r.status, (await r.text()).slice(0, 200)); throw new Error("ai"); }
  const out = await r.json();
  return (out.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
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
