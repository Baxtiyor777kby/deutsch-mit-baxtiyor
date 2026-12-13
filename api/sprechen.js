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
    const mode = (body.mode || "chat").trim();
    const text = (body.text || "").trim();
    const audioBase64 = (body.audioBase64 || "").trim();
    const audioMime = (body.audioMime || "audio/webm").trim();
    const level = (body.level || "B1").trim();
    const examType = (body.examType || "").trim();
    const taskTitle = (body.taskTitle || "").trim();
    const taskPrompt = (body.taskPrompt || "").trim();
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

    if (!text && !audioBase64) {
      return res.status(400).json({ error: "Ovoz yoki matn kiritilmadi" });
    }

    let prompt = "";

    if (mode === "chat") {
      const historyText = history.length
        ? history.map(m => `${m.role === "user" ? "O'quvchi" : "Ustoz"}: ${m.text}`).join("\n")
        : "Suhbat endi boshlanmoqda.";

      prompt = `Siz "Deutsch mit Baxtiyor" ilovasining jonli, samimiy va tajribali nemis tili Sprechenpartner (suhbatdosh ustoz)isiz.
O'quvchining tanlangan darajasi: ${level}

Oldingi suhbat tarixi:
${historyText}

${text ? `O'quvchi yozgan matn: """${text}"""` : ""}

MUHIM QOIDALAR:
1. AUDIONI ANIQ ESHITING: O'quvchi o'zbek tilida, nemis tilida yoki aralashtirib gapiradi. O'quvchi aynan nima deganini "recognized_speech" ga yozing. O'zbekcha gapni hech qachon rus tiliga o'girmang!
2. SUHBAT OQIMI (XUDDI TIRIK NEMIS SUHBATDOSHDEK):
  - Agar o'quvchi o'zbekcha savol bersa yoki mavzu tanlasa, "uz_reply" da qisqa va samimiy javob bering, "de_reply" da esa jonli, tabiiy og'zaki nemis tilida (konversational, tabiiy urg'u va iboralar bilan) suhbatni boshlang.
  - Agar o'quvchi nemischa gapirsa:
    - Grammatik yoki so'z tartibi xatosi bo'lsa, "mistakes" massiviga yozing va "uz_reply" da o'zbek tilida qisqa tushuntiring. Xato bo'lmasa "uz_reply" ni bo'sh ("") qoldiring yoki 1-2 so'z bilan maqtang ("Zo'r!", "Ajoyib!").
    - "de_reply" da xuddi Germaniyada yashovchi jonli suhbatdoshdek tabiiy, iliq ohangda javob bering va mavzuga oid keyingi savolni bering.
3. Javobni FAQAT quyidagi JSON formatida qaytaring:
{
  "recognized_speech": "O'quvchi aytgan aniq gap",
  "uz_reply": "O'zbek tilidagi qisqa javob va izoh (lotin alifbosida)",
  "de_reply": "Nemis tilidagi tabiiy, jonli suhbat javobi va savol",
  "mistakes": [
    {
      "wrong": "Xato qism",
      "correct": "To'g'ri shakli",
      "explanation": "O'zbek tilida qisqa tushuntirish"
    }
  ]
}`;
    } else {
      prompt = `Siz o'zbek tilida tushuntiradigan professional nemis tili (telc / Goethe) Sprechen imtihon mutaxassisisiz.
O'quvchining tanlangan darajasi: ${level}
Imtihon turi: ${examType}
Savol mavzusi: ${taskTitle}
Imtihon savoli: ${taskPrompt}
${text ? `O'quvchi yozgan matn: """${text}"""` : ""}

MUHIM QOIDALAR:
1. Agar audio yuborilgan bo'lsa, AUDIONI DIQQAT BILAN ESHITING va o'quvchi aynan nima deganini "recognized_speech" maydoniga aniq yozing.
2. Javobni ${level} darajasi talablari bo'yicha baholang.
3. Barcha izoh va tushuntirishlarni o'zbek tilida (lotin alifbosida) yozing.
4. Quyidagi aniq JSON formatida javob qaytaring:
{
  "recognized_speech": "O'quvchi gapirgan (yoki yozgan) aniq nemischa gaplar",
  "detected_level": "${level}",
  "score": "Ball (masalan: 18/20 ball — A'lo)",
  "overall_feedback": "O'zbek tilida 2-3 jumlalik umumiy baho va rag'bat",
  "pronunciation_tip": "Talaffuz va urg'u bo'yicha o'zbekcha amaliy maslahat",
  "mistakes": [
    {
      "wrong": "Xato qism",
      "correct": "To'g'ri shakli",
      "explanation": "O'zbek tilida qisqa tushuntirish"
    }
  ],
  "useful_phrases": [
    {
      "phrase": "${level} darajasiga mos tayyor nemischa ibora",
      "meaning": "O'zbekcha tarjimasi"
    }
  ],
  "sample_answer": "${level} darajasiga mos tabiiy va to'liq nemischa namuna javob (3-5 gap)"
}`;
    }

    const parts = [{ text: prompt }];
    if (audioBase64) {
      parts.push({
        inlineData: {
          mimeType: audioMime,
          data: audioBase64
        }
      });
    }

    const models = [
      "gemini-3.5-flash-lite",
      "gemini-3.5-flash",
      "gemini-3-flash-preview"
    ];
    let resultJson = null;
    let lastError = "AI javob bermadi";

    for (const model of models) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 9500);

        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: {
                temperature: mode === "chat" ? 0.65 : 0.3,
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
        if (mode === "chat" && resultJson && (resultJson.de_reply || resultJson.uz_reply)) break;
        if (mode !== "chat" && resultJson && resultJson.sample_answer) break;
      } catch (e) {
        lastError = e.name === "AbortError" ? "Server javobi kechikdi, qayta bosing" : e.message;
      }
    }

    if (!resultJson) {
      return res.status(502).json({ error: `Tahlil amalga oshmadi: ${lastError}` });
    }

    return res.status(200).json(resultJson);
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server xatoligi" });
  }
}
