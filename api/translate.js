export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method Not Allowed" });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "GEMINI_API_KEY topilmadi" });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const text = (body.text || "").trim();
    const direction = (body.direction || "auto").trim();

    if (!text) return res.status(400).json({ error: "Tarjima uchun matn kiritilmadi" });

    // Matn o'zbekcha yoki nemischa ekanini oldindan aniqlash
    const uzMarkers = /\b(va|uchun|bilan|lekin|chunki|qanchalik|bo'lmasin|mumkin|kerak|qilish|borishi|o'rniga|har|qanday|inson|men|sen|biz|siz|ular|bu|shu|o'sha|emas|edi|ekan)\b|[oOgG][‘'ʻ`]|sh|ch|ng/i;
    const deMarkers = /\b(der|die|das|und|ich|nicht|ist|sind|haben|werden|für|mit|auf|ein|eine|einen|dem|den|des|zu|von|aus|auch|sich|wenn|weil|obwohl|dass|anstatt)\b|[äöüßÄÖÜ]/i;

    let resolvedDir = direction;
    if (direction === "auto") {
      if (uzMarkers.test(text) && !deMarkers.test(text)) {
        resolvedDir = "uz-de";
      } else if (deMarkers.test(text) && !uzMarkers.test(text)) {
        resolvedDir = "de-uz";
      }
    }

    const dirInstruction =
      resolvedDir === "de-uz"
        ? `YO'NALISH: NEMIS TILIDAN → O'ZBEK TILIGA (DE -> UZ).
- Kiruvchi matn nemis tilida.
- "detected_lang" = "de" bo'lsin.
- "translation" maydoniga FAQAT O'ZBEK TILIDAGI aniq tarjimani yozing.
- "german_text" maydoniga kiruvchi nemischa matnning o'zini (agar ot bo'lsa artikli bilan, masalan: "der Tisch") yozing.`
        : resolvedDir === "uz-de"
        ? `YO'NALISH: O'ZBEK TILIDAN → NEMIS TILIGA (UZ -> DE).
- Kiruvchi matn o'zbek tilida!
- "detected_lang" = "uz" bo'lsin.
- "translation" maydoniga FAQAT VA FAQAT NEMIS TILIDAGI tabiiy, grammatik mukammal tarjimani yozing! ASLO o'zbekcha matnni takrorlamang!
- "german_text" maydoniga ham aynan shu NEMISCHA tarjimani yozing.`
        : `Kiruvchi matn tilini aniqlang:
- Agar matn o'zbek tilida bo'lsa: "detected_lang" = "uz", "translation" va "german_text" maydonlariga FAQAT NEMISCHA tarjimani yozing (aslo o'zbekcha yozmang!).
- Agar matn nemis tilida bo'lsa: "detected_lang" = "de", "translation" maydoniga O'ZBEKCHA tarjimani, "german_text" maydoniga nemischa matnni yozing.`;

    const prompt = `Siz professional nemis-o'zbek va o'zbek-nemis tarjimon hamda grammatika mutaxassisisiz.
${dirInstruction}

Kiruvchi matn:
"""${text}"""

Quyidagi aniq JSON formatida javob qaytaring (boshqa hech qanday matn qo'shmang):
{
  "detected_lang": "uz yoki de",
  "translation": "Tarjima qilingan tayyor matn (UZ->DE bo'lsa NEMISCHA, DE->UZ bo'lsa O'ZBEKCHA)",
  "german_text": "Matnning nemischa shakli (har doim nemis tilida)",
  "article": "Agar nemischa bitta ot bo'lsa: der, die yoki das (gap bo'lsa bo'sh satr '')",
  "part_of_speech": "So'z turkumi yoki turi (masalan: Gap (Satz), Ot (Nomen), Fe'l (Verb))",
  "grammar_note": "O'zbek tilida nemischa tarjimaning grammatik tahlili (qanday zamon, bog'lovchi yoki konstruksiya ishlatilgani)",
  "example_de": "Shu mavzu yoki so'z ishtirok etgan tabiiy nemischa misol gap",
  "example_uz": "Misol gapning o'zbekcha tarjimasi"
}`;

    const models = [
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
      "gemini-3-flash-preview",
      "gemini-3.1-flash-lite-preview"
    ];

    let resultJson = null;
    let lastError = "Tarjimon javob bermadi";

    for (const model of models) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 18000);

        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.25,
                responseMimeType: "application/json"
              }
            })
          }
        );
        clearTimeout(timer);

        const data = await resp.json();
        if (!resp.ok) {
          lastError = data?.error?.message || `HTTP ${resp.status}`;
          continue;
        }

        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
        const parsed = JSON.parse(cleaned);

        if (parsed && parsed.translation) {
          // Himoya: agar UZ->DE da translation kiruvchi matn bilan bir xil chiqib qolsa, german_text ni qo'yish
          if (
            (resolvedDir === "uz-de" || parsed.detected_lang === "uz") &&
            parsed.translation.trim().toLowerCase() === text.toLowerCase() &&
            parsed.german_text &&
            parsed.german_text.trim().toLowerCase() !== text.toLowerCase()
          ) {
            parsed.translation = parsed.german_text.trim();
          }
          resultJson = parsed;
          break;
        }
      } catch (e) {
        lastError = e.message;
      }
    }

    if (!resultJson) {
      return res.status(502).json({ error: `Tarjima amalga oshmadi: ${lastError}` });
    }

    return res.status(200).json(resultJson);
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server xatoligi" });
  }
}
