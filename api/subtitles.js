export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST kerak" });

  try {
    const { videoId, rawSubtitles } = req.body || {};
    let rawLines = Array.isArray(rawSubtitles) ? rawSubtitles : [];

    // Agar brauzer tayyor subtitr yubormagan bo'lsa, serverdan TVHTML5/WEB orqali urinib ko'ramiz
    if (rawLines.length === 0 && videoId) {
      const cleanId = String(videoId).trim();
      let tracks = null;

      // YouTube TVHTML5_SIMPLY_EMBEDDED_PLAYER klienti server IP bloklarini chetlab o'tadi
      const clients = [
        {
          clientName: "TVHTML5_SIMPLY_EMBEDDED_PLAYER",
          clientVersion: "2.0",
          hl: "de",
          gl: "DE"
        },
        {
          clientName: "IOS",
          clientVersion: "19.29.1",
          deviceModel: "iPhone16,2",
          hl: "de",
          gl: "DE"
        }
      ];

      for (const client of clients) {
        if (tracks && tracks.length > 0) break;
        try {
          const pRes = await fetch("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              context: {
                client,
                thirdParty: { embedUrl: "https://www.youtube.com/" }
              },
              videoId: cleanId
            })
          });
          const pData = await pRes.json();
          tracks = pData?.captions?.playerCaptionsTracklistRenderer?.captionTracks || null;
        } catch (e) {}
      }

      if (!tracks || tracks.length === 0) {
        return res.status(404).json({
          error: "YouTube server so'rovini chekladi yoki videoda nemischa CC yo'q."
        });
      }

      const deTrack =
        tracks.find(t => t.languageCode === "de" && t.kind !== "asr") ||
        tracks.find(t => t.languageCode && t.languageCode.startsWith("de")) ||
        tracks[0];

      const subUrl = deTrack.baseUrl.includes("fmt=")
        ? deTrack.baseUrl.replace(/fmt=[^&]+/, "fmt=json3")
        : `${deTrack.baseUrl}&fmt=json3`;

      const subRes = await fetch(subUrl);
      const subJson = await subRes.json();

      for (const ev of subJson.events || []) {
        if (!ev.segs || typeof ev.tStartMs !== "number") continue;
        const text = ev.segs.map(s => s.utf8 || "").join("").replace(/\s+/g, " ").trim();
        if (!text || /^\[.*\]$/.test(text)) continue;
        const start = Number((ev.tStartMs / 1000).toFixed(2));
        const dur = Number(((ev.dDurationMs || 3500) / 1000).toFixed(2));
        rawLines.push({ start, end: Number((start + Math.max(dur, 1.2)).toFixed(2)), de: text });
      }
    }

    if (rawLines.length === 0) {
      return res.status(404).json({ error: "Subtitr matni topilmadi." });
    }

    // Vaqt oralig'ini silliq ulash
    for (let i = 0; i < rawLines.length - 1; i++) {
      if (rawLines[i + 1].start - rawLines[i].end < 2.5) {
        rawLines[i].end = rawLines[i + 1].start;
      }
    }

    // Gemini API orqali o'zbek tiliga tarjima qilish (Vercel 10s timeout bo'lmasligi uchun max 180 ta gap birinchi oqimda)
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(200).json({
        subtitles: rawLines.map(r => ({ ...r, uz: "GEMINI_API_KEY topilmadi" }))
      });
    }

    const chunkSize = 60;
    const chunks = [];
    for (let i = 0; i < rawLines.length; i += chunkSize) {
      chunks.push(rawLines.slice(i, i + chunkSize));
    }

    const translatedChunks = await Promise.all(
      chunks.map(async (chunk) => {
        const numbered = chunk.map((item, idx) => `${idx}: ${item.de}`).join("\n");
        const prompt = `Quyidagi nemischa kino/video gaplarini tabiiy o'zbek tiliga tarjima qil.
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
          const uzMap = new Map(parsed.map(p => [Number(p.i), String(p.uz || "")]));
          return chunk.map((line, idx) => ({ ...line, uz: uzMap.get(idx) || line.de }));
        } catch (e) {
          return chunk.map(line => ({ ...line, uz: line.de }));
        }
      })
    );

    return res.status(200).json({ subtitles: translatedChunks.flat() });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server xatosi" });
  }
}
