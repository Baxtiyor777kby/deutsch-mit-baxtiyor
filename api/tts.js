export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");

  if (req.method === "OPTIONS") return res.status(200).end();

  const text = String(req.query.text || "").trim().slice(0, 200);
  if (!text) return res.status(400).json({ error: "Matn bo'sh" });

  // Faqat ruxsat etilgan tillar: nemischa (de) va o'zbekcha (uz)
  const rawLang = String(req.query.lang || "de").toLowerCase().trim();
  const lang = rawLang === "uz" ? "uz" : "de";

  try {
    const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(text)}`;
    const upstream = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Referer": "https://translate.google.com/"
      }
    });

    if (!upstream.ok) {
      return res.status(502).json({ error: `TTS xatosi: ${upstream.status}` });
    }

    const arrayBuffer = await upstream.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "public, max-age=86400");
    return res.status(200).send(buffer);
  } catch (e) {
    return res.status(500).json({ error: e.message || "Audio xatosi" });
  }
}
