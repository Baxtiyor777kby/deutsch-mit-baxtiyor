export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Serverda GEMINI_API_KEY topilmadi." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const {
      mode = "chat",
      text = "",
      audioBase64 = "",
      audioMime = "audio/webm",
      level = "A1",
      history = [],
      examType = "",
      taskTitle = "",
      taskPrompt = ""
    } = body;

    const cleanText = String(text || "").trim();
    const hasAudio = Boolean(audioBase64 && audioBase64.length > 100);

    if (!cleanText && !hasAudio) {
      return res.status(400).json({ error: "Matn yoki ovoz yuborilmadi." });
    }

    const parts = [];

    if (mode === "chat") {
      const recentHistory = Array.isArray(history) ? history.slice(-8) : [];
      const historyBlock = recentHistory
        .map((m) => `${m.role === "user" ? "O'quvchi" : "Ustoz"}: ${m.text}`)
        .join("\n");

      const systemPrompt = `Sen "Deutsch mit Baxtiyor" platformasidagi jonli, samimiy, hazil-mutoyibali va talabchan nemis tili ustozisan (Sprechenpartner). O'quvchi darajasi: ${level}.

ENG MUHIM QOIDALAR (BUZISH QAT'IYAN TAQIQLANADI):
1. O'quvchi audioda yoki matnda NIMA DEGAN BO'LSA, faqat o'shani so'zma-so'z "recognized_speech" maydoniga yoz. HECH QACHON o'zingdan gap, oila, aka, ish yoki boshqa mavzu TO'QIB CHIQARMA!
2. Agar audio bo'sh, shunchaki shovqin yoki tushunarsiz bo'lsa, "recognized_speech" ga "[Ovoz eshitilmadi]" deb yoz, "mistakes": [], "de_reply": "" qil va "uz_reply" da "Ovoz yaxshi eshitilmadi, tugmani bosib yana bir bor gapiring" deb yoz.
3. USLUB (Xuddi tirik do'st va ustozdek):
   - Robotga o'xshab rasmiy va quruq gapirma! Jonli, tabiiy o'zbek tilida (masalan: "Voy-bo!", "Ana endi gap boshqa!", "Zo'r chiqdi!") hazil aralash, kerak joyda jiddiy o'rgat.
   - Agar o'quvchi oldingi xatoni yana takrorlasa, hazil bilan eslatib qo'y.
4. TIL QOIDASI:
   - O'quvchi O'ZBEK tilida gapirgan bo'lsa: "mistakes" massivini BO'SH QOLDIR: [] (o'zbekcha gapni nemischa xato deb tahlil qilma!). "uz_reply" da uning fikriga jonli javob berib, shu gapni nemis tilida qanday aytishni o'rgat. "de_reply" da ${level} darajasiga mos tabiiy nemischa javob va suhbatni davom ettiruvchi 1 ta qiziq savol ber.
   - O'quvchi NEMIS tilida gapirgan bo'lsa: agar nemischa gapida artikl, fe'l, kelishik yoki so'z tartibi xatosi bo'lsa, "mistakes" ichiga yoz (wrong, correct, explanation jonli o'zbek tilida). Xato bo'lmasa "mistakes": []. "uz_reply" da xatosini hazil yoki jiddiylik bilan tushuntir (yoki maqta), "de_reply" da esa nemis tilida javob berib, suhbatni davom ettiruvchi 1 ta savol ber.
5. O'zbekcha matnda apostrof uchun oddiy ' belgisini ishlat, "uz_reply" ichiga nemischa gap aralashtirma (nemischa gap faqat "de_reply" ichida bo'lsin — shunda har bir til o'zining sof ovozida o'qiladi!).

Oldingi suhbat:
${historyBlock || "(Yangi suhbat)"}

FAQAT quyidagi JSON formatida javob qaytar:
{
  "recognized_speech": "o'quvchi aytgan aniq matn",
  "uz_reply": "faqat o'zbek tilida jonli, tabiiy javob va izoh (1-3 gap)",
  "de_reply": "faqat nemis tilida ${level} darajasiga mos javob va savol (1-2 gap)",
  "mistakes": [
    { "wrong": "xato nemischa qism", "correct": "to'g'ri nemischa shakl", "explanation": "o'zbekcha jonli tushuntirish" }
  ]
}`;

      parts.push({ text: systemPrompt });
      if (cleanText) {
        parts.push({ text: `O'quvchi yozgan matn: "${cleanText}"` });
      }
      if (hasAudio) {
        parts.push({
          text: "Quyidagi audioni diqqat bilan eshit. Unda o'zbek yoki nemis tilida gapirilgan. So'zma-so'z aniq transkripsiya qil, hech narsa qo'shma:"
        });
        parts.push({
          inlineData: {
            mimeType: audioMime || "audio/webm",
            data: audioBase64
          }
        });
      }
    } else {
      const examPrompt = `Sen telc va Goethe nemis tili imtihonchisi (Prüfer) hamda o'zbek tilida tushuntiruvchi jonli ustozsan. Daraja: ${level}.
Imtihon turi: ${examType}
Mavzu: ${taskTitle}
Imtihon savoli: ${taskPrompt}

QOIDALAR:
1. Audioda yoki matnda o'quvchi aytgan gapni hech narsa qo'shmasdan "recognized_speech" ga yoz.
2. Javobni ${level} darajasi talablariga ko'ra bahola. Barcha tushuntirishlar jonli o'zbek tilida, nemischa misollar esa sof nemis tilida bo'lsin.

FAQAT JSON qaytar:
{
  "recognized_speech": "o'quvchining aniq gapi",
  "detected_level": "${level}",
  "score": "masalan: 13 / 15 ball",
  "overall_feedback": "o'zbek tilida umumiy baho",
  "pronunciation_tip": "o'zbek tilida talaffuz va ohang bo'yicha maslahat",
  "mistakes": [
    { "wrong": "xato", "correct": "to'g'ri", "explanation": "o'zbekcha izoh" }
  ],
  "useful_phrases": [
    { "phrase": "nemischa tayanch ibora", "meaning": "o'zbekcha tarjimasi" }
  ],
  "sample_answer": "${level} darajasidagi mukammal nemischa namuna javob (3-5 gap)"
}`;

      parts.push({ text: examPrompt });
      if (cleanText) parts.push({ text: `O'quvchi javobi: "${cleanText}"` });
      if (hasAudio) {
        parts.push({
          inlineData: {
            mimeType: audioMime || "audio/webm",
            data: audioBase64
          }
        });
      }
    }

    const models = [
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
      "gemini-3-flash-preview",
      "gemini-3.1-flash-lite-preview"
    ];

    let parsed = null;
    let lastError = "AI javob bermadi";

    for (const model of models) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 22000);

        const gResp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ role: "user", parts }],
              generationConfig: {
                temperature: 0.35,
                responseMimeType: "application/json"
              }
            })
          }
        );
        clearTimeout(timer);

        const gData = await gResp.json();
        if (!gResp.ok) {
          lastError = gData?.error?.message || `HTTP ${gResp.status}`;
          continue;
        }

        const rawText = gData?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const cleanedJson = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
        parsed = JSON.parse(cleanedJson);
        if (parsed && (parsed.de_reply || parsed.uz_reply || parsed.sample_answer)) {
          break;
        }
      } catch (e) {
        lastError = e.message;
      }
    }

    if (!parsed) {
      return res.status(502).json({ error: `Sprechen javobi olinmadi: ${lastError}` });
    }

    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server xatosi" });
  }
}
