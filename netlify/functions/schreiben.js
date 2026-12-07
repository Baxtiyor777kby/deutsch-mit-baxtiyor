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
        ? "Rejim: O'quvchining erkin matni (E-Mail, xat yoki forum kommenti)."
        : `Imtihon: ${examType || "telc / Goethe"} | Daraja: ${targetLevel} | Mavzu: ${taskTitle || ""} | Shart: ${taskPrompt || ""}`;

    const prompt = `Sen 20 yillik tajribali DaF (nemis tili) ustozisan. O'zbekistonlik o'quvchi yozgan nemischa matnni tekshir.
${taskContext}

QOIDALAR:
1. Faqat valid JSON obyekt qaytar.
2. Izohlarni aniq O'ZBEK tilida yoz (nemischa misollar nemis tilida qolsin).
3. Murojaat (du/Sie), punktlar bajarilishi, grammatika/artikl/so'z tartibi xatolari, B1/B2 bog'lovchilar (Konnektoren) tavsiyasi va mukammallashtirilgan tabiiy variantni ber.

JSON formati:
{
  "detected_level": "B1",
  "score": "13.5 / 15 ball",
  "overall_feedback": "Umumiy ustoz xulosasi (o'zbekcha, 2 gap)",
  "register_check": "Murojaat uslubi (du/Sie) va xat boshi/oxiri tahlili",
  "task_fulfillment": "Topshiriq sharti va punktlar bajarilishi tahlili",
  "mistakes": [
    {"wrong": "xato parcha", "correct": "to'g'ri variant", "explanation": "qisqa o'zbekcha izoh"}
  ],
  "connectors": [
    {"word": "obwohl / deshalb / außerdem", "tip": "o'zbekcha tavsiya va nemischa namuna"}
  ],
  "improved_text": "Xatosiz va tabiiy nemis tilidagi to'liq namuna matn"
}

Matn:
"""
${cleanText}
"""`;

    const models = [
      "gemini-3.8-flash",
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite"
    ];

    let lastError = "Model band";

    for (const model of models) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.15,
                maxOutputTokens: 1100,
                responseMimeType: "application/json",
                thinkingConfig: { thinkingBudget: 0 },
              },
            }),
          }
        );

        clearTimeout(timer);
        const data = await res.json();

        if (!res.ok) {
          lastError = data?.error?.message || `API xatosi (${res.status})`;
          continue;
        }

        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const cleaned = raw.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
        const parsed = JSON.parse(cleaned);

        if (parsed && parsed.improved_text) {
          return {
            statusCode: 200,
            headers,
            body: JSON.stringify(parsed),
          };
        }
      } catch (e) {
        clearTimeout(timer);
        lastError = e && e.name === "AbortError" ? "Vaqt tugadi" : e.message;
      }
    }

    return {
      statusCode: 503,
      headers,
      body: JSON.stringify({
        error: "Serverda yuklama yuqori (" + lastError + "). 3 soniyadan keyin qayta bosing.",
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: "Xatolik: " + (err.message || "Noma'lum xato"),
      }),
    };
  }
};
