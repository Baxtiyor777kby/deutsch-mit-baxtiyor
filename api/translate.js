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

    const dirInstruction =
      direction === "de-uz"
        ? "Matnni nemis tilidan o'zbek tiliga tarjima qiling."
        : direction === "uz-de"
        ? "Matnni o'zbek tilidan tabiiy va grammatik to'g'ri nemis tiliga tarjima qiling."
        : "Kiruvchi tilni (nemischa yoki o'zbekcha) avtomatik aniqlang va ikkinchi tilga tarjima qiling.";

    const prompt = `Siz professional nemis-o'zbek va o'zbek-nemis tarjimon va grammatika mutaxassisisiz.
${dirInstruction}

Kiruvchi matn: """${text}"""

Quyidagi aniq JSON formatida javob qaytaring (boshqa matn qo'shmang):
{
  "detected_lang": "de yoki uz (kiruvchi matn tili)",
  "translation": "Asosiy aniq tarjima",
  "german_text": "Matnning nemischa shakli (agar kiruvchi matn nemischa bo'lsa o'sha, o'zbekcha bo'lsa nemischa tarjimasi)",
  "article": "Agar nemischa ot bo'lsa: der, die yoki das (aks holda bo'sh satr '')",
  "part_of_speech": "So'z turkumi yoki ibora turi (masalan: Ot (Nomen), Fe'l (Verb), Gap)",
  "grammar_note": "O'zbek tilida qisqa grammatik izoh (masalan: ko'plik shakli, fe'l boshqaruvi yoki zamoni)",
  "example_de": "Shu so'z yoki ibora ishtirok etgan tabiiy nemischa misol gap",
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
        resultJson = JSON.parse(cleaned);
        if (resultJson && resultJson.translation) break;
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
