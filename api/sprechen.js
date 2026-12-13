function pcmToWavBase64(pcmBase64, sampleRate = 24000) {
  const pcmBuf = Buffer.from(pcmBase64, "base64");
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuf.length;

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuf]).toString("base64");
}

async function generateNaturalVoice(apiKey, uzText, deText) {
  const combinedScript = [uzText, deText].filter(Boolean).join(" ... ");
  if (!combinedScript) return null;

  const ttsPrompt = `Read the following bilingual teacher response aloud naturally, warmly, and clearly like a real human tutor.
Speak Uzbek parts with natural, clear Uzbek pronunciation, and speak German parts with authentic, native German pronunciation. Do NOT add extra words, just read the exact text naturally:

${combinedScript}`;

  const ttsModels = [
    "gemini-2.5-flash-preview-tts",
    "gemini-2.5-pro-preview-tts"
  ];

  for (const model of ttsModels) {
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
            contents: [{ parts: [{ text: ttsPrompt }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: "Charon"
                  }
                }
              }
            }
          })
        }
      );
      clearTimeout(timer);

      if (!resp.ok) continue;
      const data = await resp.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      for (const p of parts) {
        if (p?.inlineData?.data) {
          const mime = p.inlineData.mimeType || "audio/L16;rate=24000";
          if (mime.includes("L16") || mime.includes("pcm")) {
            const rateMatch = mime.match(/rate=(\d+)/);
            const rate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
            return {
              audioBase64: pcmToWavBase64(p.inlineData.data, rate),
              audioMime: "audio/wav"
            };
          }
          return {
            audioBase64: p.inlineData.data,
            audioMime: mime
          };
        }
      }
    } catch (e) {}
  }
  return null;
}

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
1. AUDIONI ANIQ ESHITING: O'quvchi o'zbek tilida ("Salom", "O'zbekcha yoki nemischa gaplashsak bo'ladimi?", "Bugun mana bu mavzu haqida gaplashsak bo'ladimi?"), nemis tilida ("Ich bin Baxtiyor und komme aus Usbekistan") yoki aralashtirib gapiradi. O'quvchi aynan nima deganini "recognized_speech" ga yozing. O'zbekcha gapni hech qachon rus tiliga o'girmang!
2. SUHBAT OQIMI (XUDDI TIRIK PARTNYORDEK):
   - Agar o'quvchi "O'zbekcha yoki nemischa gaplashsak bo'ladimi?" deb so'rasa:
     * "uz_reply": "Albatta! O'zbekcha ham, nemischa ham bemalol gaplashamiz. Bugun qaysi mavzuda gaplashamiz?"
     * "de_reply": "Klar, wir können auf Usbekisch und auf Deutsch sprechen! Worüber möchtest du heute sprechen?"
   - Agar o'quvchi biror mavzu taklif qilsa (masalan: "telc Teil 1", "sayohat", "o'zimni tanishtirish", "kundalik hayot"):
     * "uz_reply": O'zbek tilida qisqa va samimiy ma'qullang (masalan: "Juda zo'r mavzu! Qani, boshladik!").
     * "de_reply": Darhol o'sha mavzu bo'yicha birinchi tabiiy nemischa savolni bering!
   - Agar o'quvchi nemischa gapirsa:
     * Grammatik yoki so'z tartibi xatosi bo'lsa (masalan "jetzt wohne in Qarshi" -> "jetzt wohne ich in Qarshi"), "mistakes" massiviga yozing va "uz_reply" da o'zbek tilida qisqa, do'stona tushuntiring. Xato bo'lmasa "uz_reply" da qisqacha maqtang ("Ajoyib!").
     * "de_reply" da suhbatni davom ettirib, mavzuga oid keyingi tabiiy savolni bering!
   - Javoblar qisqa, jonli va suhbatga mos bo'lsin (uzun ma'ruza qilmang, 1-2 gap o'zbekcha + 1-2 gap nemischa).
3. Javobni FAQAT quyidagi JSON formatida qaytaring:
{
  "recognized_speech": "O'quvchi aytgan aniq gap",
  "uz_reply": "O'zbek tilidagi jonli javob va izoh (lotin alifbosida)",
  "de_reply": "Nemis tilidagi tabiiy suhbat javobi va savol",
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
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
      "gemini-3-flash-preview"
    ];
    let resultJson = null;
    let lastError = "AI javob bermadi";

    for (const model of models) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 14000);

        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: {
                temperature: mode === "chat" ? 0.6 : 0.3,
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

    // Chat rejimida darhol Gemini Native tabiiy ovozini ham birga yaratamiz!
    if (mode === "chat") {
      const voiceData = await generateNaturalVoice(apiKey, resultJson.uz_reply, resultJson.de_reply);
      if (voiceData) {
        resultJson.tts_audio_base64 = voiceData.audioBase64;
        resultJson.tts_audio_mime = voiceData.audioMime;
      }
    }

    return res.status(200).json(resultJson);
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server xatoligi" });
  }
}
