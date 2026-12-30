import { generateJson } from '../lib/gemini.js';

const string = { type: 'STRING' };
const arrayOfObjects = (keys) => ({
  type: 'ARRAY',
  items: { type: 'OBJECT', properties: Object.fromEntries(keys.map(key => [key, string])), required: keys },
});
const coachFields = ['strength', 'next_step'];
const fields = ['recognized_speech', 'detected_language', 'verdict', 'uz_reply', 'de_reply', 'corrected_de', 'sample_answer', 'pronunciation_tip'];
const schema = {
  type: 'OBJECT',
  properties: {
    ...Object.fromEntries([...fields, ...coachFields].map(field => [field, string])),
    detected_language: { type: 'STRING', enum: ['de', 'uz', 'ru', 'mixed', 'other', 'unknown'] },
    verdict: { type: 'STRING', enum: ['correct', 'improve', 'translation', 'question', 'unclear'] },
    mistakes: arrayOfObjects(['wrong', 'correct', 'explanation']),
    useful_phrases: arrayOfObjects(['phrase', 'meaning']),
  },
};
const supportedAudio = new Set(['audio/wav', 'audio/m4a', 'audio/ogg', 'audio/webm', 'audio/aac', 'audio/mp3', 'audio/mpeg', 'audio/flac']);
const mimeAliases = { 'application/ogg': 'audio/ogg', 'video/webm': 'audio/webm', 'audio/x-wav': 'audio/wav', 'audio/mp4': 'audio/m4a', 'audio/x-m4a': 'audio/m4a', 'video/mp4': 'audio/m4a' };
const str = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const languageCodes = ['auto', 'de', 'uz', 'ru'];

function feedbackRequest(mode, audio, compact) {
  const exam = mode === 'exam';
  const keys = ['detected_language', 'verdict', 'uz_reply', 'corrected_de',
    ...(audio ? ['recognized_speech'] : []),
    ...(exam ? ['sample_answer', 'next_step'] : ['de_reply']),
    ...(compact ? [] : ['mistakes', 'useful_phrases']),
    ...(exam && !compact ? ['strength'] : []),
    ...(audio && !compact ? ['pronunciation_tip'] : []),
  ];
  const instruction = [
    'Siz nemis tili ustozisiz. O‘quvchining hozirgi fikriga javob bering. Izohlar tabiiy o‘zbekchada, misollar berilgan darajaga mos nemischada bo‘lsin.',
    audio
      ? 'Ovozni mustaqil aniqlang. recognized_speech maydonida aynan eshitilganini, ruscha bo‘lsa kirillda yozing. Savol matni yoki tarjimani transkriptga qo‘shmang. Til tanlovi faqat yordamchi belgi. Tushunarsiz ovozda verdict=unclear, detected_language=unknown, bo‘sh transkript va qayta yozish bo‘yicha uz_reply bering.'
      : 'input o‘quvchining yozma xabari. Uning tilini aniqlang.',
    'Nemischa gapda haqiqiy xato bo‘lsa verdict=improve, corrected_de da to‘g‘ri shakl va uz_reply da aniq sabab. To‘g‘ri bo‘lsa correct. O‘zbekcha yoki ruscha fikrni nemischaga aylantiring (translation, corrected_de). To‘g‘ri gapni xato demang.',
    exam
      ? 'Imtihon savoliga javobning mazmunini uz_reply da qisqa baholang. sample_answer da 2–3 gaplik javob yozing. next_step o‘quvchi ayta oladigan nemischa gap boshi bo‘lsin, masalan „Am liebsten lese ich …, weil …“. O‘qituvchi savolini yozmang.'
      : 'Erkin suhbat. Savolga (verdict=question) uz_reply da bevosita javob bering. de_reply da mos nemischa javob yoki so‘ralgan tarjimani yozing. Oddiy tarjimada yangi savol bermang va corrected_de ni bo‘sh qoldiring. Avvalgi suhbatni faqat zarur bo‘lsa ishlating.',
    compact ? 'Har bir maydonda faqat bitta qisqa fikr. Keraksiz maydonlar bo‘sh qolsin.'
      : 'mistakes da faqat nemischa xatolar (ko‘pi bilan ikkita), useful_phrases da mavzuga mos ikkita qisqa Redemittel va tarjimasi. Keraksiz maydonlar bo‘sh qolsin.',
    exam && !compact ? 'strength da aynan qaysi fikr muvaffaqiyatli chiqqanini ayting.' : '',
    audio && !compact ? 'pronunciation_tip da faqat aniq eshitilgan nemischa talaffuz muammosini ayting, aks holda bo‘sh qoldiring.' : '',
  ].filter(Boolean).join('\n');
  return {
    instruction,
    schema: {
      type: 'OBJECT',
      properties: Object.fromEntries(keys.map(key => [key, schema.properties[key]])),
      required: keys,
    },
    valid: data => !!data && !!str(data.uz_reply, 1800)
      && schema.properties.verdict.enum.includes(data.verdict)
      && schema.properties.detected_language.enum.includes(data.detected_language)
      && (data.verdict === 'unclear' || (
        (!audio || !!str(data.recognized_speech, 1800))
        && !!(str(exam ? data.sample_answer : data.de_reply, 1800) || str(data.corrected_de, 1800))
      )),
  };
}

async function getFeedback(mode, audio, parts) {
  const primaryTime = audio || mode === 'exam' ? 11500 : 9500;
  try {
    return await generateJson({
      ...feedbackRequest(mode, audio, false), parts, timeout: primaryTime, budget: 1,
    });
  } catch (error) {
    if (error.message === 'configuration') throw error;
    // Leave time for the WebView to receive and display the answer before its deadline.
    const retryParts = [...parts];
    if (mode === 'chat') {
      const request = JSON.parse(parts[0].text);
      retryParts[0] = { text: JSON.stringify({ ...request, history: request.history.slice(-2) }) };
    }
    return generateJson({
      ...feedbackRequest(mode, audio, true), parts: retryParts, timeout: 23000 - primaryTime,
    });
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Faqat POST so‘rovi qabul qilinadi.' });

  let body;
  try {
    body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) || {};
  } catch {
    return res.status(400).json({ error: 'So‘rovni o‘qib bo‘lmadi.' });
  }
  const mode = body.mode === 'exam' ? 'exam' : 'chat';
  const input = str(body.text, 1800);
  const rawAudio = typeof body.audioBase64 === 'string' ? body.audioBase64 : '';
  const receivedMime = str(body.audioMime, 80).split(';')[0].toLowerCase() || 'audio/webm';
  const mimeType = mimeAliases[receivedMime] || receivedMime;
  if (!input && !rawAudio) return res.status(400).json({ error: 'Javob yozing yoki ovoz yozib oling.' });
  if (rawAudio.length > 4_050_000) return res.status(413).json({ error: 'Ovozli yozuv juda katta. Qisqaroq yozuv yuboring.' });
  if (rawAudio && (!supportedAudio.has(mimeType) || rawAudio.length < 100 || rawAudio.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(rawAudio))) {
    return res.status(422).json({ error: 'Bu ovozli yozuvni o‘qib bo‘lmadi. Qayta yozing yoki matn yuboring.' });
  }
  const history = (Array.isArray(body.history) ? body.history : []).slice(-6)
    .map(m => ({ role: m?.role === 'user' ? 'user' : 'assistant', text: str(m?.text, 650) }))
    .filter(m => m.text);
  const languageHint = languageCodes.includes(body.language) ? body.language : 'auto';
  const level = ['A1', 'A2', 'B1', 'B2'].includes(body.level) ? body.level : 'B1';
  const parts = [{ text: JSON.stringify({
    mode, level, input, languageHint,
    ...(mode === 'exam'
      ? { examType: str(body.examType, 60), title: str(body.taskTitle, 140), prompt: str(body.taskPrompt, 1000) }
      : { history }),
  }) }];
  if (rawAudio) parts.push({ inlineData: { mimeType, data: rawAudio } });
  try {
    const result = await getFeedback(mode, !!rawAudio, parts);
    const languageConflict = rawAudio && languageHint !== 'auto'
      && ![languageHint, 'mixed'].includes(result.detected_language);
    if (languageConflict && result.verdict !== 'unclear') {
      const message = 'Yozuv tanlangan tilga mos ravishda aniqlanmadi. Ovoz tilini Avto qilib qayta yuboring yoki javobni yozing.';
      return res.status(200).json({
        ...Object.fromEntries([...fields, ...coachFields].map(key => [key, ''])),
        detected_language: 'unknown', verdict: 'unclear', uz_reply: message, overall_feedback: message,
        mistakes: [], useful_phrases: [], detected_level: level, score: '',
      });
    }
    const rows = (value, keys) => (Array.isArray(value) ? value : []).filter(row => keys.every(key => str(row?.[key], 360)))
      .slice(0, 4).map(row => Object.fromEntries(keys.map(key => [key, str(row[key], 360)])));
    const unclear = result.verdict === 'unclear';
    const translation = ['uz', 'ru'].includes(result.detected_language);
    const corrected = unclear ? '' : str(result.corrected_de, 1800);
    const reply = mode === 'chat' && !unclear ? str(result.de_reply, 1800) : '';
    return res.status(200).json({
      ...Object.fromEntries([...fields, ...coachFields].map(key => [key, str(result[key], 1800)])),
      de_reply: reply,
      corrected_de: reply === corrected && result.verdict === 'question' ? '' : corrected,
      sample_answer: mode === 'exam' && !unclear ? str(result.sample_answer,1800) : '',
      mistakes: translation || unclear ? [] : rows(result.mistakes, ['wrong', 'correct', 'explanation']),
      useful_phrases: unclear ? [] : rows(result.useful_phrases, ['phrase', 'meaning']),
      pronunciation_tip: rawAudio && ['de', 'mixed'].includes(result.detected_language) && !unclear
        ? str(result.pronunciation_tip, 500) : '',
      recognized_speech: rawAudio ? (unclear ? '' : str(result.recognized_speech, 1800)) : input,
      overall_feedback: result.uz_reply,
      detected_level: level,
      score: '',
    });
  } catch (error) {
    return res.status(503).json({
      error: error.message === 'configuration'
        ? 'Suhbat xizmati hozir mavjud emas.'
        : 'AI javobni o‘z vaqtida qaytarmadi. Javobingiz saqlandi. Qayta urinib ko‘ring.',
    });
  }
}
