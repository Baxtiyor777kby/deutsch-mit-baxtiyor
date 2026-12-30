import { lookupArticle } from '../lib/artikel-service.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Faqat GET so‘rovi qabul qilinadi.' });
  const query = typeof req.query?.word === 'string' ? req.query.word.slice(0, 100) : '';
  const start = performance.now();
  const result = await lookupArticle(query);
  res.setHeader('Server-Timing', `artikel;dur=${(performance.now() - start).toFixed(1)}`);
  res.setHeader('Cache-Control', result.entries.length && result.source === 'dictionary' ? 'public, max-age=3600' : 'no-store');
  return res.status(result.source === 'unavailable' ? 503 : 200).json(result);
}
