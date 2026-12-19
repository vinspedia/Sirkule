// Sirkule Telegram bot (prototype), runs as a Vercel function so no laptop is needed.
// Stateless on purpose: everything needed for the next step travels inside the button data,
// so nothing is stored and no database is required.
// Setup: set TELEGRAM_BOT_TOKEN in Vercel, redeploy, then open /api/telegram?setup=1 once.
const crypto = require("crypto");

globalThis.window = globalThis.window || {};
require("../js/data.js"); // same assumption numbers as the website
const D = globalThis.window.SIRKULE;

const SITE = "https://sirkule.vercel.app";
const SACK_KG = 25;
const MAX_KG = 100000;

const secretFor = (token) => crypto.createHash("sha256").update("sirkule-webhook:" + token).digest("hex");

const num = (v, digits = 2) => v.toLocaleString("id-ID", { maximumFractionDigits: digits });
const rp = (v) => "Rp" + Math.round(v).toLocaleString("id-ID");

// "1.100" is a thousand separator, "1,5" and "1.5" are decimals.
const toNumber = (s) => parseFloat(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s.replace(",", "."));
const NUM = "(\\d+(?:[.,]\\d+)*)";
const valid = (n) => Number.isFinite(n) && n > 0 && n <= MAX_KG;

function parse(text) {
  let rest = String(text || "").toLowerCase();
  const k = rest.match(/kolam\s+([a-z]|\d{1,2})\b/);
  const kolam = k ? k[1].toUpperCase() : "-";
  if (k) rest = rest.replace(k[0], " ");

  let tambah = null;
  const g = rest.match(new RegExp("(?:naik|tambah|bertambah|pertambahan)\\D{0,15}?" + NUM + "\\s*(?:kg|kilo)?"));
  if (g) { tambah = toNumber(g[1]); rest = rest.replace(g[0], " "); }

  let pakan = null;
  const p = rest.match(new RegExp(NUM + "\\s*(karung|sak|kg|kilo)"));
  if (p) pakan = toNumber(p[1]) * (p[2] === "karung" || p[2] === "sak" ? SACK_KG : 1);

  if (!valid(pakan)) return null;
  return { kolam, pakan, tambah: valid(tambah) ? tambah : null };
}

function fcrText(kolam, pakan, tambah) {
  const porsi = D.inputs.porsi / 100;
  const ransum = (1 - porsi) * D.inputs.pabrik + porsi * D.inputs.pend;
  const fcr = pakan / tambah;
  const biaya = fcr * ransum;
  const selisih = (D.inputs.pakan / D.inputs.panen) * D.inputs.pabrik - biaya;
  return `Kolam ${kolam}: pakan ${num(pakan)} kg, ikan naik ${num(tambah)} kg.\n` +
    `FCR ${num(fcr)} (kg pakan untuk 1 kg ikan).\n` +
    `Biaya pakan ${rp(biaya)} per kg ikan, ${selisih >= 0 ? "hemat" : "rugi"} ${rp(Math.abs(selisih))} dibanding pakan pabrik saja.\n\n` +
    `Hitungan memakai asumsi proposal (${D.inputs.porsi}% pelet pendamping), bukan hasil lapangan.`;
}

const btn = (text, data) => ({ text, callback_data: data });
const keyboard = (rows) => ({ inline_keyboard: rows });
const MENU = keyboard([
  [btn("📝 Catat pakan", "catat")],
  [btn("📊 Rapor Tetangga", "rapor")],
  [btn("📷 Foto lele", "foto"), btn("❓ Cara pakai", "bantuan")],
  [{ text: "Buka web Sirkule", url: SITE }],
]);
const POND = keyboard([
  [btn("Kolam A", "k:A"), btn("Kolam B", "k:B"), btn("Kolam C", "k:C")],
  [btn("⬅️ Kembali", "menu")],
]);
const BACK = keyboard([[btn("⬅️ Kembali", "menu")]]);
// Under a recorded result: these open a new message so the result stays in the chat.
const AFTER = keyboard([[btn("📝 Catat lagi", "baru:catat"), btn("Menu", "baru:menu")]]);

const WELCOME = "Halo, ini bot prototipe Sirkule.\nCatat pakan cukup pakai tombol, atau ketik misalnya: kolam A 2 karung";
const HELP = `Cara pakai:\n• Catat pakan lewat tombol.\n• Atau ketik: kolam A 2 karung (1 karung = ${SACK_KG} kg)\n` +
  "• Hitung FCR: kolam A pakan 120 kg ikan naik 100 kg\n\nPrototipe: catatan belum disimpan permanen.";
const RAPOR = "📊 Rapor Tetangga minggu ini (DATA CONTOH, bukan hasil lapangan)\n\n" +
  "Kampung A: FCR rata-rata 1,18\nKampung B: FCR rata-rata 1,09\nKampung C: FCR rata-rata 1,14\n\n" +
  "Tanpa nama pembudidaya. Makin kecil FCR, makin irit pakan.";
const PHOTO = "📷 Ukur bobot dari foto masih fase pilot: belum dibangun dan belum dikalibrasi.\n" +
  "Untuk sekarang timbang manual, lalu ketik: kolam A pakan 120 kg ikan naik 100 kg";
const VOICE = "🎙️ Pesan suara masih fase pilot. Untuk sekarang ketik atau pakai tombol Catat pakan.";

const confirm = (kolam, pakan, tambah) => ({
  text: `Kolam ${kolam}: pakan ${num(pakan)} kg` + (tambah ? `, ikan naik ${num(tambah)} kg` : "") + ".\nSudah benar?",
  reply_markup: keyboard([[btn("✅ Ya", `ya:${kolam}:${pakan}:${tambah || 0}`), btn("✏️ Ulangi", "catat")]]),
});

// Returns the reply for a button press.
function onButton(data) {
  const [cmd, kolam, a, b] = String(data || "").split(":");
  const pakan = Number(a), tambah = Number(b);
  if (cmd === "catat") return { text: "Kolam yang mana?", reply_markup: POND };
  if (cmd === "rapor") return { text: RAPOR, reply_markup: BACK };
  if (cmd === "foto") return { text: PHOTO, reply_markup: BACK };
  if (cmd === "bantuan") return { text: HELP, reply_markup: BACK };
  if (cmd === "k") {
    return {
      text: `Kolam ${kolam}: berapa pakannya?\nJumlah lain bisa diketik, misalnya: kolam ${kolam} 15 kg`,
      reply_markup: keyboard([
        [btn("5 kg", `p:${kolam}:5`), btn("10 kg", `p:${kolam}:10`)],
        [btn("1 karung (25 kg)", `p:${kolam}:25`), btn("2 karung (50 kg)", `p:${kolam}:50`)],
        [btn("⬅️ Kembali", "catat")],
      ]),
    };
  }
  if (cmd === "p" && valid(pakan)) return confirm(kolam, pakan);
  if (cmd === "ya" && valid(pakan)) {
    if (valid(tambah)) return { text: "✅ Tercatat (prototipe).\n\n" + fcrText(kolam, pakan, tambah), reply_markup: AFTER };
    return {
      text: `✅ Tercatat (prototipe): kolam ${kolam}, pakan ${num(pakan)} kg.\n\nMau hitung FCR? Ketik total pakan dan kenaikan bobot pada periode yang sama:\nkolam ${kolam === "-" ? "A" : kolam} pakan 120 kg ikan naik 100 kg`,
      reply_markup: AFTER,
    };
  }
  return { text: WELCOME, reply_markup: MENU };
}

// Returns the reply for an incoming message.
function onMessage(msg) {
  if (msg.photo) return { text: PHOTO, reply_markup: MENU };
  if (msg.voice || msg.audio) return { text: VOICE, reply_markup: MENU };
  const text = (msg.text || "").trim();
  const command = text.startsWith("/") ? text.slice(1).split(/[\s@]/)[0].toLowerCase() : "";
  if (command) return onButton(command === "start" ? "menu" : command);
  const p = parse(text);
  if (p) return confirm(p.kolam, p.pakan, p.tambah);
  return { text: "Belum terbaca. Contoh: kolam A 2 karung", reply_markup: MENU };
}

async function api(token, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await r.json();
  if (!json.ok) console.error("telegram", method, json.description);
  return json;
}

// A button press rewrites its own message so menus don't pile up in the chat.
async function onPress(token, cb) {
  await api(token, "answerCallbackQuery", { callback_query_id: cb.id });
  const chat_id = cb.message.chat.id, message_id = cb.message.message_id;
  const data = String(cb.data || "");
  if (data.startsWith("baru:")) {
    await api(token, "editMessageReplyMarkup", { chat_id, message_id, reply_markup: keyboard([]) });
    return api(token, "sendMessage", { chat_id, ...onButton(data.slice(5)) });
  }
  const reply = onButton(data);
  const out = await api(token, "editMessageText", { chat_id, message_id, ...reply });
  // Too old or deleted messages can't be edited; "not modified" is just a double tap.
  if (!out.ok && !/not modified/i.test(out.description || "")) await api(token, "sendMessage", { chat_id, ...reply });
}

module.exports = async (req, res) => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (req.method === "GET") {
    if (!token) return res.status(200).json({ configured: false });
    if (!(req.query && req.query.setup)) return res.status(200).json({ configured: true });
    // The URL is fixed, so calling this again can only point the bot back to this site.
    const out = await api(token, "setWebhook", {
      url: SITE + "/api/telegram",
      secret_token: secretFor(token),
      allowed_updates: ["message", "callback_query"],
    });
    return res.status(out.ok ? 200 : 502).json({ configured: true, webhook: out.ok, info: out.description });
  }
  if (req.method !== "POST") return res.status(405).end();
  if (!token || req.headers["x-telegram-bot-api-secret-token"] !== secretFor(token)) return res.status(401).end();

  // Always answer 200 once authenticated, otherwise Telegram keeps resending the same update.
  try {
    const update = req.body || {};
    const cb = update.callback_query;
    if (cb && cb.message) {
      await onPress(token, cb);
    } else if (update.message) {
      await api(token, "sendMessage", { chat_id: update.message.chat.id, ...onMessage(update.message) });
    }
  } catch (e) {
    console.error("telegram webhook", e.message);
  }
  return res.status(200).end();
};

Object.assign(module.exports, { parse, onButton, onMessage, secretFor });
