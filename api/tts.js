import crypto from "crypto";

const TRUSTED_CLIENT_TOKEN = "6A5AA1D4EAFF4E9FB37E23D68491D6F4";
const CHROMIUM_FULL_VERSION = "130.0.2849.68";
const CHROMIUM_MAJOR_VERSION = "130";
const SEC_MS_GEC_VERSION = `1-${CHROMIUM_FULL_VERSION}`;

function generateSecMsGec() {
  const ticks = BigInt(Math.floor(Date.now() / 1000) + 11644473600) * 10000000n;
  const roundedTicks = ticks - (ticks % 3000000000n);
  const strToHash = `${roundedTicks}${TRUSTED_CLIENT_TOKEN}`;
  return crypto.createHash("sha256").update(strToHash, "ascii").digest("hex").toUpperCase();
}

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function synthesizeEdgeTts(text, lang) {
  return new Promise((resolve, reject) => {
    const WebSocketImpl = globalThis.WebSocket;
    if (!WebSocketImpl) {
      return reject(new Error("WebSocket mavjud emas"));
    }

    const voice = lang === "uz" ? "uz-UZ-SardorNeural" : "de-DE-ConradNeural";
    const xmlLang = lang === "uz" ? "uz-UZ" : "de-DE";
    const rate = lang === "uz" ? "+4%" : "-4%";

    const reqId = crypto.randomUUID().replace(/-/g, "");
    const secMsGec = generateSecMsGec();
    const wsUrl =
      `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1` +
      `?TrustedClientToken=${TRUSTED_CLIENT_TOKEN}` +
      `&Sec-MS-GEC=${secMsGec}` +
      `&Sec-MS-GEC-Version=${SEC_MS_GEC_VERSION}` +
      `&ConnectionId=${reqId}`;

    const ws = new WebSocketImpl(wsUrl);
    ws.binaryType = "arraybuffer";
    const audioChunks = [];
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try { ws.close(); } catch (e) {}
        reject(new Error("TTS timeout"));
      }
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

      const ssml =
        `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${xmlLang}'>` +
        `<voice name='${voice}'><prosody pitch='+0Hz' rate='${rate}'>${escapeXml(text)}</prosody></voice>` +
        `</speak>`;

      const ssmlMsg =
        `X-RequestId:${reqId}\r\n` +
        `Content-Type:application/ssml+xml\r\n` +
        `X-Timestamp:${new Date().toISOString()}\r\n` +
        `Path:ssml\r\n\r\n` +
        ssml;
      ws.send(ssmlMsg);
    };

    ws.onmessage = (event) => {
      if (typeof event.data === "string") {
        if (event.data.includes("Path:turn.end")) {
          clearTimeout(timer);
          settled = true;
          try { ws.close(); } catch (e) {}
          resolve(Buffer.concat(audioChunks));
        }
      } else if (event.data instanceof ArrayBuffer) {
        const buf = Buffer.from(event.data);
        if (buf.length > 2) {
          const headerLen = buf.readUInt16BE(0);
          const audioData = buf.subarray(2 + headerLen);
          if (audioData.length > 0) audioChunks.push(audioData);
        }
      }
    };

    ws.onerror = () => {
      if (!settled) {
        clearTimeout(timer);
        settled = true;
        reject(new Error("Edge TTS ulanish xatosi"));
      }
    };

    ws.onclose = () => {
      if (!settled) {
        clearTimeout(timer);
        settled = true;
        if (audioChunks.length > 0) resolve(Buffer.concat(audioChunks));
        else reject(new Error("Audio olinmadi"));
      }
    };
  });
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(200).end();

  const text = String(req.query.text || "").trim().slice(0, 400);
  const lang = req.query.lang === "uz" ? "uz" : "de";

  if (!text) return res.status(400).json({ error: "Matn bo'sh" });

  try {
    const mp3Buffer = await synthesizeEdgeTts(text, lang);
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "public, max-age=86400");
    return res.status(200).send(mp3Buffer);
  } catch (err) {
    // Zaxira sifatida Google TTS
    try {
      const gUrl = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(text)}`;
      const gResp = await fetch(gUrl, { headers: { "User-Agent": "Mozilla/5.0" } });
      if (gResp.ok) {
        const arrBuf = await gResp.arrayBuffer();
        res.setHeader("Content-Type", "audio/mpeg");
        return res.status(200).send(Buffer.from(arrBuf));
      }
    } catch (e) {}
    return res.status(502).json({ error: err.message });
  }
}
