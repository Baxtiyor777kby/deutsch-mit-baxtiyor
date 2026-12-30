import { dailyNoun, findNouns, isNounQuery } from '../studio/artikel.js';
import { lookupArticle } from '../lib/artikel-service.js';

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
    text: `🇩🇪 <b>Deutsch mit Baxtiyor</b>\n\nSalom, ${escapeHtml(firstName)}!\n\n<i>Ovoz yoki matn bilan gapiring. Nemischa javob oling va xatolaringizni o‘zbekcha tushunib oling.</i>\n\nArtikl, tarjima va misol uchun <code>Buch</code> kabi ot yuboring.`,
    rows: [
      [openApp("🎙 Sprechen studiyasi", "/?open=speak", privateChat)],
      [openApp("⏱ B1 Sprechen Sprint", "/?open=sprint", privateChat), openApp("📚 Barcha mashqlar", "/", privateChat)],
      [openApp("telc B1", "/?exam=B1", privateChat), openApp("telc B2", "/?exam=B2", privateChat)],
      [button("🔎 Artikel", "artikel"), button("📖 Kun so‘zi", "daily_word")],
      [button("⚡ B1 tezkor mashq", "q:0"), openApp("🔒 Video darsliklar", "/?open=videos", privateChat)],
      [button("❔ Yordam", "help"), { text: "📢 Kanal", url: CHANNEL_URL }],
    ],
  };
}

function helpPage() {
  return {
    text: "<b>Qayerdan boshlayman?</b>\n\n🎙 <b>Sprechen</b> — nemischa, o‘zbekcha yoki ruscha savol va javoblar.\n⏱ <b>B1 Sprechen Sprint</b> — telc og‘zaki mashqining uch qismi.\n📘 <b>telc B1 / B2</b> — tanlangan daraja uchun imtihon mashqlari.\n⚡ <b>Tezkor mashq</b> — javobni bosing va o‘zbekcha izohni o‘qing.\n🚀 <b>Ilovani ochish</b> — darajangizni tanlang. Momente lug‘atlari, Sprechen va Schreiben mashqlari shu yerda.\n\n/menu — bosh menyu\n/sprechen — gapirish studiyasi\n/sprint — B1 vaqtli mashq\n/mashq — tezkor mashq\n/artikel Buch — artikl va tarjima\n/kun — kun so‘zi\n/help — yordam",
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

function articleCard(entries, ai = false) {
  return entries.map(entry => [
    `<b>${escapeHtml(entry.article)} ${escapeHtml(entry.word)}</b> — ${escapeHtml(entry.uz)}`,
    entry.plural ? `Ko‘plik: <b>die ${escapeHtml(entry.plural)}</b>` : "",
    `🇩🇪 ${escapeHtml(entry.deExample)}`,
    `🇺🇿 ${escapeHtml(entry.uzExample)}`,
  ].filter(Boolean).join("\n")).join("\n\n") + (ai ? "\n\nManba: AI lug‘ati" : "");
}

function articleHelp() {
  return {
    text: "<b>Artikel · der / die / das</b>\n\nChatga bitta nemischa ot yozing. Masalan: <code>buch</code>. Artikli, o‘zbekcha tarjimasi va misol gap keladi.\n\nIkki so‘zli ot uchun <code>/artikel öffentliche Verkehrsmittel</code> kabi buyruqdan foydalaning.",
    rows: [[{ text: "Masalan: Buch", callback_data: "buch_demo" }], [menu]],
  };
}

async function articleReply(query) {
  const result = await lookupArticle(query);
  if (result.entries.length) return articleCard(result.entries, result.source === "ai");
  return result.source === "unavailable"
    ? "Bu so‘z tezkor lug‘atda yo‘q. Kengaytirilgan qidiruvdan hozir javob kelmadi. Keyinroq qayta urinib ko‘ring."
    : "Ot topilmadi. So‘zni birlikda yoki aniqroq shaklda yuboring. Misol: <code>buch</code>.";
}

function pageFor(action, name, privateChat) {
  if (action === "speak" || action === "sprint") {
    const sprint = action === "sprint";
    const title = sprint ? "B1 Sprechen Sprint" : "Sprechen studiyasi";
    const description = sprint ? "Tanishish, mavzu bo‘yicha suhbat va birgalikda reja tuzish. Har qismga 60 soniya."
      : "Istalgan mavzuda suhbatlashing yoki imtihon savoliga javob tayyorlang. Matn, mikrofon yoki audio fayldan foydalaning.";
    return { text: `<b>${title}</b>\n\n${description}`, rows: [[openApp(title, `/?open=${action}`, privateChat)], [menu]] };
  }
  if (action === "artikel") return articleHelp();
  if (action === "buch_demo" || action === "daily_word") {
    const entry = action === "daily_word" ? dailyNoun(new Date(Date.now() + 5 * 3600_000)) : findNouns("buch")[0];
    return {
      text: (action === "daily_word" ? "<b>Kun so‘zi</b>\n\n" : "") + articleCard([entry]),
      rows: [[button("Artikel qidirish", "artikel")], [menu]],
    };
  }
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
  error.description = data.description || '';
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
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (secret && req.headers?.['x-telegram-bot-api-secret-token'] !== secret) {
    return res.status(403).json({ ok: false });
  }
  const token = process.env.BOT_TOKEN;
  if (!token) return res.status(500).json({ error: "BOT_TOKEN topilmadi" });
  let body;
  try { body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {}; }
  catch { return res.status(400).json({ ok: false }); }
  const cb = body.callback_query;
  const message = cb ? cb.message : body.message;
  const from = cb ? cb.from : message?.from;
  if (!message?.chat || !from?.id) return res.status(200).json({ ok: true });
  const privateChat = message.chat.type === "private";
  const input = typeof message.text === 'string' ? message.text.trim() : '';
  const command = /^\/([a-z_]+)(?:@[a-z0-9_]+)?(?:\s+([\s\S]*))?$/i.exec(input);
  const name = command?.[1].toLowerCase();
  const query = command?.[2]?.trim();
  const target = input.match(/^\/[a-z_]+@([a-z0-9_]+)/i)?.[1].toLowerCase();
  const botName = (process.env.TELEGRAM_BOT_USERNAME || 'Telc_imtihoni_bot').replace(/^@/, '').toLowerCase();
  if (!cb && (target && target !== botName || !privateChat && !command || !input && !message.voice)) {
    return res.status(200).json({ ok: true });
  }
  try {
    if (!cb && ((name === "artikel" && query) || (privateChat && !command && isNounQuery(input) && (findNouns(input).length || !/\s/.test(input))))) {
      const text = await articleReply(query || input);
      // Telegram sends this reply directly from the webhook response.
      return res.status(200).json({ method: "sendMessage", chat_id: message.chat.id, text, parse_mode: "HTML" });
    }
    if (cb) {
      // A tap on an already-expired button can still be followed by a valid menu update.
      try { await telegram(token, "answerCallbackQuery", { callback_query_id: cb.id }); } catch { /* best effort */ }
    }
    const action = cb ? cb.data : ({ help: "help", mashq: "q:0", sprechen: "speak", sprint: "sprint", artikel: "artikel", kun: "daily_word" })[name];
    const state = ["artikel", "buch_demo", "daily_word"].includes(action) ? "member" : await membership(token, from.id);
    const page = !cb && message.voice && state !== 'guest' ? pageFor('speak', '', privateChat) : state === "guest" ? gatedPage()
      : pageFor(action || "home", from.first_name || "do‘stim", message.chat.type === "private");
    const payload = {
      chat_id: message.chat.id, text: page.text, parse_mode: "HTML",
      reply_markup: { inline_keyboard: page.rows },
    };
    if (cb) payload.message_id = message.message_id;
    try {
      await telegram(token, cb ? "editMessageText" : "sendMessage", payload);
    } catch (error) {
      if (!cb || error.status !== 400 || !/message (?:to edit not found|can.t be edited)/i.test(error.description)) throw error;
      const { message_id, ...replacement } = payload;
      await telegram(token, "sendMessage", replacement);
    }
  } catch (error) {
    console.error("Telegram xabarini yangilashda xato", error.status || "network");
    if (![400, 403].includes(error.status)) return res.status(503).json({ ok: false });
  }
  return res.status(200).json({ ok: true });
}
