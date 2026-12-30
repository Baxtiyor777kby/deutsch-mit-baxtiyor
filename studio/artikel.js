import { nouns } from './artikel-lexicon.js';

export const nounKey = value => String(value ?? '').trim().toLowerCase().normalize('NFC')
  .replace(/^[«„“"']+|[»”"'.?!,;:]+$/g, '').trim()
  .replace(/^(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer)\s+/u, '').trim();
const asciiKey = word => word.replace(/[äöüß]/g, char => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }[char]));
const indexes = [new Map(), new Map()];
const index = (map, label, entry) => {
  const word = nounKey(label);
  if (!word) return;
  for (const key of new Set([word, asciiKey(word)])) {
    const group = map.get(key) || [];
    if (!group.includes(entry)) group.push(entry);
    map.set(key, group);
  }
};
for (const entry of nouns) {
  index(indexes[0], entry.word, entry);
  for (const form of [entry.plural, ...entry.aliases]) index(indexes[1], form, entry);
}
export function findNouns(query) {
  const word = nounKey(query);
  const entries = indexes[0].get(word) || indexes[1].get(word) || [];
  const article = /^\s*(der|die|das)\s+/i.exec(String(query))?.[1].toLowerCase();
  return article && entries.length > 1 ? entries.filter(entry => entry.article === article) : entries;
}
export const isNounQuery = query => /^[\p{Script=Latin}]+(?:[- ][\p{Script=Latin}]+){0,2}$/u.test(nounKey(query))
  && nounKey(query).length <= 56;
export const nounCount = nouns.length;
export function dailyNoun(date = new Date()) {
  return nouns[Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000) % nouns.length];
}
