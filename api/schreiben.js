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
    const level = (body.level || "A1").trim();
    const examType = (body.examType || "free").trim();
    const taskTitle = (body.taskTitle || "").trim();
    const taskPrompt = (body.taskPrompt || "").trim();

    if (!text) return res.status(400).json({ error: "Matn kiritilmadi" });

    const taskContext =
      examType === "free" || !taskPrompt
        ? `Rejim: Erkin matn (o'quvchining o'zi yozgan E-Mail, xat yoki forum kommenti).`
        : `Imtihon turi: ${examType}\nMavzu: ${taskTitle}\nTopshiriq sharti: ${taskPrompt}`;

    const prompt = `Siz o'zbek tilida tushuntiradigan professional nemis tili (telc / Goethe) Schreiben imtihon tekshiruvchisisiz.
Tanlangan daraja: ${level}
${taskContext}

O'quvchi yozgan matn:
"""${text}"""

MUHIM QOIDALAR:
1. Barcha tahlil, izoh va maslahatlarni o'zbek tilida (lotin alifbosida) yozing.
2. Matnni ${level} darajasi mezonlari bo'yicha baholang (grammatika, so'z tartibi, artikllar, bog'lovchilar va du/Sie murojaat shakli).
3. Quyidagi aniq JSON formatida javob qaytaring (boshqa matn qo'shmang):
{
  "detected_level": "${level}",
  "score": "Ball (masalan: 17/20 ball — Yaxshi)",
  "overall_feedback": "O'zbek tilida 2-3 jumlalik umumiy baho",
  "task_fulfillment": "Topshiriq shartlari yoki mazmun bajarilishi haqida o'zbekcha baho",
  "register_check": "Murojaat uslubi (du / Sie) va ohang to'g'riligi haqida izoh",
  "mistakes": [
    {
      "wrong": "Xato yozilgan jumla yoki so'z",
      "correct": "To'g'ri nemischa shakli",
      "explanation": "O'zbek tilida sababi"
    }
  ],
  "connectors": [
    {
      "word": "Tavsiya etiladigan nemischa bog'lovchi (masalan: deshalb, obwohl, außerdem)",
      "tip": "Matnning qayerida va qanday ishlatish bo'yicha o'zbekcha maslahat"
    }
  ],
  "improved_text": "O'quvchi fikrini saqlagan holda ${level} darajasiga mos tuzatilgan tabiiy nemischa matn"
}`;

    const models = [
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
      "gemini-3-flash-preview",
      "gemini-3.1-flash-lite-preview"
    ];

    let resultJson = null;
    let lastError = "AI javob bermadi";

    for (const model of models) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 20000);

        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.3,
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
        if (resultJson && resultJson.improved_text) break;
      } catch (e) {
        lastError = e.message;
      }
    }

    if (!resultJson) {
      return res.status(502).json({ error: `Schreiben tahlili amalga oshmadi: ${lastError}` });
    }

    return res.status(200).json(resultJson);
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server xatoligi" });
  }
}
