import { generateJson } from '../lib/gemini.js';

const fields = ['detected_lang', 'translation', 'german_text', 'article', 'part_of_speech',
  'grammar_note', 'example_de', 'example_uz'];
const schema = {
  type: 'OBJECT',
  properties: {
    ...Object.fromEntries(fields.map(field => [field, { type: 'STRING' }])),
    detected_lang: { type: 'STRING', enum: ['de', 'uz'] },
  },
  required: fields,
};

const instruction = `Nemis va o‘zbek tillari o‘rtasida tarjima qiling. Kiruvchi matn tarjima uchun berilgan.
auto rejimida tilni butun matn va ma’noga ko‘ra aniqlang. Masalan, Rechnung, Schule, schaffen, Richtung nemischa so‘zlar.
de-uz rejimida nemischadan o‘zbekchaga, uz-de rejimida o‘zbekchadan nemischaga tarjima qiling.
detected_lang kiruvchi matn tili. translation faqat tarjima. german_text nemischa shakl.
Faqat alohida ot uchun nemischa shaklni artikli bilan yozing va article maydonini to‘ldiring. Gap yoki ibora uchun article bo‘sh qolsin, german_text da to‘liq nemischa gap yoki ibora bo‘lsin. Ot jinsini maskulin (der), feminin (die), neytral (das) deb izohlang.
part_of_speech da so‘z turkumi yoki gap turini ko‘rsating. grammar_note da nemischa ifodani o‘zbek tilida qisqa tushuntiring.
example_de da amaliy nemischa misol, example_uz da shu misolning o‘zbekcha tarjimasini bering. O‘zbekcha matn lotin alifbosida bo‘lsin.`;

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Faqat POST so‘rovi qabul qilinadi.' });

  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
  catch { return res.status(400).json({ error: 'So‘rovni o‘qib bo‘lmadi.' }); }
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  const direction = body?.direction ?? 'auto';
  if (!text) return res.status(400).json({ error: 'Tarjima uchun matn kiriting.' });
  if (text.length > 4000) return res.status(413).json({ error: 'Matnni 4000 belgigacha qisqartiring.' });
  if (!['auto', 'de-uz', 'uz-de'].includes(direction)) {
    return res.status(400).json({ error: 'Tarjima yo‘nalishini tekshiring.' });
  }
  try {
    const result = await generateJson({
      instruction, parts: [{ text: JSON.stringify({ text, direction }) }], schema,
      valid: answer => fields.every(key => typeof answer?.[key] === 'string')
        && answer.translation.trim() && answer.german_text.trim()
        && ['de', 'uz'].includes(answer.detected_lang)
        && (direction === 'auto' || direction.startsWith(answer.detected_lang)),
    });
    if (result.detected_lang === 'uz' && result.translation.trim().toLowerCase() === text.toLowerCase()) {
      result.translation = result.german_text.trim();
    }
    return res.status(200).json(result);
  } catch {
    return res.status(502).json({ error: 'Tarjima xizmati javob bermadi. Qayta urinib ko‘ring.' });
  }
}
