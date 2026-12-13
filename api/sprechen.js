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
    const mode = (body.mode || "exam").trim();
    const text = (body.text || "").trim();
    const audioBase64 = (body.audioBase64 || "").trim();
    const audioMime = (body.audioMime || "audio/webm").trim();
    const level = (body.level || "A1").trim();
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

      prompt = `Siz "Deutsch mit Baxtiyor" ilovasining samimiy, jonli va do'stona nemis tili AI suhbatdoshisiz.
O'quvchining tanlangan darajasi: ${level}

Oldingi suhbat tarixi:
${historyText}

${text ? `O'quvchi yozgan / mikrofon orqali taxminan olingan matn: """${text}"""` : ""}

MUHIM QOIDALAR:
1. Agar audio yuborilgan bo'lsa, birinchi navbatda AUDIONI DIQQAT BILAN ESHITING va o'quvchi aynan nima deganini (nemischa yoki o'zbekcha) "recognized_speech" maydoniga aniq yozing.
2. O'quvchi nemischa, o'zbekcha yoki aralash gapirishi mumkin:
   - Agar o'quvchi "Salom" yoki o'zbekcha savol bersa, siz ham samimiy o'zbek tilida ("uz_reply") javob bering va nemischa gapirishga undab, nemis tilida ("de_reply") suhbatni davom ettiring!
   - Agar o'quvchi nemischa gapirsa, "uz_reply" maydonida qisqa samimiy reaksiya yoki kerak bo'lsa tushuntirish yozing (xatosiz bo'lsa bo'sh qoldirishingiz ham mumkin), "de_reply" maydonida esa ${level} darajasiga mos tabiiy nemischa javob va suhbatni davom ettiruvchi bitta savol bering.
3. Agar o'quvchining nemischa gapida artikl, fe'l, so'z tartibi yoki talaffuz/imlo xatosi bo'lsa, "correction" obyektiga yozing (xato bo'lmasa null qiling).
4. Javobni FAQAT quyidagi JSON formatida qaytaring:
{
  "recognized_speech": "O'quvchi aytgan aniq gap",
  "uz_reply": "O'zbek tilidagi qisqa jonli javob yoki izoh (lotin alifbosida, kerak bo'lmasa bo'sh satr)",
  "de_reply": "Nemis tilidagi tabiiy suhbat javobi va davom ettiruvchi savol (1-3 gap)",
  "correction": {
    "wrong": "Xato yozilgan/aytilgan gap",
    "correct": "To'g'ri nemischa shakli",
    "explanation": "O'zbekcha qisqa izoh"
  }
}`;
    } else {
      prompt = `Siz o'zbek tilida tushuntiradigan professional nemis tili (telc / Goethe) Sprechen imtihon mutaxassisisiz.
O'quvchining tanlangan darajasi: ${level}
Imtihon turi: ${examType}
Savol mavzusi: ${taskTitle}
Imtihon savoli: ${taskPrompt}
${text ? `Brauzer taxminiy yozib olgan matn: """${text}"""` : ""}

MUHIM QOIDALAR:
1. Agar audio yuborilgan bo'lsa, birinchi navbatda AUDIONI DIQQAT BILAN ESHITING. O'quvchi aynan nima deganini "recognized_speech" maydoniga to'g'ri nemischa yozuvda yozing.
2. Javobni aynan ${level} darajasi talablari bo'yicha baholang (A1 bo'lsa sodda gaplar yetarli, B2 bo'lsa murakkab argumentatsiya kutiladi).
3. Barcha izoh va tushuntirishlarni o'zbek tilida (lotin alifbosida) yozing.
4. Quyidagi aniq JSON formatida javob qaytaring (boshqa matn qo'shmang):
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
        const timer = setTimeout(() => controller.abort(), 22000);

        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: {
                temperature: mode === "chat" ? 0.55 : 0.35,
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
        lastError = e.message;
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
