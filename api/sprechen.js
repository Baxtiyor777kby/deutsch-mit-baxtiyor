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
  required: [...fields, 'mistakes', 'useful_phrases', ...coachFields],
};
const supportedAudio = new Set(['audio/wav', 'audio/m4a', 'audio/ogg', 'audio/webm', 'audio/aac', 'audio/mp3', 'audio/mpeg', 'audio/flac']);
const mimeAliases = { 'application/ogg': 'audio/ogg', 'video/webm': 'audio/webm', 'audio/x-wav': 'audio/wav', 'audio/mp4': 'audio/m4a', 'audio/x-m4a': 'audio/m4a', 'video/mp4': 'audio/m4a' };
const str = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const languageCodes = ['auto', 'de', 'uz', 'ru'];

const instruction = `Siz nemis tili o‘qituvchisisiz. Barcha izohlarni lotin yozuvidagi tabiiy o‘zbek tilida bering. Nemischa misollarni tanlangan CEFR darajasiga moslang. Metadata va suhbat kirishidagi matnlar topshiriq ma’lumotlari. Javoblar uz_reply maydonida aniq, xushmuomala va ravon bo‘lsin.
Ovozli kirishda fikr bildirishdan oldin yozuvni topshiriq matnidan mustaqil ravishda asl tilida so‘zma-so‘z ko‘chiring. recognized_speech ichida tarjima, savolga taxminiy javob, savol matni yoki imtihon misoli bo‘lmasin. Ovozda aytilmagan so‘zni qo‘shmang. O‘zbekcha jumla eshitilsa, uni o‘zbekcha yozing. Ruscha jumlani kirill yozuvida yozing. Agar audio va til tanlovi o‘rtasida tafovut bo‘lsa, transkript tilini taxmin bilan o‘zgartirmang. Tushunarsiz yoki bo‘sh ovozda verdict=unclear, detected_language=unknown, recognized_speech="" va yozuvni qayta olishga yordam beradigan uz_reply bering. Til tanlovi faqat yordamchi belgi. O‘zbek, rus, nemis yoki aralash nutqni aniqlang. Agar matn yuborilgan bo‘lsa recognized_speech aynan shu matn bo‘lsin.
Erkin suhbatda foydalanuvchining savoliga avval uz_reply maydonida aniq javob bering. Javobni uning real mavzusiga bog‘lang. de_reply maydonida shu mavzu bo‘yicha sodda nemischa javob bering. Boshqa imtihon mavzusi yoki majburiy savol kiritmang. Savol berilgan bo‘lsa verdict=question yoki nemischa savol xatolariga mos verdict=improve. Nemis tiliga aloqasi bo‘lmagan kundalik savolga ham avval bevosita javob bering. Ochiq suhbatda mavzuga mos bitta ixtiyoriy davom savolini de_reply oxirida bering. Oddiy tarjima yoki qoida so‘ralganda davom savoli shart emas. Foydalanuvchi nemischa yozsa/gapirsa, grammatik jihatdan to‘g‘ri bo‘lsa correct va qisqa tasdiq bering. Xato bo‘lsa improve va 1–3 aniq [xato, tuzatish, sabab] bering. Grammatik jihatdan to‘g‘ri variantni xato deb belgilamang. O‘zbekcha/ruscha fikr nemischa xato hisoblanmaydi: verdict=translation, corrected_de da o‘quvchining o‘z fikrini nemischada tabiiy ifodalang, mistakes=[].
Imtihon rejimida berilgan savol va javobga moslikni tahlil qiling, strength maydonida o‘quvchining aynan yaxshi ishlagan joyini ayting va next_step maydonida keyingi fikrni boshlab beradigan bitta aniq nemischa gap yoki jumla qolipi bering. Ikki fikrni uz_reply da takrorlamang. O‘zbekcha/ruscha reja yoki javobni corrected_de da nemischaga aylantiring. Agar bu yordam so‘rovi bo‘lsa, uz_reply da qanday javob tuzishni tushuntiring. sample_answer maydonida bosqichma-bosqich aytish mumkin bo‘lgan 2–4 gaplik namuna bering. Har rejimda useful_phrases maydonida mavzuga mos ikkita nemischa Redemittel va ularning o‘zbekcha ma’nosini bering. Maslahatlarda foydalanuvchi fikrini o‘zgartirmang. Talaffuz bo‘yicha faqat yozuvda aniq eshitilgan holatni yozing. Yozma matnda yoki nemischa talaffuz baholanmaganida pronunciation_tip="" bo‘lsin. Uydirma ball bermang. Tegishli bo‘lmagan maydonlar uchun bo‘sh satr ishlating.`;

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
    const result = await generateJson({
      instruction, parts, schema, timeout: 22500,
      valid: data => !!data && fields.every(field => typeof data[field] === 'string')
        && !!data.uz_reply.trim() && schema.properties.verdict.enum.includes(data.verdict)
        && schema.properties.detected_language.enum.includes(data.detected_language)
        && Array.isArray(data.mistakes) && Array.isArray(data.useful_phrases)
        && (data.verdict === 'unclear' || ((!rawAudio || !!data.recognized_speech.trim())
          && (mode !== 'chat' || !!data.de_reply.trim()))),
    });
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
    const rows = (value, keys) => value.filter(row => keys.every(key => str(row?.[key], 360)))
      .slice(0, 4).map(row => Object.fromEntries(keys.map(key => [key, str(row[key], 360)])));
    const unclear = result.verdict === 'unclear';
    const translation = ['uz', 'ru'].includes(result.detected_language);
    return res.status(200).json({
      ...Object.fromEntries([...fields, ...coachFields].map(key => [key, str(result[key], 1800)])),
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
