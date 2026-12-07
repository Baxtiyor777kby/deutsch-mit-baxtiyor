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

    const systemPrompt = `Sen "Deutsch mit Baxtiyor" o'quv platformasining professional nemis-o'zbek tili tarjimoni va grammatika ustozisan.
${dirInstruction}

QAT'IY QOIDALAR:
1. Faqat valid JSON obyekt qaytar (hech qanday markdown \`\`\`json belgilarisiz).
2. "translation" maydoni HECH QACHON bo'sh bo'lmasin — aniq va tabiiy tarjimani yoz.
3. Agar nemischa so'z OT (Substantiv) bo'lsa, artiklini ("der", "die" yoki "das") va ko'plik shaklini ("Plural: ...") aniq ko'rsat. Nemischa otlar bosh harf bilan yozilsin.
4. Agar FE'L (Verb) bo'lsa, Infinitiv va Perfekt shaklini (masalan: lernen — hat gelernt, gehen — ist gegangen) "grammar_note" maydonida yoz.
5. "german_text" maydoniga har doim nemischa so'z (artikli bilan) yoki nemischa gapni yoz.

JSON formati:
{
  "detected_lang": "uz",
  "translation": "das Buch",
  "german_text": "das Buch",
  "article": "das",
  "part_of_speech": "Ot (Substantiv)",
  "grammar_note": "Plural: die Bücher",
  "example_de": "Ich lese ein interessantes Buch.",
  "example_uz": "Men qiziqarli kitob o'qiyapman."
}`;

    const models = [
      "gemini-3.8-flash",
      "gemini-3.5-flash",
      "gemini-3-flash",
      "gemini-2.5-flash"
    ];

    let parsedResult = null;
    let lastApiError = "";

    for (const model of models) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `${systemPrompt}\n\nTarjima qilinadigan matn:\n"${cleanText}"`,
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        lastApiError = data?.error?.message || `API xatosi (${response.status})`;
        continue;
      }

      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      if (!rawText) {
        lastApiError = "AI javob qaytarmadi.";
        continue;
      }

      const cleanedJson = rawText
        .replace(/^```json\s*/i, "")
        .replace(/```\s*$/i, "")
        .trim();

      const candidateObj = JSON.parse(cleanedJson);
      if (candidateObj && candidateObj.translation) {
        parsedResult = candidateObj;
        break;
      }
    }

    if (!parsedResult) {
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({
          error: `Tarjima olinmadi: ${lastApiError || "Noma'lum xatolik"}`,
        }),
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(parsedResult),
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
