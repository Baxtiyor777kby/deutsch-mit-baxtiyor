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
    } = req.body || {};

    const cleanText = String(text || "").trim();
    const hasAudio = Boolean(audioBase64 && audioBase64.length > 100);

    if (!cleanText && !hasAudio) {
      return res.status(400).json({ error: "Matn yoki ovoz yuborilmadi." });
    }

    const parts = [];

    if (mode === "chat") {
      const recentHistory = Array.isArray(history) ? history.slice(-6) : [];
      const historyBlock = recentHistory
        .map((m) => `${m.role === "user" ? "O'quvchi" : "Ustoz"}: ${m.text}`)
        .join("\n");

      const systemPrompt = `Sen "Deutsch mit Baxtiyor" platformasidagi tajribali nemis tili ustozisan. O'quvchining tanlagan darajasi: ${level}.

ENG MUHIM QOIDALAR (BUZISH QAT'IYAN TAQIQLANADI):
1. O'quvchi audioda yoki matnda NIMA DEGAN BO'LSA, faqat o'shani so'zma-so'z "recognized_speech" maydoniga yoz. HECH QACHON o'zingdan gap, oila, aka, ish yoki boshqa mavzu TO'QIB CHIQARMA!
2. Agar audio tushunarsiz, juda jim yoki bo'sh bo'lsa, "recognized_speech" ga "[Tushunarsiz ovoz]" deb yoz va o'zbek tilida "Ovoz yaxshi eshitilmadi, iltimos mikrofonga yaqinroq gapiring" deb javob ber.
3. O'quvchi o'zbek tilida gapirgan bo'lsa:
   - "mistakes" massivini BO'SH QOLDIR: [] (o'zbekcha gapni nemischa xato deb tahlil qilma!).
   - "uz_reply" da uning fikriga o'zbek tilida samimiy va qisqa (1-2 gap) javob ber, so'ng shu mavzuni nemis tilida qanday aytishni o'rgat.
   - "de_reply" da ${level} darajasiga mos tabiiy nemischa javob va suhbatni davom ettiruvchi 1 ta savol ber.
4. O'quvchi nemis tilida gapirgan bo'lsa:
   - Agar nemischa gapida grammatik yoki so'z xatosi bo'lsa, "mistakes" ichiga yoz (wrong, correct, explanation o'zbek tilida). Xato bo'lmasa "mistakes": [].
   - "uz_reply" da qisqa o'zbekcha izoh yoki rag'bat yoz.
   - "de_reply" da ${level} darajasiga mos tabiiy nemischa javob va 1 ta savol ber.

Oldingi suhbat:
${historyBlock || "(Yangi suhbat)"}

Javobni FAQAT quyidagi JSON formatida qaytar:
{
  "recognized_speech": "o'quvchi aytgan aniq matn",
  "uz_reply": "o'zbekcha javob (qisqa, aniq, o'zbek adabiy tilida)",
  "de_reply": "nemischa javob va savol (${level} darajasida)",
  "mistakes": [
    { "wrong": "xato nemischa qism", "correct": "to'g'ri nemischa shakl", "explanation": "o'zbekcha qisqa tushuntirish" }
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
      // IMTIHON SAVOLLARI REJIMI
      const examPrompt = `Sen telc va Goethe nemis tili imtihonchisi (Prüfer) hamda o'zbek tilida tushuntiruvchi ustozsan. Daraja: ${level}.
Imtihon turi: ${examType}
Mavzu: ${taskTitle}
Imtihon savoli: ${taskPrompt}

QOIDALAR:
1. Audioda yoki matnda o'quvchi aytgan gapni hech narsa qo'shmasdan "recognized_speech" ga yoz.
2. Javobni ${level} darajasi talablariga ko'ra bahola. Barcha tushuntirishlar o'zbek tilida, nemischa misollar esa sof nemis tilida bo'lsin.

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

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const gResp = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json"
        }
      })
    });

    const gData = await gResp.json();
    if (!gResp.ok) {
      throw new Error(gData?.error?.message || "Gemini API xatosi");
    }

    const rawText = gData?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const cleanedJson = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
    const parsed = JSON.parse(cleanedJson);

    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server xatosi" });
  }
}
