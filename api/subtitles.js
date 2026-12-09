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
    let tracks = null;

    // 1-USUL: YouTube InnerTube Player API orqali subtitr treklarini olish (eng barqaror)
    try {
      const playerRes = await fetch("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "com.google.android.youtube/19.09.37 (Linux; U; Android 11) gzip"
        },
        body: JSON.stringify({
          context: {
            client: {
              clientName: "ANDROID",
              clientVersion: "19.09.37",
              androidSdkVersion: 30,
              hl: "de",
              gl: "DE"
            }
          },
          videoId: cleanId
        })
      });

      if (playerRes.ok) {
        const playerData = await playerRes.json();
        tracks = playerData?.captions?.playerCaptionsTracklistRenderer?.captionTracks || null;
      }
    } catch (e) {
      tracks = null;
    }

    // 2-USUL (Zaxira): YouTube watch sahifasidan captionTracks ajratib olish
    if (!tracks || tracks.length === 0) {
      const watchRes = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(cleanId)}&hl=de`, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          "Accept-Language": "de-DE,de;q=0.9,en;q=0.8"
        }
      });
      const html = await watchRes.text();
      const match = html.match(/"captionTracks":(\[.*?\])/);
      if (match) {
        try {
          tracks = JSON.parse(match[1]);
        } catch (e) {
          tracks = null;
        }
      }
    }

    if (!tracks || tracks.length === 0) {
      return res.status(404).json({ error: "Bu videoda nemischa subtitr (CC) topilmadi." });
    }

    // Nemischa (de) subtitrni tanlash (avval qo'lda yozilgan rasmiy subtitr, bo'lmasa avtomatik)
    const deTrack =
      tracks.find(t => t.languageCode === "de" && t.kind !== "asr") ||
      tracks.find(t => t.languageCode === "de") ||
      tracks.find(t => t.languageCode && t.languageCode.startsWith("de")) ||
      tracks[0];

    if (!deTrack || !deTrack.baseUrl) {
      return res.status(404).json({ error: "Subtitr oqimi havolasi topilmadi." });
    }

    // 3. Barcha vaqt tamg'alari va nemischa gaplarni JSON3 formatida yuklash
    const subUrl = deTrack.baseUrl.includes("fmt=")
      ? deTrack.baseUrl.replace(/fmt=[^&]+/, "fmt=json3")
      : `${deTrack.baseUrl}&fmt=json3`;

    const subRes = await fetch(subUrl);
    if (!subRes.ok) {
      return res.status(502).json({ error: "YouTube subtitr faylini yuklab bo'lmadi." });
    }

    const subJson = await subRes.json();
    const rawLines = [];

    for (const ev of subJson.events || []) {
      if (!ev.segs || typeof ev.tStartMs !== "number") continue;
      const text = ev.segs
        .map(s => s.utf8 || "")
        .join("")
        .replace(/[\r\n]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      if (!text || /^\[.*\]$/.test(text) || /^\(.*\)$/.test(text)) continue;

      const start = Number((ev.tStartMs / 1000).toFixed(2));
      const dur = Number(((ev.dDurationMs || 3500) / 1000).toFixed(2));
      const end = Number((start + Math.max(dur, 1.2)).toFixed(2));

      // Bir xil vaqtda takrorlangan qatorlarni birlashtirish
      const prev = rawLines[rawLines.length - 1];
      if (prev && Math.abs(prev.start - start) < 0.3) {
        prev.de = `${prev.de} ${text}`.trim();
        prev.end = Math.max(prev.end, end);
      } else {
        rawLines.push({ start, end, de: text });
      }
    }

    if (rawLines.length === 0) {
      return res.status(404).json({ error: "Videoda o'qiladigan matnli subtitrlar topilmadi." });
    }

    // Ketma-ket gaplar orasida qora quti bo'shab qolmasligi uchun vaqtlarni silliq ulash
    for (let i = 0; i < rawLines.length - 1; i++) {
      const nextStart = rawLines[i + 1].start;
      if (rawLines[i].end > nextStart) {
        rawLines[i].end = nextStart;
      } else if (nextStart - rawLines[i].end < 2.5) {
        rawLines[i].end = nextStart;
      }
    }

    // 4. Gemini API orqali barcha gaplarni o'zbek tiliga parallel tarjima qilish
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(200).json({
        subtitles: rawLines.map(r => ({ ...r, uz: "Tarjima uchun GEMINI_API_KEY sozlanmagan" }))
      });
    }

    const chunkSize = 50;
    const chunks = [];
    for (let i = 0; i < rawLines.length; i += chunkSize) {
      chunks.push(rawLines.slice(i, i + chunkSize));
    }

    // Vercel timeout bo'lmasligi uchun parallel guruhlar bilan tarjima qilamiz
    const batchLimit = 6;
    const fullSubtitles = [];

    for (let b = 0; b < chunks.length; b += batchLimit) {
      const currentBatch = chunks.slice(b, b + batchLimit);

      const batchResults = await Promise.all(
        currentBatch.map(async (chunk) => {
          const numbered = chunk.map((item, idx) => `${idx}: ${item.de}`).join("\n");
          const prompt = `Sen professional nemis-o'zbek kino tarjimonisan. Quyidagi raqamlangan nemischa gaplarni kontekstga mos, tabiiy va tushunarli o'zbek tiliga tarjima qil.
Faqat va faqat JSON massiv qaytar: [{"i": 0, "uz": "..."}, ...]. Hech qanday tushuntirish yoki markdown yozma.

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
            const cleanedJson = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
            const parsed = JSON.parse(cleanedJson);
            const uzMap = new Map(
              Array.isArray(parsed) ? parsed.map(p => [Number(p.i), String(p.uz || "")]) : []
            );

            return chunk.map((line, idx) => ({
              start: line.start,
              end: line.end,
              de: line.de,
              uz: uzMap.get(idx) || line.de
            }));
          } catch (err) {
            return chunk.map(line => ({
              start: line.start,
              end: line.end,
              de: line.de,
              uz: line.de
            }));
          }
        })
      );

      for (const resChunk of batchResults) {
        fullSubtitles.push(...resChunk);
      }
    }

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
