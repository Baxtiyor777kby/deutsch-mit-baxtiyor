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
    const { text, direction } = JSON.parse(event.body || "{}");
    const cleanText = (text || "").trim();
    if (!cleanText) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Matn kiritilmadi." }),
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

    const dirInstruction =
      direction === "de-uz"
        ? "Yo'nalish: Nemis tilidan O'zbek tiliga tarjima qil (detected_lang = 'de')."
        : direction === "uz-de"
        ? "Yo'nalish: O'zbek tilidan Nemis tiliga tarjima qil (detected_lang = 'uz')."
        : "Yo'nalish: Kiruvchi matn tilini avtomatik aniqla. Agar nemischa bo'lsa o'zbekchaga (detected_lang = 'de'), agar o'zbekcha bo'lsa nemischaga (detected_lang = 'uz') tarjima qil.";

    const prompt = `Sen "Deutsch mit Baxtiyor" platformasining nemis-o'zbek tarjimoni va grammatika ustozisan.
${dirInstruction}
Faqat valid JSON qaytar:
- "translation" bo'sh bo'lmasin.
- Nemischa ot (Substantiv) bo'lsa artiklini ("der", "die" yoki "das") va "Plural: ..." shaklini yoz, bosh harf bilan yoz.
- Fe'l bo'lsa "grammar_note" ga Perfekt shaklini yoz (masalan: Perfekt: hat gelernt).
- "german_text" ga nemischa so'z (artikli bilan) yoki gapni yoz.

Format:
{"detected_lang":"de","translation":"...","german_text":"...","article":"","part_of_speech":"...","grammar_note":"...","example_de":"...","example_uz":"..."}

Matn: "${cleanText}"`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7500);

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    clearTimeout(timer);
    const data = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        headers,
        body: JSON.stringify({
          error: data?.error?.message || `Gemini API xatosi (${response.status})`,
        }),
      };
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const cleanedJson = rawText
      .replace(/^```json\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();

    const parsed = JSON.parse(cleanedJson);
    if (!parsed || !parsed.translation) {
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ error: "AI bo'sh javob qaytardi, qayta bosing." }),
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(parsed),
    };
  } catch (err) {
    const isTimeout = err && err.name === "AbortError";
    return {
      statusCode: isTimeout ? 504 : 500,
      headers,
      body: JSON.stringify({
        error: isTimeout
          ? "Server javobi kechikdi (7.5s). Qayta urinib ko'ring."
          : "Xatolik: " + (err.message || "Noma'lum xato"),
      }),
    };
  }
};
