// Sirkule Telegram bot (prototype), runs as a Vercel function so no laptop is needed.
// Feed steps travel inside the button data, and each user's pond data lives in a message the bot
// pins in that user's own chat (read back with getChat). Confirmed feed logs are saved in Supabase
// when SUPABASE_URL and SUPABASE_SECRET_KEY are set (table: supabase/schema.sql).
// Setup: set TELEGRAM_BOT_TOKEN in Vercel, redeploy, then open /api/telegram?setup=1 once.
const crypto = require("crypto");

globalThis.window = globalThis.window || {};
require("../js/data.js"); // same assumption numbers as the website
const D = globalThis.window.SIRKULE;
const DA = require("../js/daerah.js");
const AI = require("./ai.js");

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

// New users answer these once, in order.
const FIELDS = [
  { label: "Nama", ask: "Boleh saya tahu nama Anda? 😊" },
  { label: "Kecamatan", alias: "Kampung", ask: "Kolamnya di kecamatan mana nih? 🏡", choices: ["Parung", "Ciseeng", "Gunung Sindur", "Kemang", "Dramaga", "Ciampea"] },
  { label: "Jumlah kolam", ask: "Ada berapa kolam lelenya? 🐟", choices: ["1", "2", "3", "4"], max: 50 },
  { label: "Ikan per kolam", ask: "Satu kolam isinya kira-kira berapa ekor?", choices: ["500", "1.000", "2.000", "3.000"], max: 1000000 },
];
const HEADER = "📋 Data kolam kamu";
const EMPTY = "…";
const newProfile = () => FIELDS.map(() => EMPTY);
const profileText = (v) => HEADER + "\n" + FIELDS.map((f, i) => `${f.label}: ${v[i]}`).join("\n");
const nextField = (v) => v.indexOf(EMPTY);

function readProfile(text) {
  if (!String(text || "").startsWith(HEADER)) return null;
  const lines = text.split("\n");
  return FIELDS.map((f) => {
    // alias: the label used by profiles pinned before the field was renamed.
    const label = [f.label, f.alias].find((x) => x && lines.some((l) => l.startsWith(x + ": ")));
    return label ? lines.find((l) => l.startsWith(label + ": ")).slice(label.length + 2) : EMPTY;
  });
}

// Returns the cleaned answer, or null when it can't be used.
function clean(i, raw) {
  const text = String(raw || "").replace(/\s+/g, " ").trim().slice(0, 30);
  if (!text || text === EMPTY) return null;
  if (!FIELDS[i].max) return text;
  const m = text.match(new RegExp(NUM));
  const n = m ? toNumber(m[1]) : NaN;
  return Number.isInteger(n) && n > 0 && n <= FIELDS[i].max ? n.toLocaleString("id-ID") : null;
}

function question(values) {
  const i = nextField(values), f = FIELDS[i];
  const rows = [];
  for (let n = 0; f.choices && n < f.choices.length; n += f.max ? 4 : 3) {
    rows.push(f.choices.slice(n, n + (f.max ? 4 : 3)).map((c) => btn(c, `set:${i}:${c}`)));
  }
  rows.push([btn("Lewati dulu", "lewati")]);
  return {
    text: `(${i + 1}/${FIELDS.length}) ${f.ask}` + (!f.choices ? "\nKetik jawaban Anda." : f.max ? "\nTekan tombol atau ketik angkanya." : "\nTekan tombol, atau ketik kalau tidak ada."),
    reply_markup: keyboard(rows),
  };
}

function fcrText(kolam, pakan, tambah) {
  const porsi = D.inputs.porsi / 100;
  const ransum = (1 - porsi) * D.inputs.pabrik + porsi * D.inputs.pend;
  const fcr = pakan / tambah;
  const biaya = fcr * ransum;
  const selisih = (D.inputs.pakan / D.inputs.panen) * D.inputs.pabrik - biaya;
  return `Kolam ${kolam}: pakan ${num(pakan)} kg, ikan tambah berat ${num(tambah)} kg.\n\n` +
    `🐟 Untuk 1 kg ikan, habis ${num(fcr)} kg pakan (FCR ${num(fcr)}).\n` +
    `💰 Ongkos pakannya ${rp(biaya)} per kg ikan, ${selisih >= 0 ? "lebih hemat" : "lebih mahal"} ${rp(Math.abs(selisih))} dari pakan komersial saja.\n\n` +
    "Ini masih perkiraan, belum hasil uji kolam.";
}

// Feed logs. Every function reports failure instead of throwing, so the bot never claims
// "saved" unless the database confirmed it.
const dbKey = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const dbReady = () => !!(process.env.SUPABASE_URL && dbKey());

async function db(query, options = {}) {
  if (!dbReady()) return null;
  const key = dbKey();
  // Legacy service_role keys are JWTs and also go in Authorization; new sb_secret_ keys don't.
  const auth = key.startsWith("eyJ") ? { authorization: "Bearer " + key } : {};
  try {
    const r = await fetch(process.env.SUPABASE_URL.replace(/\/+$/, "") + "/rest/v1/" + query, {
      ...options,
      headers: { apikey: key, "content-type": "application/json", ...auth, ...options.headers },
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) { console.error("supabase", r.status, (await r.text()).slice(0, 200)); return null; }
    return r;
  } catch (e) {
    console.error("supabase", e.message);
    return null;
  }
}

const saveLog = async (row) => !!(await db("feed_logs?on_conflict=source_key", {
  method: "POST",
  headers: { prefer: "resolution=ignore-duplicates,return=minimal" },
  body: JSON.stringify(row),
}));

async function history(chat_id) {
  const r = await db(`feed_logs?select=created_at,pond,feed_kg,gain_kg&chat_id=eq.${Number(chat_id)}&order=created_at.desc&limit=5`);
  if (!r) return { text: "⚠️ Riwayat belum bisa dibuka. Penyimpanan belum aktif atau lagi gangguan.", reply_markup: BACK };
  const rows = await r.json();
  if (!rows.length) return { text: "🧾 Belum ada catatan tersimpan. Silakan catat pakan terlebih dahulu.", reply_markup: BACK };
  const day = (t) => new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
  return {
    text: "🧾 5 catatan terakhir Anda:\n\n" + rows.map((x) =>
      `${day(x.created_at)} · Kolam ${x.pond} · pakan ${num(Number(x.feed_kg))} kg` +
      (x.gain_kg ? ` · ikan naik ${num(Number(x.gain_kg))} kg` : "")).join("\n"),
    reply_markup: BACK,
  };
}

// Same demo batch and formulas as the website's Lacak page (js/lacak.js). Fictional data.
function trace(raw) {
  const I = D.inputs, B = D.batch;
  const dry = (B.waste * I.rend) / 100 / D.freshToDry;
  const chain = [
    ["WST-270104-01", "♻️ Limbah organik", `${num(B.waste)} kg sisa dapur SPPG, Dramaga, sudah dipilah`],
    ["BSF-2701-A", "🪰 Maggot BSF", `${num(dry, 1)} kg maggot kering`],
    ["FB-2701-03", "🏭 Produksi pelet", `${num(dry / (I.mag / 100), 1)} kg pelet (maggot ${I.mag}%)`],
    ["DST-2701-07", "🚚 Distribusi", `${num(B.sentKg)} kg ke pokdakan mitra`],
    ["FEED-PKA-A", "🐟 Dipakai di kolam", `${num(B.sentKg)} kg pelet Sirkule (${I.porsi}% pakan), Kolam A`],
    ["HRV-PKA-A-2703", "🎣 Panen", `ikan tambah ${num(B.gainKg)} kg. Menunggu timbang ulang`],
  ];
  const id = String(raw || B.qrId).trim().toUpperCase();
  if (!chain.some((c) => c[0] === id)) {
    return { text: `Kode ${id.slice(0, 30)} belum ada. Coba: /lacak ${B.qrId}`, reply_markup: BACK };
  }
  return {
    text: `🔎 Jejak ${id}\nContoh batch\n\n` +
      chain.map(([code, stage, detail]) => `${code === id ? "👉 " : ""}${stage}\n${code}\n${detail}`).join("\n⬇️\n"),
    reply_markup: keyboard([[{ text: "Lihat di web", url: `${SITE}/#lacak/${id}` }], [btn("⬅️ Kembali", "menu")]]),
  };
}

const btn = (text, data) => ({ text, callback_data: data });
const keyboard = (rows) => ({ inline_keyboard: rows });
const MENU = keyboard([
  [btn("📝 Catat pakan", "catat")],
  [btn("🧾 Riwayat", "riwayat"), btn("🔎 Lacak pakan", "lacak")],
  [btn("📊 Rapor Pokdakan", "rapor"), btn("🌤️ Cuaca", "cuaca")],
  [btn("📏 Ukur lele", "ukur"), btn("📋 Data kolam", "data")],
  [btn("🐟 Minta uji kolam gratis", "uji")],
  [btn("❓ Bantuan", "bantuan")],
  [{ text: "Buka web Sirkule", url: SITE }],
]);
const BACK = keyboard([[btn("⬅️ Kembali", "menu")]]);
// Under a recorded result: these open a new message so the result stays in the chat.
const AFTER = keyboard([[btn("📝 Catat lagi", "baru:catat"), btn("Menu", "baru:menu")]]);

// One button per pond the user said they have (up to 6 fit nicely).
function pondKeyboard(profile) {
  const count = profile ? toNumber(profile[2]) : NaN;
  const ponds = "ABCDEF".slice(0, count > 0 ? Math.min(count, 6) : 3).split("");
  const rows = [];
  for (let i = 0; i < ponds.length; i += 3) rows.push(ponds.slice(i, i + 3).map((k) => btn("Kolam " + k, "k:" + k)));
  rows.push([btn("⬅️ Kembali", "menu")]);
  return keyboard(rows);
}

// Greets by name once we know it.
const welcome = (profile) => {
  const name = profile && profile[0] !== EMPTY && profile[0] !== "-" ? " " + profile[0] : "";
  return `Halo${name}! 👋 Kang Sule di sini.\nHari ini mau ngapain?`;
};
const HELP = `Cara menggunakan Kang Sule:\n1. Tekan Catat pakan, pilih kolam, pilih jumlah.\n2. Atau ketik: kolam A 2 karung (1 karung = ${SACK_KG} kg)\n` +
  "3. Ingin tahu efisiensi pakan? Ketik: kolam A pakan 120 kg ikan naik 100 kg\n4. Lihat catatan Anda: /riwayat. Lacak asal pakan: /lacak FB-2701-03\n\nCatatan tersimpan setelah muncul pesan \"Data berhasil dicatat\".";
// web_app opens the measuring page inside Telegram (private chats only).
const UKUR = {
  text: "📏 Ukur lele\n1. Taruh lele di samping KTP atau penggaris.\n2. Foto lurus dari atas.\n3. Tekan tombol di bawah, buka fotonya, lalu tandai ujung kartu dan ujung lele.",
  reply_markup: keyboard([[{ text: "📷 Buka alat ukur", web_app: { url: SITE + "/#aplikasi/ukur" } }], [btn("⬅️ Kembali", "menu")]]),
};
const area = (profile) => profile && DA.cariKecamatan(profile[1]);
const areaButtons = (cmd) => {
  const rows = [];
  for (let i = 0; i < DA.KECAMATAN.length; i += 3) rows.push(DA.KECAMATAN.slice(i, i + 3).map((k) => btn(k.nama, `${cmd}:${k.id}`)));
  rows.push([btn("⬅️ Kembali", "menu")]);
  return keyboard(rows);
};
// Rapor for one kecamatan, with a way to see the others.
const rapor = (id) => ({
  text: DA.teksRapor(id),
  reply_markup: keyboard([[btn("Pilih daerah", "daerah"), btn("Semua daerah", "rapor:semua")], [btn("⬅️ Kembali", "menu")]]),
});
async function cuaca(id) {
  const k = DA.KECAMATAN.find((x) => x.id === id);
  if (!k) return { text: "Mau lihat cuaca kecamatan mana? 🌤️", reply_markup: areaButtons("cuaca") };
  const reply_markup = keyboard([[btn("Ganti daerah", "cuaca:pilih")], [btn("⬅️ Kembali", "menu")]]);
  try {
    return { text: DA.teksCuaca(k, await DA.cuaca(k)), reply_markup };
  } catch (e) {
    console.error("cuaca", e.message);
    return { text: "⚠️ Cuaca belum bisa diambil. Coba lagi sebentar ya.", reply_markup };
  }
}
const PHOTO = "📷 Fotonya sudah masuk, tetapi saya belum bisa membaca ukurannya secara otomatis.\nBuka alat ukur, lalu tandai lele di foto itu.";
const VOICE = "🎙️ Maaf, saya belum bisa memproses pesan suara. Silakan ketik pesan atau gunakan tombol 🙏";

// Requests from the website's buttons (t.me/sirkulebot?start=uji|mitra). They go to the team chat
// named in TEAM_CHAT_ID (send /idku in that chat to get the number).
const REQUESTS = { uji: "uji kolam gratis", mitra: "kerja sama" };

const askTeam = (kind) => ({
  text: `Mau ajukan ${REQUESTS[kind]}? 🙌\nSaya akan meneruskan nama Telegram dan data kolam Anda ke tim Sirkule.`,
  reply_markup: keyboard([[btn("📨 Kirim ke tim", "kirim:" + kind)], [btn("⬅️ Batal", "menu")]]),
});

async function sendRequest(token, kind, from = {}, profile) {
  if (!from.username) {
    return { text: "Tim memerlukan username Telegram untuk membalas Anda. Buat dulu di Pengaturan Telegram, lalu tekan tombol web lagi.", reply_markup: BACK };
  }
  const team = process.env.TEAM_CHAT_ID;
  const sent = team && await api(token, "sendMessage", {
    chat_id: team,
    text: `📥 Permintaan ${REQUESTS[kind]}\nDari: ${from.first_name || ""} (@${from.username})` + (profile ? "\n\n" + profileText(profile) : ""),
  });
  return sent && sent.ok
    ? { text: "✅ Permintaan sudah diteruskan ke tim. Balasan akan dikirim melalui Telegram.", reply_markup: BACK }
    : { text: "⚠️ Permintaan belum dapat diteruskan. Silakan coba lagi nanti.", reply_markup: BACK };
}

const confirm = (kolam, pakan, tambah) => ({
  text: `Kolam ${kolam}: pakan ${num(pakan)} kg` + (tambah ? `, ikan tambah berat ${num(tambah)} kg` : "") + ".\nSudah benar?",
  reply_markup: keyboard([[btn("✅ Ya", `ya:${kolam}:${pakan}:${tambah || 0}`), btn("✏️ Ulangi", "catat")]]),
});

// Returns the reply for a button press. `saved` is true only when the database confirmed the log.
function onButton(data, profile, saved) {
  const [cmd, kolam, a, b] = String(data || "").split(":");
  const pakan = Number(a), tambah = Number(b);
  if (cmd === "catat") return { text: "Kolam yang mana nih? 🐟", reply_markup: pondKeyboard(profile) };
  if (Object.hasOwn(REQUESTS, cmd)) return askTeam(cmd);
  if (cmd === "lacak") return trace(kolam);
  if (cmd === "rapor") {
    const mine = area(profile);
    return rapor(kolam === "semua" ? "" : kolam || (mine && mine.id));
  }
  if (cmd === "daerah") return { text: "Rapor kecamatan mana? 📍", reply_markup: areaButtons("rapor") };
  if (cmd === "ukur" || cmd === "foto") return UKUR;
  if (cmd === "bantuan") return { text: HELP, reply_markup: BACK };
  if (cmd === "data") {
    return {
      text: profile ? profileText(profile) : "Data kolam belum diisi.",
      reply_markup: keyboard([[btn("✏️ Isi ulang", "ulang"), btn("⬅️ Kembali", "menu")]]),
    };
  }
  if (cmd === "k") {
    return {
      text: `Kolam ${kolam}: pakan yang diberikan berapa?\nJika jumlahnya berbeda, ketik angkanya, misalnya: kolam ${kolam} 15 kg`,
      reply_markup: keyboard([
        [btn("5 kg", `p:${kolam}:5`), btn("10 kg", `p:${kolam}:10`)],
        [btn("1 karung (25 kg)", `p:${kolam}:25`), btn("2 karung (50 kg)", `p:${kolam}:50`)],
        [btn("⬅️ Kembali", "catat")],
      ]),
    };
  }
  if (cmd === "p" && valid(pakan)) return confirm(kolam, pakan);
  if (cmd === "ya" && valid(pakan)) {
    const status = saved ? "✅ Data berhasil dicatat." : "⚠️ Angka sudah terbaca, tetapi belum tersimpan.";
    if (valid(tambah)) return { text: status + "\n\n" + fcrText(kolam, pakan, tambah), reply_markup: AFTER };
    return {
      text: `${status}\nKolam ${kolam}, pakan ${num(pakan)} kg.\n\nIngin tahu efisiensi pakannya? Ketik total pakan dan tambahan berat ikan, misalnya:\nkolam ${kolam === "-" ? "A" : kolam} pakan 120 kg ikan naik 100 kg`,
      reply_markup: AFTER,
    };
  }
  return { text: welcome(profile), reply_markup: MENU };
}

const UNKNOWN = "Maaf, saya belum memahami pesan itu 😅 Silakan ketik, misalnya: kolam A 2 karung";

// Returns the reply for an incoming message.
function onMessage(msg, profile) {
  if (msg.photo) return { text: PHOTO, reply_markup: UKUR.reply_markup };
  if (msg.voice || msg.audio) return { text: VOICE, reply_markup: MENU };
  const text = (msg.text || "").trim();
  const command = text.startsWith("/") ? text.slice(1).split(/[\s@]/)[0].toLowerCase() : "";
  if (command === "lacak") return trace(text.split(/\s+/)[1]);
  if (command) return onButton(command === "start" ? "menu" : command, profile);
  const p = parse(text);
  if (p) return confirm(p.kolam, p.pakan, p.tambah);
  const siap = DA.jawab(text);
  return { text: siap || UNKNOWN, reply_markup: MENU };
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

// ok is false only when Telegram can't be asked; then nobody is pushed into the questions.
async function loadProfile(token, chat_id) {
  const out = await api(token, "getChat", { chat_id });
  const pin = out.ok && out.result && out.result.pinned_message;
  return { ok: !!out.ok, values: pin ? readProfile(pin.text) : null, message_id: pin && pin.message_id };
}

async function startProfile(token, chat_id) {
  const values = newProfile();
  await api(token, "sendMessage", { chat_id, text: "Halo! 👋 Saya Kang Sule, asisten digital budidaya Sirkule.\nUntuk memulai, ada 4 pertanyaan singkat tentang kolam Anda." });
  const sent = await api(token, "sendMessage", { chat_id, text: profileText(values) });
  if (sent.ok) await api(token, "pinChatMessage", { chat_id, message_id: sent.result.message_id, disable_notification: true });
  await api(token, "sendMessage", { chat_id, ...question(values) });
}

const saveProfile = (token, chat_id, p) =>
  api(token, "editMessageText", { chat_id, message_id: p.message_id, text: profileText(p.values) });

const afterSave = (values) => nextField(values) >= 0
  ? question(values)
  : { text: "Terima kasih, data Anda sudah tersimpan 🙌\nApa yang ingin dilakukan selanjutnya?", reply_markup: MENU };

// Replies that need the internet: weather, reading a photo, free questions.
async function reply(token, msg, profile) {
  const text = (msg.text || "").trim();
  if (/^\/riwayat\b/i.test(text)) return history(msg.chat.id);
  if (/^\/?cuaca\b|\bcuaca\b|\bhujan\b/i.test(text)) {
    const k = DA.cariKecamatan(text) || area(profile);
    return cuaca(k && k.id);
  }
  if (msg.photo && AI.aktif()) return readPhoto(token, msg.photo);
  const out = onMessage(msg, profile);
  if (out.text === UNKNOWN && text && AI.aktif()) {
    try {
      const jawab = await AI.tanya(text);
      if (jawab) return { text: jawab, reply_markup: MENU };
    } catch (e) { console.error("ai", e.message); }
  }
  return out;
}

async function readPhoto(token, sizes) {
  // Telegram sends several sizes; the biggest one under about 1280px is enough.
  const pick = [...sizes].reverse().find((p) => Math.max(p.width, p.height) <= 1280) || sizes[0];
  try {
    const file = await api(token, "getFile", { file_id: pick.file_id });
    const r = await fetch(`https://api.telegram.org/file/bot${token}/${file.result.file_path}`, { signal: AbortSignal.timeout(8000) });
    const out = await AI.ukurFoto(Buffer.from(await r.arrayBuffer()).toString("base64"));
    if (!out.cm) return { text: "Lele dan benda pembandingnya belum terlihat jelas. Foto lurus dari atas dengan KTP di samping lele.", reply_markup: UKUR.reply_markup };
    const gram = DA.beratLele(out.cm);
    return {
      text: `📏 Panjang kira-kira ${num(out.cm, 1)} cm, berat sekitar ${num(gram, 0)} gram (${DA.ukuranPasar(gram)}).\nDibaca AI Google Gemini dari foto, jadi masih perkiraan. Timbang untuk angka pasti.`,
      reply_markup: UKUR.reply_markup,
    };
  } catch (e) {
    console.error("foto", e.message);
    return { text: PHOTO, reply_markup: UKUR.reply_markup };
  }
}

async function onText(token, msg) {
  if (msg.pinned_message) return; // Telegram's own "pinned a message" notice
  const chat_id = msg.chat.id;
  // Before the pond questions, so a website button isn't swallowed by onboarding.
  const [first = "", payload] = (msg.text || "").trim().split(/\s+/);
  const command = first.toLowerCase().split("@")[0];
  if (command === "/idku") return api(token, "sendMessage", { chat_id, text: "ID chat ini: " + chat_id });
  const kind = command === "/start" ? payload : command.slice(1);
  if (Object.hasOwn(REQUESTS, kind)) return api(token, "sendMessage", { chat_id, ...askTeam(kind) });
  const p = await loadProfile(token, chat_id);
  if (p.ok && !p.values) return startProfile(token, chat_id);
  const i = p.values ? nextField(p.values) : -1;
  if (i < 0) {
    return api(token, "sendMessage", { chat_id, ...await reply(token, msg, p.values) });
  }
  const answer = (msg.text || "").startsWith("/") ? null : clean(i, msg.text);
  if (answer === null) return api(token, "sendMessage", { chat_id, ...question(p.values) });
  p.values[i] = answer;
  await saveProfile(token, chat_id, p);
  return api(token, "sendMessage", { chat_id, ...afterSave(p.values) });
}

// A button press rewrites its own message so menus don't pile up in the chat.
async function onPress(token, cb) {
  await api(token, "answerCallbackQuery", { callback_query_id: cb.id });
  const chat_id = cb.message.chat.id, message_id = cb.message.message_id;
  let data = String(cb.data || "");
  const fresh = data.startsWith("baru:");
  if (fresh) {
    data = data.slice(5);
    await api(token, "editMessageReplyMarkup", { chat_id, message_id, reply_markup: keyboard([]) });
  }
  const send = (reply) => api(token, "sendMessage", { chat_id, ...reply });
  const rewrite = async (reply) => {
    const out = await api(token, "editMessageText", { chat_id, message_id, ...reply });
    // Too old or deleted messages can't be edited; "not modified" is just a double tap.
    if (!out.ok && !/not modified/i.test(out.description || "")) await send(reply);
  };
  const show = fresh ? send : rewrite;

  const [cmd, field, value] = data.split(":");
  if (cmd === "kirim" && Object.hasOwn(REQUESTS, field)) {
    const who = await loadProfile(token, chat_id);
    return show(await sendRequest(token, field, cb.from, who.values));
  }
  const needsProfile = ["menu", "catat", "data", "ulang", "set", "lewati", "rapor", "cuaca"].includes(cmd);
  const p = needsProfile ? await loadProfile(token, chat_id) : { values: null };
  if (cmd === "set" || cmd === "lewati" || cmd === "ulang") {
    if (!p.values) return startProfile(token, chat_id);
    const i = nextField(p.values);
    if (cmd === "ulang") p.values = newProfile();
    else if (cmd === "lewati") p.values = p.values.map((v) => (v === EMPTY ? "-" : v));
    // A button from an older question must not overwrite a different field.
    else if (i >= 0 && Number(field) === i && clean(i, value) !== null) p.values[i] = clean(i, value);
    else return show(afterSave(p.values));
    await saveProfile(token, chat_id, p);
    return show(afterSave(p.values));
  }
  if (cmd === "riwayat") return show(await history(chat_id));
  if (cmd === "cuaca") {
    const mine = area(p.values);
    return show(await cuaca(field === "pilih" ? null : field || (mine && mine.id)));
  }
  let saved = false;
  if (cmd === "ya") {
    const [, pond, feed, gain] = data.split(":");
    if (valid(Number(feed))) {
      saved = await saveLog({
        chat_id, pond, feed_kg: Number(feed), gain_kg: valid(Number(gain)) ? Number(gain) : null,
        source_key: `${chat_id}:${message_id}`,
      });
    }
  }
  return show(onButton(data, p.values, saved));
}

module.exports = async (req, res) => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (req.method === "GET") {
    if (!token) return res.status(200).json({ configured: false });
    if (!(req.query && req.query.setup)) {
      const database = dbReady() ? { database: !!(await db("feed_logs?select=id&limit=1")) } : {};
      return res.status(200).json({ configured: true, ...database });
    }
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
      await onText(token, update.message);
    }
  } catch (e) {
    console.error("telegram webhook", e.message);
  }
  return res.status(200).end();
};

Object.assign(module.exports, { parse, onButton, onMessage, readProfile, secretFor, trace });
