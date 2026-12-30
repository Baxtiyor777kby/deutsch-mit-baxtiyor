const limit = 35000;
const maxSize = 3_000_000;
const preferred = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4'];
const preferredMime = () => preferred.find(mime => MediaRecorder.isTypeSupported?.(mime));

export function makeRecorder({ onStatus, onClip, onError }) {
  let current = null;
  const close = session => {
    clearInterval(session.timer);
    session.stream?.getTracks().forEach(track => track.stop());
  };
  return {
    get status() { return current?.state || 'idle'; },
    async start() {
      if (current) return;
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder !== 'function') {
        onError('Bu oynada mikrofon ochilmadi. Matn yozing, audio fayl yuklang yoki ilovani brauzerda oching.');
        return;
      }
      const session = { state: 'waiting' };
      current = session;
      onStatus('waiting');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true } });
        session.stream = stream;
        if (current !== session) { close(session); return; }
        const mimeType = preferredMime();
        const recorder = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 48000 } : undefined);
        const chunks = [];
        session.recorder = recorder;
        recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
        recorder.onerror = () => {
          if (current !== session) return;
          this.cancel();
          onError('Ovoz yozilmadi. Qayta urinib ko‘ring yoki audio fayl yuklang.');
        };
        recorder.onstop = () => {
          close(session);
          if (current !== session) return;
          current = null;
          const data = new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type || 'audio/webm' });
          if (data.size < 100 || data.size > maxSize) {
            onError('Yozuvni o‘qib bo‘lmadi. 2–35 soniya gapirib qayta yozing.');
          } else onClip(data);
          onStatus('idle');
        };
        recorder.start(300);
        session.state = 'recording';
        const started = Date.now();
        onStatus('recording', 0);
        session.timer = setInterval(() => {
          const elapsed = Date.now() - started;
          if (elapsed >= limit) this.stop();
          else onStatus('recording', Math.floor(elapsed / 1000));
        }, 250);
      } catch {
        close(session);
        if (current !== session) return;
        current = null;
        onError('Mikrofonga kira olmadik. Ruxsatni tekshiring, audio fayl yuklang yoki matn yuboring.');
        onStatus('idle');
      }
    },
    stop() {
      if (current?.state !== 'recording') return;
      current.state = 'finishing';
      clearInterval(current.timer);
      current.recorder.stop();
      onStatus('finishing');
    },
    cancel() {
      const session = current;
      current = null;
      if (!session) return;
      if (session.recorder?.state !== 'inactive') session.recorder?.stop();
      close(session);
    },
  };
}

export function encodeWav(samples, sampleRate = 16000) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const wav = new DataView(buffer);
  const label = (offset, name) => [...name].forEach((letter, index) => wav.setUint8(offset + index, letter.charCodeAt(0)));
  label(0, 'RIFF'); wav.setUint32(4, buffer.byteLength - 8, true);
  label(8, 'WAVE'); label(12, 'fmt '); wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true); wav.setUint16(22, 1, true);
  wav.setUint32(24, sampleRate, true); wav.setUint32(28, sampleRate * 2, true);
  wav.setUint16(32, 2, true); wav.setUint16(34, 16, true);
  label(36, 'data'); wav.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    wav.setInt16(44 + 2 * i, sample < 0 ? sample * 32768 : sample * 32767, true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

async function toWav(blob) {
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Offline) throw new Error('Audio decoder unavailable');
  const audio = await new Offline(1, 1, 16000).decodeAudioData(await blob.arrayBuffer());
  if (audio.duration > 45) throw new RangeError('duration');
  const context = new Offline(1, Math.max(1, audio.length), 16000);
  const source = context.createBufferSource();
  source.buffer = audio;
  source.connect(context.destination);
  source.start();
  const mono = await context.startRendering();
  return encodeWav(mono.getChannelData(0));
}

export function audioType(blob, filename = '') {
  const aliases = { 'audio/mp4': 'audio/m4a', 'video/mp4': 'audio/m4a', 'video/webm': 'audio/webm', 'audio/x-m4a': 'audio/m4a', 'audio/x-wav': 'audio/wav', 'application/ogg': 'audio/ogg' };
  const types = { m4a: 'audio/m4a', mp4: 'audio/m4a', wav: 'audio/wav', webm: 'audio/webm', ogg: 'audio/ogg', opus: 'audio/ogg', mp3: 'audio/mp3', aac: 'audio/aac', flac: 'audio/flac' };
  const type = (blob.type || '').split(';')[0];
  return aliases[type] || (Object.values(types).includes(type) ? type : types[filename.split('.').pop().toLowerCase()] || '');
}

export async function prepareAudio(blob, filename = '') {
  if (blob.size < 100 || blob.size > maxSize) throw new RangeError('size');
  let timer;
  let audio;
  const mime = audioType(blob, filename);
  try {
    audio = await Promise.race([
      toWav(blob),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('decode timeout')), 2600); }),
    ]);
  } catch (error) {
    if (error instanceof RangeError || !mime) throw error;
    audio = new Blob([blob], { type: mime });
  } finally { clearTimeout(timer); }
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(audio);
  });
  return { audioBase64: base64, audioMime: audio.type };
}
