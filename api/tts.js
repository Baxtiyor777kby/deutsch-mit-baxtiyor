function pcmToWavBuffer(pcmBase64, sampleRate = 24000) {
  const pcmBuf = Buffer.from(pcmBase64, "base64");
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuf.length;

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuf]);
}

async function fetchFallbackMp3(text, lang) {
  const tl = lang === "uz" ? "tr" : "de"; // o'zbekcha uchun eng yaqin fonetik fallback, nemischa uchun sof de
  const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(text.slice(0, 200))}`;
  const resp = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36"
    }
  });
  if (!resp.ok) return null;
  const arr = await resp.arrayBuffer();
  return Buffer.from(arr);
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(200).end();

  const apiKey = process.env.GEMINI_API_KEY;
  const text = String(req.query.text || "").trim().slice(0, 500);
  const lang = req.query.lang === "uz" ? "uz" : "de";

  if (!text) return res.status(400).json({ error: "Matn bo'sh" });

  // 1. Gemini Native Neural Voice (eng tabiiy nemis/o'zbek ovozi)
  if (apiKey) {
    const langInstruction = lang === "uz"
      ? "Speak this Uzbek sentence warmly and clearly like a friendly Uzbek teacher. Only say:"
      : "Speak this German sentence naturally like a native speaker from Germany in everyday conversation. Only say:";

    const voiceName = lang === "uz" ? "Puck" : "Aoede";

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7500);

      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${langInstruction}\n"${text}"` }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName }
                }
              }
            }
          })
        }
      );
      clearTimeout(timer);

      if (resp.ok) {
        const data = await resp.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        for (const p of parts) {
          if (p?.inlineData?.data) {
            const mime = p.inlineData.mimeType || "audio/L16;rate=24000";
            if (mime.includes("L16") || mime.includes("pcm")) {
              const rateMatch = mime.match(/rate=(\d+)/);
              const rate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
              const wavBuf = pcmToWavBuffer(p.inlineData.data, rate);
              res.setHeader("Content-Type", "audio/wav");
              res.setHeader("Cache-Control", "public, max-age=86400");
              return res.status(200).send(wavBuf);
            }
            res.setHeader("Content-Type", mime);
            res.setHeader("Cache-Control", "public, max-age=86400");
            return res.status(200).send(Buffer.from(p.inlineData.data, "base64"));
          }
        }
      }
    } catch (e) {}
  }

  // 2. Zaxira MP3 ovoz (hech qachon jim qolmasligi uchun)
  try {
    const mp3Buf = await fetchFallbackMp3(text, lang);
    if (mp3Buf && mp3Buf.length > 100) {
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Cache-Control", "public, max-age=86400");
      return res.status(200).send(mp3Buf);
    }
  } catch (e) {}

  return res.status(502).json({ error: "Ovoz yaratib bo'lmadi" });
}
