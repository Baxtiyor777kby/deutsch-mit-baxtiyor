export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(200).send("Bot webhook ishlayapti");
  }

  const TOKEN = process.env.BOT_TOKEN;
  const CHANNEL = "@telc_mit_baxtiyor";
  const WEBAPP_URL = "https://deutsch-mit-baxtiyor.vercel.app";

  if (!TOKEN) {
    return res.status(500).json({ error: "BOT_TOKEN topilmadi" });
  }

  const body = req.body || {};

  async function tgCall(method, payload) {
    const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return r.json();
  }

  async function isSubscribed(userId) {
    try {
      const data = await tgCall("getChatMember", {
        chat_id: CHANNEL,
        user_id: userId,
      });
      if (!data.ok) return true; // Bot kanalga admin qilinmagan bo'lsa bloklab qo'ymaslik uchun
      const status = data.result?.status;
      return ["member", "administrator", "creator"].includes(status);
    } catch {
      return true;
    }
  }

  try {
    // 1. /start yoki oddiy xabar kelganda
    if (body.message) {
      const chatId = body.message.chat.id;
      const userId = body.message.from.id;
      const firstName = body.message.from.first_name || "Do‘stim";

      const subscribed = await isSubscribed(userId);

      if (!subscribed) {
        await tgCall("sendMessage", {
          chat_id: chatId,
          text:
            `Assalomu alaykum, <b>${firstName}</b>! 👋\n\n` +
            `<b>«Deutsch mit Baxtiyor»</b> platformasidan foydalanish uchun avval rasmiy kanalimizga obuna bo‘ling:`,
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [
              [{ text: "📢 Kanalga obuna bo‘lish", url: "https://t.me/telc_mit_baxtiyor" }],
              [{ text: "✅ Obuna bo‘ldim (Tekshirish)", callback_data: "check_sub" }],
            ],
          },
        });
      } else {
        await tgCall("sendMessage", {
          chat_id: chatId,
          text:
            `🇩🇪 <b>Deutsch mit Baxtiyor</b> platformasiga xush kelibsiz, <b>${firstName}</b>!\n\n` +
            `Sprechen AI, Schreiben AI, Trenajyor va <b>B1 Vorbereitung</b> bo‘limlaridan foydalanish uchun pastdagi tugmani bosing 👇`,
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [
              [{ text: "🚀 Ilovani ochish", web_app: { url: WEBAPP_URL } }],
              [{ text: "🔥 B1 Vorbereitung ni sinab ko‘rish", web_app: { url: `${WEBAPP_URL}/b1-studio.html` } }],
            ],
          },
        });
      }
    }

    // 2. "✅ Obuna bo‘ldim (Tekshirish)" tugmasi bosilganda
    if (body.callback_query) {
      const cb = body.callback_query;
      const userId = cb.from.id;
      const chatId = cb.message.chat.id;
      const msgId = cb.message.message_id;

      if (cb.data === "check_sub") {
        const subscribed = await isSubscribed(userId);

        if (!subscribed) {
          await tgCall("answerCallbackQuery", {
            callback_query_id: cb.id,
            text: "❌ Siz hali @telc_mit_baxtiyor kanaliga obuna bo‘lmadingiz!",
            show_alert: true,
          });
        } else {
          await tgCall("answerCallbackQuery", { callback_query_id: cb.id });
          await tgCall("editMessageText", {
            chat_id: chatId,
            message_id: msgId,
            text:
              `✅ <b>Obuna tasdiqlandi!</b>\n\n` +
              `Endi barcha bo‘limlardan bepul foydalanishingiz mumkin 👇`,
            parse_mode: "HTML",
            reply_markup: {
              inline_keyboard: [
                [{ text: "🚀 Ilovani ochish", web_app: { url: WEBAPP_URL } }],
                [{ text: "🔥 B1 Vorbereitung ni sinab ko‘rish", web_app: { url: `${WEBAPP_URL}/b1-studio.html` } }],
              ],
            },
          });
        }
      }
    }
  } catch (err) {
    console.error(err);
  }

  return res.status(200).json({ ok: true });
}
