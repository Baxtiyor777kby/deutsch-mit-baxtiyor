const PLATFORM = "https://deutsch-mit-baxtiyor.vercel.app";
const CHANNEL = "@telc_mit_baxtiyor";
const CHANNEL_URL = "https://t.me/telc_mit_baxtiyor";

const practice = [
  { prompt: "Ich fahre mit ___ Bus zur Arbeit.", options: ["der", "den", "dem"], correct: 2,
    note: "Mit doim Dativ bilan keladi. Der Bus → mit dem Bus." },
  { prompt: "Ich bleibe heute zu Hause, ___ ich krank bin.", options: ["denn", "weil", "trotzdem"], correct: 1,
    note: "Weil sababni bildiradi. Ergash gapda tuslangan fe’l (bin) oxirida turadi." },
  { prompt: "Der Termin passt mir nicht. Könnten wir ihn ___?", options: ["bestehen", "verschieben", "verbringen"], correct: 1,
    note: "Einen Termin verschieben — uchrashuvni boshqa vaqtga ko‘chirmoq." },
  { prompt: "Obwohl es regnet, ___ wir spazieren.", options: ["gehen", "wir gehen", "zu gehen"], correct: 0,
    note: "Ergash gap boshida kelsa, undan keyin bosh gapning fe’li keladi: Obwohl es regnet, gehen wir spazieren." },
  { prompt: "Kelajakdagi uchrashuvni «intiqlik bilan kutyapman» deyish uchun qaysi predlog kerak? Ich freue mich ___ unser Treffen.", options: ["über", "mit", "auf"], correct: 2,
    note: "Sich auf etwas freuen — kelajakdagi voqeani xursandchilik bilan kutmoq." },
  { prompt: "Qaysi javob bilan taklifni qabul qilasiz?", options: ["Leider bin ich verhindert.", "Gern, ich bin dabei!", "Können wir absagen?"], correct: 1,
    note: "Gern, ich bin dabei! — Bajonidil, men ham qatnashaman! Bu taklifni qabul qilishning tabiiy usuli." },
];

const menu = { text: "← Bosh menyu", callback_data: "home" };
const button = (text, callback_data) => ({ text, callback_data });
const letters = ["A", "B", "C"];

function escapeHtml(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function openApp(text, path, privateChat) {
  const url = new URL(path, PLATFORM).href;
  return privateChat ? { text, web_app: { url } } : { text, url };
}

function home(firstName, privateChat) {
  return {
    text: `🇩🇪 <b>Deutsch mit Baxtiyor</b>\n\nSalom, ${escapeHtml(firstName)}! Bugun nimani mashq qilamiz?\n\nStudiyada gapirish, yozish va tinglashni mashq qiling. Tezkor testni shu chatning o‘zida yechishingiz mumkin.`,
    rows: [
      [openApp("📚 Deutschstudio’ni ochish", "/", privateChat)],
      [openApp("telc B1", "/?exam=B1", privateChat), openApp("telc B2", "/?exam=B2", privateChat)],
      [button("⚡ B1 tezkor mashq", "q:0")],
      [button("❔ Yordam", "help"), { text: "📢 Kanal", url: CHANNEL_URL }],
    ],
  };
}

function helpPage() {
  return {
    text: "<b>Qayerdan boshlayman?</b>\n\n📘 <b>telc B1 / B2</b> — tanlangan daraja uchun imtihon mashqlari.\n⚡ <b>Tezkor mashq</b> — javobni bosing va o‘zbekcha izohni o‘qing.\n🚀 <b>Ilovani ochish</b> — darajangizni tanlang. Momente lug‘atlari, Sprechen va Schreiben mashqlari shu yerda.\n\n/menu — bosh menyu\n/mashq — tezkor mashq\n/help — yordam",
    rows: [[button("⚡ Mashqni boshlash", "q:0")], [menu]],
  };
}

function practicePage(index, choice) {
  const item = practice[index];
  const intro = `<b>B1 · Tezkor mashq · ${index + 1}/${practice.length}</b>\n\n${escapeHtml(item.prompt)}`;
  if (choice === undefined) {
    return {
      text: intro,
      rows: [...item.options.map((answer, i) => [button(`${letters[i]}. ${answer}`, `a:${index}:${i}`)]), [menu]],
    };
  }
  const verdict = choice === item.correct ? "✅ To‘g‘ri!" : `Siz tanladingiz: ${escapeHtml(item.options[choice])}`;
  const explanation = `${verdict}\n<b>Javob:</b> ${escapeHtml(item.options[item.correct])}\n${escapeHtml(item.note)}`;
  const last = index + 1 === practice.length;
  return {
    text: `${intro}\n\n${explanation}${last ? "\n\nMashq tugadi. Barakalla!" : ""}`,
    rows: [[last ? button("↻ Qayta ishlash", "q:0") : button("Keyingi savol →", `q:${index + 1}`)], [menu]],
  };
}

function gatedPage() {
  return {
    text: "<b>Deutsch mit Baxtiyor</b>\n\nMashqlarga kirish uchun kanalga obuna bo‘ling va shu yerda obunani tekshiring.",
    rows: [[{ text: "📢 Kanalni ochish", url: CHANNEL_URL }], [button("✅ Obunani tekshirish", "check_sub")]],
  };
}

function pageFor(action, name, privateChat) {
  if (action === "help") return helpPage();
  const match = /^(q|a):(\d{1,2})(?::([0-2]))?$/.exec(action);
  if (match && Number(match[2]) < practice.length && ((match[1] === "a") === (match[3] !== undefined))) {
    return practicePage(Number(match[2]), match[3] === undefined ? undefined : Number(match[3]));
  }
  return home(name, privateChat);
}

async function telegram(token, method, payload) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    signal: AbortSignal.timeout(6000),
  });
  const data = await response.json();
  if (response.ok && data.ok) return data.result;
  if (method === "editMessageText" && data.error_code === 400 && /message is not modified/i.test(data.description || "")) return;
  const error = new Error(method);
  error.status = data.error_code || response.status;
  throw error;
}

async function membership(token, userId) {
  try {
    const member = await telegram(token, "getChatMember", { chat_id: CHANNEL, user_id: userId });
    if (["creator", "administrator", "member"].includes(member.status)) return "member";
    if (member.status === "restricted") return member.is_member ? "member" : "guest";
    if (["left", "kicked"].includes(member.status)) return "guest";
  } catch {
    // Keep the existing bot’s access policy when Telegram cannot confirm membership.
  }
  return "unknown";
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(200).send("Bot webhook ishlayapti");
  const token = process.env.BOT_TOKEN;
  if (!token) return res.status(500).json({ error: "BOT_TOKEN topilmadi" });
  const body = req.body || {};
  const cb = body.callback_query;
  const message = cb ? cb.message : body.message;
  const from = cb ? cb.from : message?.from;
  if (!message?.chat || !from?.id) return res.status(200).json({ ok: true });
  try {
    if (cb) {
      // A tap on an already-expired button can still be followed by a valid menu update.
      try { await telegram(token, "answerCallbackQuery", { callback_query_id: cb.id }); } catch { /* best effort */ }
    }
    const command = (message.text || "").trim().split(/[\s@]/, 1)[0].toLowerCase();
    const action = cb ? cb.data : ({ "/help": "help", "/mashq": "q:0" })[command];
    const state = await membership(token, from.id);
    const page = state === "guest" ? gatedPage()
      : pageFor(action || "home", from.first_name || "do‘stim", message.chat.type === "private");
    const payload = {
      chat_id: message.chat.id, text: page.text, parse_mode: "HTML",
      reply_markup: { inline_keyboard: page.rows },
    };
    if (cb) payload.message_id = message.message_id;
    await telegram(token, cb ? "editMessageText" : "sendMessage", payload);
  } catch (error) {
    console.error("Telegram xabarini yangilashda xato", error.status || "network");
    if (![400, 403].includes(error.status)) return res.status(503).json({ ok: false });
  }
  return res.status(200).json({ ok: true });
}
