exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { text, direction } = JSON.parse(event.body || "{}");
    if (!text || !text.trim()) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Matn kiritilmadi." }),
      };
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: "Serverda GEMINI_API_KEY sozlanmagan." }),
      };
    }

    const dirInstruction =
      direction === "de-uz"
        ? "Yo'nalish: Nemis tilidan O'zbek tiliga."
        : direction === "uz-de"
        ? "Yo'nalish: O'zbek tilidan Nemis tiliga."
        : "Yo'nalish: Kiruvchi matn tilini avtomatik aniqla (agar nemischa bo'lsa o'zbekchaga, agar o'zbekcha bo'lsa nemischaga tarjima qil).";

    const systemPrompt = `Sen "Deutsch mit Baxtiyor" o'quv platformasining professional nemis-o'zbek tili tarjimoni va grammatika ustozisan.
${dirInstruction}

QAT'IY QOIDALAR:
1. Har doim faqat valid JSON formatida javob qaytar (hech qanday markdown \`\`\`json belgilarisiz).
2. Agar kiruvchi so'z yoki tarjima qilingan nemischa asosiy so'z OT (Substantiv) bo'lsa, uning aniq artiklini ("der", "die" yoki "das") va ko'plik shaklini ("Plural") HECH QACHON adashmasdan ko'rsat. Nemischa otlar doimo bosh harf bilan yozilsin.
3. Agar FE'L (Verb) bo'lsa, Infinitiv va Perfekt shaklini (masalan: gehen -> ist gegangen) ko'rsat.
4. Agar butun GAP yoki MATN bo'lsa, tabiiy va grammatik mukammal (telc B1/B2 darajasida) tarjima qil, asosiy nemischa gapni "german_text" maydoniga yoz.

JSON tuzilmasi quyidagicha bo'lsin:
{
  "detected_lang": "de" yoki "uz",
  "translation": "Asosiy tarjima (agar nemischaga tarjima bo'lsa va ot bo'lsa artikli bilan: masalan 'der Tisch')",
  "german_text": "Talaffuz qilinishi kerak bo'lgan toza nemischa so'z (artikli bilan) yoki nemischa gap",
  "article": "der" yoki "die" yoki "das" yoki "" (agar ot bo'lmasa bo'sh qoldir),
  "part_of_speech": "Ot (Substantiv)" / "Fe'l (Verb)" / "Sifat (Adjektiv)" / "Gap / Ibora",
  "grammar_note": "Ko'plik shakli (masalan: Plural: die Tische) yoki Perfekt shakli (hat/ist ...) yoki qisqa grammatik izoh",
  "example_de": "Nemis tilida tabiiy va tushunarli 1 ta misol gap",
  "example_uz": "Misol gapning o'zbekcha tarjimasi"
}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: `${systemPrompt}\n\nTarjima qilinadigan matn:\n"${text.trim()}"` }],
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
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(rawText);

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Tarjima xizmatida xatolik yuz berdi.", details: err.message }),
    };
  }
};