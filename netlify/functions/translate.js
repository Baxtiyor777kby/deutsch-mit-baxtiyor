exports.handler = async function (event) {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };

  if (event.httpMethod === "OPTIONS") return { statusCode: 200, headers, body: "" };
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Method Not Allowed" }) };
  }

  try {
    const { text, direction } = JSON.parse(event.body || "{}");
    const cleanText = (text || "").trim();
    if (!cleanText) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "Matn kiritilmadi." }) };
    }

    const apiKey = (process.env.GEMINI_API_KEY || "").trim();
    const dirRule =
      direction === "de-uz"
        ? "Nemischadan O'zbekchaga tarjima qil (detected_lang='de')."
        : direction === "uz-de"
        ? "O'zbekchadan Nemischaga tarjima qil (detected_lang='uz')."
        : "Tilni aniqla: nemischa bo'lsa o'zbekchaga (detected_lang='de'), o'zbekcha bo'lsa nemischaga (detected_lang='uz').";

    const prompt = `Nemis-o'zbek tarjimon. ${dirRule}
Faqat valid JSON qaytar:
{"detected_lang":"de","translation":"...","german_text":"nemischa so'z/gap","article":"der/die/das yoki bo'sh","part_of_speech":"Ot/Fe'l/Sifat/Gap","grammar_note":"Plural yoki Perfekt","example_de":"1 misol gap","example_uz":"tarjimasi"}
Matn: "${cleanText}"`;

    if (apiKey) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-lite:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.1,
                maxOutputTokens: 300,
                responseMimeType: "application/json",
                thinkingConfig: { thinkingBudget: 0 },
              },
            }),
          }
        );
        clearTimeout(timer);

        if (res.ok) {
          const data = await res.json();
          const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          const parsed = JSON.parse(raw.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim());
          if (parsed && parsed.translation) {
            return { statusCode: 200, headers, body: JSON.stringify(parsed) };
          }
        }
      } catch (_) {
        clearTimeout(timer);
      }
    }

    // Zaxira tezkor tarjima (hech qachon qotmaydi)
    const isDe = direction === "de-uz" || (direction === "auto" && /[äöüß]|^(der|die|das|ein|eine|ich|du|er|sie|wir)\b/i.test(cleanText));
    const sl = isDe ? "de" : "uz";
    const tl = isDe ? "uz" : "de";

    const gRes = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&q=${encodeURIComponent(cleanText)}`
    );
    const gData = await gRes.json();
    const translated = (gData?.[0] || []).map((x) => x[0]).join("").trim();

    if (!translated) {
      return { statusCode: 502, headers, body: JSON.stringify({ error: "Tarjima olinmadi, qayta urining." }) };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        detected_lang: sl,
        translation: translated,
        german_text: sl === "de" ? cleanText : translated,
        article: "",
        part_of_speech: sl === "de" ? "DE → UZ" : "UZ → DE",
        grammar_note: "",
        example_de: "",
        example_uz: "",
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Xatolik: " + (err.message || "Noma'lum") }),
    };
  }
};
