import crypto from "crypto";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  if (req.method === "OPTIONS") return res.status(200).end();

  const text = String(req.query.text || "").trim().slice(0, 500);
  const lang = req.query.lang === "uz" ? "uz" : "de";

  if (!text) {
    return res.status(400).json({ error: "Matn bo'sh" });
  }

  // 1-USUL: Sof O'zbek (MadinaNeural) va Nemis (KatjaNeural) neyron ovozlari
  try {
    const audioBuffer = await synthesizeEdgeTTS(text, lang);
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "public, max-age=86400");
    return res.status(200).send(audioBuffer);
  } catch (edgeErr) {
    // 2-USUL (zaxira): Google TTS
    try {
      const tl = lang === "uz" ? "uz" : "de";
      const gUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(text)}`;
      const gResp = await fetch(gUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }
      });
      if (!gResp.ok) throw new Error("Google TTS failed: " + gResp.status);
      const arr = await gResp.arrayBuffer();
      res.setHeader("Content-Type", "audio/mpeg");
      return res.status(200).send(Buffer.from(arr));
    } catch (gErr) {
      return res.status(500).json({ error: "TTS ishlamadi: " + edgeErr.message });
    }
  }
}

function escapeXml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function synthesizeEdgeTTS(text, lang) {
  const WebSocketImpl = globalThis.WebSocket || (await import("ws")).default;
  const trustedClientToken = "6A5AA1D4EAFF4E9FB37E23D68491D6F4";
  const connId = crypto.randomBytes(16).toString("hex");
  const url = `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${trustedClientToken}&ConnectionId=${connId}`;

  const voice = lang === "uz" ? "uz-UZ-MadinaNeural" : "de-DE-KatjaNeural";
  const xmlLang = lang === "uz" ? "uz-UZ" : "de-DE";
  const rate = lang === "uz" ? "+0%" : "-4%";

  return new Promise((resolve, reject) => {
    const ws = new WebSocketImpl(url, {
      headers: {
        "Pragma": "no-cache",
        "Cache-Control": "no-cache",
        "Origin": "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0"
      }
    });

    const chunks = [];
    const timer = setTimeout(() => {
      try { ws.close(); } catch (e) {}
      reject(new Error("Edge TTS timeout"));
    }, 9000);

    ws.onopen = () => {
      const configMsg =
        `X-Timestamp:${new Date().toISOString()}\r\n` +
        `Content-Type:application/json; charset=utf-8\r\n` +
        `Path:speech.config\r\n\r\n` +
        JSON.stringify({
          context: {
            synthesis: {
              audio: {
                metadataoptions: { sentenceBoundaryEnabled: "false", wordBoundaryEnabled: "false" },
                outputFormat: "audio-24khz-48kbitrate-mono-mp3"
              }
            }
          }
        });
      ws.send(configMsg);

      const reqId = crypto.randomBytes(16).toString("hex");
      const ssml = `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${xmlLang}'><voice name='${voice}'><prosody rate='${rate}'>${escapeXml(text)}</prosody></voice></speak>`;
      const ssmlMsg =
        `X-RequestId:${reqId}\r\n` +
        `Content-Type:application/ssml+xml\r\n` +
        `X-Timestamp:${new Date().toISOString()}\r\n` +
        `Path:ssml\r\n\r\n` +
        ssml;
      ws.send(ssmlMsg);
    };

    ws.onmessage = async (event) => {
      const data = event.data;
      if (typeof data === "string") {
        if (data.includes("Path:turn.end")) {
          clearTimeout(timer);
          ws.close();
          if (chunks.length === 0) reject(new Error("Empty audio"));
          else resolve(Buffer.concat(chunks));
        }
      } else {
        const buf = Buffer.isBuffer(data)
          ? data
          : Buffer.from(data instanceof ArrayBuffer ? data : await data.arrayBuffer());
        const marker = Buffer.from("Path:audio\r\n");
        const idx = buf.indexOf(marker);
        if (idx !== -1) {
          chunks.push(buf.subarray(idx + marker.length));
        }
      }
    };

    ws.onerror = (err) => {
      clearTimeout(timer);
      reject(err instanceof Error ? err : new Error("WebSocket error"));
    };
  });
}
