// Run: node --test
const test = require("node:test");
const assert = require("node:assert");
const handler = require("../api/telegram.js");
const { parse, onButton, onMessage, secretFor } = handler;

test("parses feed messages", () => {
  assert.deepStrictEqual(parse("kolam A dikasih 2 karung"), { kolam: "A", pakan: 50, tambah: null });
  assert.deepStrictEqual(parse("Kolam b pakan 120 kg ikan naik 100 kg"), { kolam: "B", pakan: 120, tambah: 100 });
  assert.deepStrictEqual(parse("kolam 2 pakan 1.100 kg, naik 1.000 kg"), { kolam: "2", pakan: 1100, tambah: 1000 });
  assert.deepStrictEqual(parse("pakan 7,5 kg"), { kolam: "-", pakan: 7.5, tambah: null });
  assert.strictEqual(parse("halo"), null);
  assert.strictEqual(parse("pakan 0 kg"), null);
});

test("button flow ends with the website FCR formula", () => {
  const data = (reply) => reply.reply_markup.inline_keyboard.flat().map((b) => b.callback_data);
  assert.ok(data(onButton("catat")).includes("k:A"));
  assert.ok(data(onButton("k:A")).includes("p:A:50"));
  assert.ok(data(onButton("p:A:50")).includes("ya:A:50:0"));
  assert.match(onButton("ya:A:50:0").text, /belum tersimpan/);
  assert.match(onButton("ya:A:50:0", null, true).text, /Data berhasil dicatat/);
  const full = onButton("ya:B:120:100").text;
  assert.match(full, /FCR 1,2\)/);
  assert.match(full, /Rp13\.950 per kg ikan, lebih mahal Rp750 /); // 1.2 x 11625 vs 1.1 x 12000
});

test("commands, photo, voice, unknown text", () => {
  assert.match(onMessage({ text: "/start" }).text, /Halo/);
  assert.match(onMessage({ text: "/rapor@SirkuleBot" }).text, /\(contoh\)/);
  assert.match(onMessage({ photo: [{}] }).text, /belum bisa membaca ukurannya/);
  assert.match(onMessage({ voice: {} }).text, /belum bisa/);
  assert.match(onMessage({ text: "apa kabar" }).text, /belum memahami pesan itu/);
});

test("callback data fits Telegram's 64 byte limit", () => {
  const big = onMessage({ text: "kolam 12 pakan 99999,999 kg naik 99999,999 kg" });
  for (const b of big.reply_markup.inline_keyboard.flat()) assert.ok(Buffer.byteLength(b.callback_data) <= 64);
});

test("webhook rejects strangers, answers Telegram, sets itself up", async () => {
  const calls = [];
  global.fetch = async (url, opt) => {
    calls.push([url.split("/").pop(), JSON.parse(opt.body)]);
    return { json: async () => ({ ok: true }) };
  };
  const run = async (req) => {
    const res = { code: 0, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; } };
    await handler({ headers: {}, query: {}, ...req }, res);
    return res;
  };

  delete process.env.TELEGRAM_BOT_TOKEN;
  assert.deepStrictEqual((await run({ method: "GET" })).body, { configured: false });
  assert.strictEqual((await run({ method: "POST" })).code, 401);

  process.env.TELEGRAM_BOT_TOKEN = "test-token";
  assert.strictEqual((await run({ method: "POST", body: {} })).code, 401);
  assert.strictEqual(calls.length, 0);

  const headers = { "x-telegram-bot-api-secret-token": secretFor("test-token") };
  await run({ method: "POST", headers, body: { callback_query: { id: "1", data: "catat", message: { chat: { id: 5 } } } } });
  assert.deepStrictEqual(calls.map((c) => c[0]), ["answerCallbackQuery", "getChat", "editMessageText"]);
  assert.strictEqual(calls[2][1].chat_id, 5);

  const press = async (data, reply = { ok: true }) => {
    calls.length = 0;
    global.fetch = async (url, opt) => {
      const method = url.split("/").pop();
      calls.push([method, JSON.parse(opt.body)]);
      return { json: async () => (method === "editMessageText" ? reply : { ok: true }) };
    };
    await run({ method: "POST", headers, body: { callback_query: { id: "1", data, message: { message_id: 9, chat: { id: 5 } } } } });
    return calls.map((c) => c[0]).slice(1);
  };
  assert.deepStrictEqual(await press("k:A"), ["editMessageText"]);
  assert.strictEqual(calls[1][1].message_id, 9);
  assert.deepStrictEqual(await press("baru:catat"), ["editMessageReplyMarkup", "getChat", "sendMessage"]);
  assert.match(calls[3][1].text, /Kolam yang mana/);
  assert.deepStrictEqual(await press("menu", { ok: false, description: "message can't be edited" }), ["getChat", "editMessageText", "sendMessage"]);
  assert.deepStrictEqual(await press("menu", { ok: false, description: "Bad Request: message is not modified" }), ["getChat", "editMessageText"]);

  calls.length = 0;
  const setup = await run({ method: "GET", query: { setup: "1" } });
  assert.strictEqual(setup.body.webhook, true);
  assert.strictEqual(calls[0][1].url, "https://sirkule.vercel.app/api/telegram");
  delete process.env.TELEGRAM_BOT_TOKEN;
});

test("new user is asked about the pond, answers are kept in the pinned message", async () => {
  // A tiny fake Telegram chat: it remembers the pinned message like the real one.
  const sent = {};
  let pinned = null, nextId = 100, log = [];
  global.fetch = async (url, opt) => {
    const method = url.split("/").pop(), body = JSON.parse(opt.body);
    log.push([method, body]);
    let result = {};
    if (method === "sendMessage") { result = { message_id: ++nextId }; sent[nextId] = body.text; }
    if (method === "editMessageText") sent[body.message_id] = body.text;
    if (method === "pinChatMessage") pinned = body.message_id;
    if (method === "getChat") result = pinned ? { pinned_message: { message_id: pinned, text: sent[pinned] } } : {};
    return { json: async () => ({ ok: true, result }) };
  };
  process.env.TELEGRAM_BOT_TOKEN = "test-token";
  const headers = { "x-telegram-bot-api-secret-token": secretFor("test-token") };
  const res = { status() { return this; }, end() { return this; }, json() { return this; } };
  const post = async (body) => { log = []; await handler({ method: "POST", headers, query: {}, body }, res); };
  const say = (text) => post({ message: { chat: { id: 5 }, text } });
  const press = (data) => post({ callback_query: { id: "1", data, message: { message_id: 50, chat: { id: 5 } } } });
  const last = () => log[log.length - 1][1];
  const profile = () => handler.readProfile(sent[pinned]);

  await say("/start");
  assert.match(last().text, /\(1\/4\)/);
  assert.ok(pinned);
  await post({ message: { chat: { id: 5 }, pinned_message: {} } });
  assert.strictEqual(log.length, 0);
  await say("Asep");
  await say("Cibanteng");
  await say("banyak");
  assert.match(last().text, /\(3\/4\)/);
  await press("set:2:2");
  await press("set:2:4"); // old button: ignored
  await say("1.500");
  assert.deepStrictEqual(profile(), ["Asep", "Cibanteng", "2", "1.500"]);
  assert.match(last().text, /data Anda sudah tersimpan/);
  await say("/start");
  assert.match(last().text, /Halo Asep!/);

  await press("catat");
  const buttons = last().reply_markup.inline_keyboard.flat().map((b) => b.callback_data);
  assert.deepStrictEqual(buttons, ["k:A", "k:B", "menu"]);

  await press("ulang");
  assert.match(last().text, /\(1\/4\)/);
  await press("lewati");
  assert.deepStrictEqual(profile(), ["-", "-", "-", "-"]);
  await say("kolam A 2 karung");
  assert.match(last().text, /Sudah benar/);
  delete process.env.TELEGRAM_BOT_TOKEN;
});

test("trace shows the website's demo chain, labelled as demo", () => {
  const t = handler.trace().text;
  assert.match(t, /Contoh batch/);
  assert.match(t, /50 kg maggot kering/);
  assert.match(t, /166,7 kg pelet/);
  assert.match(onMessage({ text: "/lacak hrv-pka-a-2703" }).text, /👉 🎣 Panen/);
  assert.match(onMessage({ text: "/lacak XYZ" }).text, /belum ada/);
});

test("says saved only when Supabase accepts the row", async () => {
  process.env.TELEGRAM_BOT_TOKEN = "test-token";
  process.env.SUPABASE_URL = "https://db.example/";
  process.env.SUPABASE_SECRET_KEY = "sb_secret_test";
  let dbOk = true, rows = [], reply = "";
  global.fetch = async (url, opt = {}) => {
    if (url.startsWith("https://db.example/rest/v1/")) {
      assert.strictEqual(opt.headers.apikey, "sb_secret_test");
      assert.strictEqual(opt.headers.authorization, undefined);
      if (opt.method === "POST") rows.push(JSON.parse(opt.body));
      return { ok: dbOk, status: 500, text: async () => "boom", json: async () => [{ created_at: "2026-12-19T03:00:00Z", pond: "A", feed_kg: "50", gain_kg: null }] };
    }
    const body = JSON.parse(opt.body);
    if (body.text) reply = body.text;
    return { json: async () => ({ ok: true, result: {} }) };
  };
  const headers = { "x-telegram-bot-api-secret-token": secretFor("test-token") };
  const res = { status() { return this; }, end() { return this; }, json(b) { this.body = b; return this; } };
  const press = (data) => handler({ method: "POST", headers, query: {}, body: { callback_query: { id: "1", data, message: { message_id: 7, chat: { id: 5 } } } } }, res);

  await press("ya:A:50:0");
  assert.match(reply, /Data berhasil dicatat/);
  assert.deepStrictEqual(rows[0], { chat_id: 5, pond: "A", feed_kg: 50, gain_kg: null, source_key: "5:7" });
  await press("riwayat");
  assert.match(reply, /19 Des · Kolam A · pakan 50 kg/);
  dbOk = false;
  await press("ya:A:50:0");
  assert.match(reply, /belum tersimpan/);
  await press("riwayat");
  assert.match(reply, /belum bisa dibuka/);
  await handler({ method: "GET", headers: {}, query: {} }, res);
  assert.deepStrictEqual(res.body, { configured: true, database: false });
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SECRET_KEY;
});

test("website buttons reach the team chat, and never claim so when they don't", async () => {
  process.env.TELEGRAM_BOT_TOKEN = "test-token";
  let calls = [];
  global.fetch = async (url, opt) => {
    const method = url.split("/").pop(), body = JSON.parse(opt.body);
    calls.push({ method, ...body });
    return { json: async () => ({ ok: true, result: {} }) };
  };
  const headers = { "x-telegram-bot-api-secret-token": secretFor("test-token") };
  const res = { status() { return this; }, end() { return this; }, json() { return this; } };
  const run = (body) => { calls = []; return handler({ method: "POST", headers, query: {}, body }, res); };
  const msg = (text) => ({ message: { message_id: 1, chat: { id: 5 }, text } });
  const press = (from) => ({ callback_query: { id: "1", data: "kirim:uji", from, message: { message_id: 7, chat: { id: 5 } } } });
  const last = () => calls[calls.length - 1].text;

  await run(msg("/start uji"));
  assert.match(last(), /uji kolam gratis/);
  assert.strictEqual(calls.length, 1);
  await run(msg("/idku"));
  assert.match(last(), /ID chat ini: 5/);

  delete process.env.TEAM_CHAT_ID;
  await run(press({ first_name: "Asep", username: "asep" }));
  assert.match(last(), /belum dapat diteruskan/);
  process.env.TEAM_CHAT_ID = "-100";
  await run(press({ first_name: "Asep" }));
  assert.match(last(), /username/);
  assert.ok(!calls.some((c) => c.chat_id === "-100"));
  await run(press({ first_name: "Asep", username: "asep" }));
  assert.match(calls.find((c) => c.chat_id === "-100").text, /@asep/);
  assert.match(last(), /sudah diteruskan ke tim/);
  delete process.env.TEAM_CHAT_ID;
  delete process.env.TELEGRAM_BOT_TOKEN;
});

test("weather, Rapor Pokdakan, measuring and ready answers", () => {
  const DA = require("../js/daerah.js");
  assert.strictEqual(DA.cariKecamatan("Desa Waru, Parung").id, "parung");
  assert.strictEqual(DA.cariKecamatan("Cibanteng"), null);
  assert.deepStrictEqual([250, 251, 501, 751].map(DA.kelas), ["Pemula", "Lanjut", "Madya", "Utama"]);
  const parung = DA.banding("parung");
  assert.ok(parung.every((p) => p.kec === "parung") && parung[0].fcr <= parung[1].fcr);
  assert.match(onButton("rapor", ["Asep", "Parung", "2", "500"]).text, /Kecamatan Parung/);
  assert.match(onButton("rapor:semua", ["Asep", "Parung", "2", "500"]).text, /Semua daerah/);
  for (const b of onButton("daerah").reply_markup.inline_keyboard.flat()) assert.ok(Buffer.byteLength(b.callback_data) <= 64);
  assert.match(onButton("ukur").reply_markup.inline_keyboard[0][0].web_app.url, /#aplikasi\/ukur$/);
  assert.strictEqual(Math.round(DA.beratLele(25)), 117);
  assert.match(onMessage({ text: "berapa harganya?" }).text, /Rp10\.500/);
  assert.deepStrictEqual(handler.readProfile("📋 Data kolam kamu\nNama: A\nKampung: Kemang\nJumlah kolam: 1\nIkan per kolam: 500"), ["A", "Kemang", "1", "500"]);
  const w = DA.ringkasCuaca({ current: { temperature_2m: 27.2, relative_humidity_2m: 90, weather_code: 95 },
    daily: { time: ["2026-12-19"], weather_code: [95], temperature_2m_min: [23], temperature_2m_max: [31], precipitation_probability_max: [94], precipitation_sum: [12] } });
  assert.match(DA.teksCuaca(DA.KECAMATAN[0], w), /Hujan petir[\s\S]*Kurangi sedikit pakan/);
});

test("AI endpoint stays off without a key and limits repeated calls", async () => {
  const AI = require("../api/ai.js");
  delete process.env.GEMINI_API_KEY;
  const run = async (req) => {
    const res = { status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; } };
    await AI({ headers: {}, ...req }, res);
    return res;
  };
  assert.deepStrictEqual((await run({ method: "GET" })).body, { aktif: false });
  assert.strictEqual((await run({ method: "POST", body: { mode: "chat", q: "hai" } })).code, 503);

  process.env.GEMINI_API_KEY = "test";
  global.fetch = async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"lele":true,"pembanding":true,"panjang_cm":24.96}' }] } }] }) });
  assert.strictEqual((await run({ method: "POST", body: { mode: "ukur", image: "abc" } })).body.cm, 25);
  assert.strictEqual([...Array(9)].map(() => AI.kebanyakan("x", 1000)).pop(), true);
  delete process.env.GEMINI_API_KEY;
});
