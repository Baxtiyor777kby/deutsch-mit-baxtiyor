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

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(200).end();

  const apiKey = process.env.GEMINI_API_KEY;
  const text = String(req.query.text || "").trim().slice(0, 600);
  const lang = req.query.lang === "uz" ? "uz" : "de";

  if (!text) return res.status(400).json({ error: "Matn bo'sh" });
  if (!apiKey) return res.status(500).json({ error: "GEMINI_API_KEY topilmadi" });

  // Nemischa uchun jonli suhbatdosh ohangi (robotdek o'qimasligi uchun)
  const langInstruction = lang === "uz"
    ? "Speak this Uzbek sentence warmly, naturally, and expressively like a friendly Uzbek teacher. Do not translate or add words, only say:"
    : "Speak this German sentence like a real, friendly native speaker from Germany in a natural everyday conversation — with authentic German melody, natural pauses, stress, and warmth (NOT robotic reading). Only say:";

  // Nemischa uchun Aoede (tabiiy suhbat ohangi), o'zbekcha uchun Puck
  const voiceName = lang === "uz" ? "Puck" : "Aoede";

  const models = [
    "gemini-2.5-flash-preview-tts"
  ];

  for (const model of models) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9500);

      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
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
                  prebuiltVoiceConfig: {
                    voiceName
                  }
                }
              }
            }
          })
        }
      );
      clearTimeout(timer);

      if (!resp.ok) continue;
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
    } catch (e) {}
  }

  return res.status(502).json({ error: "Ovoz yaratib bo'lmadi" });
}
