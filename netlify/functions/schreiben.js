exports.handler = async function (event) {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method Not Allowed" }),
    };
  }

  try {
    const { text, level, taskTitle, taskPrompt, examType } = JSON.parse(event.body || "{}");
    const cleanText = (text || "").trim();

    if (!cleanText || cleanText.length < 10) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: "Iltimos, tekshirish uchun kamida 2–3 ta gapdan iborat nemischa matn yozing.",
        }),
      };
    }

    const apiKey = (process.env.GEMINI_API_KEY || "").trim();
    if (!apiKey) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ error: "Serverda GEMINI_API_KEY sozlanmagan." }),
      };
    }

    const targetLevel = level || "B1";
    const taskContext =
      examType === "free"
        ? "Rejim: O'quvchining erkin matni (E-Mail, xat yoki forum kommenti). Mavzu va maqsadni matn mazmunidan o'zing aniqla."
        : `Imtihon turi: ${examType || "telc / Goethe"} | Tanlangan daraja: ${targetLevel}
Topshiriq mavzusi: ${taskTitle || ""}
Topshiriq sharti: ${taskPrompt || ""}`;

    const systemPrompt = `Sen 20 yillik tajribaga ega professional nemis tili o'qituvchisi (DaF) va rasmiy telc hamda Goethe-Zertifikat imtihon eksperti (Prüfer) san.
Vazifang: O'zbekistonlik o'quvchi yozgan nemischa matnni chuqur, xatosiz va metodik jihatdan mukammal tahlil qilish.

${taskContext}

BAHOLASH VA TAHLIL QOIDALARI:
1. Faqat valid JSON obyekt qaytar (hech qanday markdown \`\`\`json belgilarisiz).
2. Barcha izoh va tushuntirishlarni sodda, aniq va tushunarli O'ZBEK tilida yoz (nemischa misollar va tuzatishlar o'z holicha nemis tilida qolsin).
3. "detected_level": matnning haqiqiy CEFR darajasi (masalan: "A1", "A2", "B1", "B2" yoki "A2+ / B1 ga yaqin").
4. "score": 15 ballik imtihon shkalasida baho (masalan: "12.5 / 15 ball").
5. "register_check": murojaat shakli (du / Sie), salomlashish (Anrede) va xayrlashish (Grußformel) to'g'riligi haqida o'zbekcha xulosa.
6. "task_fulfillment": agar topshiriqda tayanch punktlar berilgan bo'lsa har bir punkt bajarilganini, agar Goethe forum mavzusi yoki erkin matn bo'lsa fikr-mulohaza va mantiqiy izchillikni o'zbekcha bahola.
7. "mistakes": matndagi barcha grammatik, artikl (der/die/das), kelishik (Akkusativ/Dativ/Genitiv), fe'l zamoni, so'z tartibi (Verbposition) va imlo xatolarini ro'yxat qil. Agar xato bo'lmasa bo'sh massiv [] qaytar.
8. "connectors": o'quvchi matnini ${targetLevel} va undan yuqori darajaga ko'tarish uchun qaysi bog'lovchilarni (Konnektoren: masalan weil, obwohl, deshalb, außerdem, damit, einerseits ... andererseits) qanday ishlatish kerakligini 2–4 ta aniq tavsiya bilan ber.
9. "improved_text": o'quvchining o'z g'oyalarini saqlagan holda, tabiiy va xatosiz nemis tilida qayta yozilgan mukammal namuna matn.

JSON formati:
{
  "detected_level": "B1",
  "score": "13 / 15 ball",
  "overall_feedback": "Umumiy ustoz xulosasi (o'zbek tilida, 2-3 gap)",
  "register_check": "Murojaat uslubi (du/Sie) va xat tuzilishi tahlili",
  "task_fulfillment": "Topshiriq sharti va mazmun tahlili",
  "mistakes": [
    {
      "wrong": "xato yozilgan parcha",
      "correct": "to'g'ri nemischa variant",
      "explanation": "nima uchun xato ekanligi haqida qisqa o'zbekcha tushuntirish"
    }
  ],
  "connectors": [
    {
      "word": "obwohl / deshalb / außerdem ...",
      "tip": "qaysi gapda va qanday ishlatish kerakligi (o'zbekcha tushuntirish + nemischa tayyor namuna)"
    }
  ],
  "improved_text": "Xatosiz va tabiiy nemis tilidagi to'liq namuna matn"
}`;

    async function callGemini(modelName, timeoutMs) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      text: `${systemPrompt}\n\nO'quvchi yozgan nemischa matn:\n"""\n${cleanText}\n"""`,
                    },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.15,
                maxOutputTokens: 1600,
                responseMimeType: "application/json",
              },
            }),
          }
        );
        clearTimeout(timer);
        if (!res.ok) return null;
        const data = await res.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const cleaned = raw.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
        const parsed = JSON.parse(cleaned);
        return parsed && parsed.improved_text ? parsed : null;
      } catch (_) {
        clearTimeout(timer);
        return null;
      }
    }

    // Asosiy chuqur tahlil modeli (13s), zaxira tezkor model (8s)
    let result = await callGemini("gemini-3.8-flash", 13000);
    if (!result) {
      result = await callGemini("gemini-3.8-flash-lite", 8000);
    }

    if (!result) {
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({
          error: "AI tahlilni yakunlay olmadi. Iltimos, 5 soniyadan keyin qayta bosing.",
        }),
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(result),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: "Server xatosi: " + (err.message || "Noma'lum xato"),
      }),
    };
  }
};
