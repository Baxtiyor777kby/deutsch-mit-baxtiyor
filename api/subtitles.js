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

    // 1-MANBA: Tactiq API (de -> asl til)
    for (const lang of ["de", ""]) {
      if (rawLines.length > 0) break;
      try {
        const bodyObj = { videoUrl: `https://www.youtube.com/watch?v=${cleanId}` };
        if (lang) bodyObj.langCode = lang;

        const tRes = await fetch("https://tactiq-apps-prod.tactiq.io/transcript", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bodyObj)
        });

        if (tRes.ok) {
          const tData = await tRes.json();
          const captions = Array.isArray(tData?.captions) ? tData.captions : [];
          rawLines = captions
            .map((c) => {
              const start = Number(Number(c.start || 0).toFixed(2));
              const dur = Number(Number(c.dur || 3).toFixed(2));
              const de = String(c.text || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
              return { start, end: Number((start + Math.max(dur, 1.2)).toFixed(2)), de };
            })
            .filter((item) => item.de && !/^\[.*\]$/.test(item.de) && !/^\(.*\)$/.test(item.de));
        }
      } catch (e) {}
    }

    // 2-MANBA (Zaxira): YouTube TimedText XML API (to'g'ridan-to'g'ri XML oqim)
    if (rawLines.length === 0) {
      const xmlUrls = [
        `https://www.youtube.com/api/timedtext?v=${encodeURIComponent(cleanId)}&lang=de`,
        `https://www.youtube.com/api/timedtext?v=${encodeURIComponent(cleanId)}&lang=de&kind=asr`
      ];

      for (const xUrl of xmlUrls) {
        if (rawLines.length > 0) break;
        try {
          const xRes = await fetch(xUrl, {
            headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" }
          });
          const xml = await xRes.text();
          if (xml && xml.includes("<text")) {
            const regex = /<text start="([\d.]+)"(?: dur="([\d.]+)")?[^>]*>([\s\S]*?)<\/text>/g;
            let m;
            while ((m = regex.exec(xml)) !== null) {
              const start = Number(Number(m[1]).toFixed(2));
              const dur = Number(Number(m[2] || 3).toFixed(2));
              const de = m[3]
                .replace(/&amp;/g, "&")
                .replace(/&quot;/g, '"')
                .replace(/&#39;/g, "'")
                .replace(/&lt;/g, "<")
                .replace(/&gt;/g, ">")
                .replace(/<[^>]+>/g, "")
                .replace(/\s+/g, " ")
                .trim();
              if (de && !/^\[.*\]$/.test(de)) {
                rawLines.push({ start, end: Number((start + Math.max(dur, 1.2)).toFixed(2)), de });
              }
            }
          }
        } catch (e) {}
      }
    }

    if (rawLines.length === 0) {
      return res.status(404).json({
        error: "Ushbu videoda nemischa subtitr (CC) ochiq emas. Boshqa videoni tanlang."
      });
    }

    // Gaplar orasidagi bo'shliqni ulash (qora oyna uzilib qolmasligi uchun)
    for (let i = 0; i < rawLines.length - 1; i++) {
      const nextStart = rawLines[i + 1].start;
      if (rawLines[i].end > nextStart || nextStart - rawLines[i].end < 2.5) {
        rawLines[i].end = nextStart;
      }
    }

    // 3. Gemini API orqali o'zbek tiliga parallel tarjima qilish
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(200).json({
        subtitles: rawLines.map((r) => ({ ...r, uz: "GEMINI_API_KEY sozlanmagan" }))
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
        const prompt = `Sen nemis-o'zbek kino tarjimonisan. Quyidagi raqamlangan nemischa gaplarni tabiiy o'zbek tiliga tarjima qil.
Faqat JSON massiv qaytar: [{"i": 0, "uz": "..."}, ...].

${numbered}`;

        try {
          const gRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { responseMimeType: "application/json", temperature: 0.2 }
              })
            }
          );
          const gData = await gRes.json();
          const rawText = gData?.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
          const parsed = JSON.parse(rawText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim());
          const uzMap = new Map(Array.isArray(parsed) ? parsed.map((p) => [Number(p.i), String(p.uz || "")]) : []);
          return chunk.map((line, idx) => ({
            start: line.start,
            end: line.end,
            de: line.de,
            uz: uzMap.get(idx) || line.de
          }));
        } catch (err) {
          return chunk.map((line) => ({ start: line.start, end: line.end, de: line.de, uz: line.de }));
        }
      })
    );

    const fullSubtitles = translatedChunks.flat();
    return res.status(200).json({ count: fullSubtitles.length, subtitles: fullSubtitles });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server xatosi" });
  }
}
