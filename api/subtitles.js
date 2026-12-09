export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Faqat POST so'rov qabul qilinadi" });
  }

  try {
    const { videoId } = req.body || {};
    if (!videoId || typeof videoId !== "string") {
      return res.status(400).json({ error: "videoId ko'rsatilmagan" });
    }

    const cleanId = videoId.trim();
    let rawLines = [];

    // 1. YouTube IP blokini chetlab o'tuvchi subtitr shlyuzi orqali nemischa CC olish
    try {
      const tRes = await fetch("https://tactiq-apps-prod.tactiq.io/transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoUrl: `https://www.youtube.com/watch?v=${cleanId}`,
          langCode: "de"
        })
      });

      if (tRes.ok) {
        const tData = await tRes.json();
        const captions = Array.isArray(tData?.captions) ? tData.captions : [];
        rawLines = captions
          .map((c) => {
            const start = Number(Number(c.start || 0).toFixed(2));
            const dur = Number(Number(c.dur || 3).toFixed(2));
            const de = String(c.text || "")
              .replace(/[\r\n]+/g, " ")
              .replace(/\s+/g, " ")
              .trim();
            return {
              start,
              end: Number((start + Math.max(dur, 1.2)).toFixed(2)),
              de
            };
          })
          .filter((item) => item.de && !/^\[.*\]$/.test(item.de) && !/^\(.*\)$/.test(item.de));
      }
    } catch (e) {
      rawLines = [];
    }

    if (rawLines.length === 0) {
      return res.status(404).json({
        error: "Ushbu videoda nemischa subtitr (CC) topilmadi. Nemischa CC bor videoni tanlang."
      });
    }

    // 2. Gaplar orasidagi qisqa pauzalarni ulash (qora DE-UZ quti bo'shab qolmasligi uchun)
    for (let i = 0; i < rawLines.length - 1; i++) {
      const nextStart = rawLines[i + 1].start;
      if (rawLines[i].end > nextStart) {
        rawLines[i].end = nextStart;
      } else if (nextStart - rawLines[i].end < 2.5) {
        rawLines[i].end = nextStart;
      }
    }

    // 3. Gemini API orqali barcha gaplarni o'zbek tiliga tarjima qilish
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(200).json({
        subtitles: rawLines.map((r) => ({
          ...r,
          uz: "Tarjima uchun GEMINI_API_KEY sozlanmagan"
        }))
      });
    }

    const chunkSize = 70;
    const chunks = [];
    for (let i = 0; i < rawLines.length; i += chunkSize) {
      chunks.push(rawLines.slice(i, i + chunkSize));
    }

    const translatedChunks = await Promise.all(
      chunks.map(async (chunk) => {
        const numbered = chunk.map((item, idx) => `${idx}: ${item.de}`).join("\n");
        const prompt = `Sen professional nemis-o'zbek kino tarjimonisan. Quyidagi raqamlangan nemischa gaplarni kontekstga mos, tabiiy va tushunarli o'zbek tiliga tarjima qil.
Faqat JSON massiv qaytar: [{"i": 0, "uz": "..."}, ...]. Hech qanday qo'shimcha matn yoki markdown yozma.

${numbered}`;

        try {
          const gRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                  responseMimeType: "application/json",
                  temperature: 0.2
                }
              })
            }
          );

          const gData = await gRes.json();
          const rawText = gData?.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
          const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
          const parsed = JSON.parse(cleaned);
          const uzMap = new Map(
            Array.isArray(parsed) ? parsed.map((p) => [Number(p.i), String(p.uz || "")]) : []
          );

          return chunk.map((line, idx) => ({
            start: line.start,
            end: line.end,
            de: line.de,
            uz: uzMap.get(idx) || line.de
          }));
        } catch (err) {
          return chunk.map((line) => ({
            start: line.start,
            end: line.end,
            de: line.de,
            uz: line.de
          }));
        }
      })
    );

    const fullSubtitles = translatedChunks.flat();
    return res.status(200).json({
      count: fullSubtitles.length,
      subtitles: fullSubtitles
    });
  } catch (err) {
    return res.status(500).json({
      error: err.message || "Subtitrlarni qayta ishlashda server xatosi"
    });
  }
}
