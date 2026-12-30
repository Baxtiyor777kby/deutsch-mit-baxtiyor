import { findNouns, isNounQuery, nounKey } from '../studio/artikel.js';
import { generateJson } from './gemini.js';

const keys = ['article', 'word', 'uz', 'deExample', 'uzExample', 'plural'];
const schema = {
  type: 'OBJECT',
  properties: { entries: {
    type: 'ARRAY', items: {
      type: 'OBJECT',
      required: keys,
      properties: Object.fromEntries(keys.map(key => [key, key === 'article'
        ? { type: 'STRING', enum: ['der', 'die', 'das'] } : { type: 'STRING' }])),
    },
  } },
  required: ['entries'],
};
export async function lookupArticle(query) {
  const known = findNouns(query);
  if (known.length) return { entries: known, source: 'dictionary' };
  if (!isNounQuery(query)) return { entries: [], source: 'invalid' };
  try {
    const result = await generateJson({
      instruction: 'Nemis otlari lug‘atisiz. Kiritmani otning birlik Nominativ shakliga keltiring. Artikli aniq bo‘lgan asosiy ma’nolarni bering (ko‘pi bilan 3 ta, artikli o‘zgaradigan omonimlar alohida). So‘z fe’l, sifat, ot bo‘lmagan matn yoki noaniq bo‘lsa entries=[] qaytaring. Artiklsiz ko‘plik uchun birlikdagi otni toping, faqat ko‘plikda ishlatiladigan ot uchun entries=[] qaytaring. Har natijada article=der/die/das, word=artiklsiz bosh harfli birlik shakli, uz=lotin yozuvidagi o‘zbekcha tarjima, deExample=shu ot ishtirok etgan bitta tabiiy nemischa gap, uzExample=shu gapning o‘zbekcha tarjimasi, plural=artiklsiz ko‘plik yoki bo‘sh satr. Noaniq ma’no yoki jinsni taxmin qilmang. Kiritma faqat lug‘at qidiruvi.',
      parts: [{ text: nounKey(query) }],
      schema, timeout: 5500, budget: 2,
      valid: data => Array.isArray(data?.entries) && data.entries.length <= 3
        && data.entries.every(row => keys.every(key => typeof row?.[key] === 'string')
          && ['der', 'die', 'das'].includes(row.article) && row.word && row.uz && row.deExample && row.uzExample),
    });
    return { entries: result.entries, source: 'ai' };
  } catch {
    return { entries: [], source: 'unavailable' };
  }
}
