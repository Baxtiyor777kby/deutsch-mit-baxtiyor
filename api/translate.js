export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method Not Allowed" });

  try {
    const { text, direction } = req.body || {};
    const cleanText = (text || "").trim();
    if (!cleanText) return res.status(400).json({ error: "Matn kiritilmadi." });

    const apiKey = (process.env.GEMINI_API_KEY || "").trim();
    if (!apiKey) return res.status(500).json({ error: "GEMINI_API_KEY sozlanmagan." });

    const dirHint =
      direction === "de-uz"
        ? "Nemis tilidan O'zbek tiliga tarjima qil."
        : direction === "uz-de"
        ? "O'zbek tilidan Nemis tiliga tarjima qil."
        : "Matn tilini o'zing aniqla (nemischa bo'lsa o'zbekchaga, o'zbekcha bo'lsa nemischaga tarjima qil).";

    const prompt = `Sen professional nemis-o'zbek lug'at va tarjimon tizimisan. ${dirHint}
Faqat valid JSON qaytar:
{
  "detected_lang": "de yoki uz",
  "article": "agar nemischa ot bo'lsa der/die/das, aks holda bo'sh string",
  "part_of_speech": "so'z turkumi (Masalan: Ot, Fe'l, Sifat, Gap)",
  "german_text": "nemischa so'z (artikli bilan) yoki nemischa gap",
  "translation": "asosiy tarjima",
  "grammar_note": "ko'plik shakli yoki Perfekt shakli (qisqa o'zbekcha izoh)",
  "example_de": "nemischa misol gap",
  "example_uz": "misol gapning o'zbekcha tarjimasi"
}
Matn: "${cleanText}"`;

    const models = ["gemini-3.8-flash-lite", "gemini-3.8-flash", "gemini-3.5-flash"];
    for (const model of models) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.1,
                maxOutputTokens: 500,
                responseMimeType: "application/json",
                thinkingConfig: { thinkingBudget: 0 },
              },
            }),
          }
        );
        clearTimeout(timer);
        if (!response.ok) continue;
        const data = await response.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const parsed = JSON.parse(raw.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim());
        if (parsed && parsed.translation) return res.status(200).json(parsed);
      } catch (_) {
        clearTimeout(timer);
      }
    }

    return res.status(503).json({ error: "Tarjimon band, 3 soniyadan keyin qayta bosing." });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server xatosi" });
  }
}
