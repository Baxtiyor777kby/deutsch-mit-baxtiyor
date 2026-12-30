import assert from 'node:assert/strict';
import test from 'node:test';
import { stateFor } from '../studio/state.js';
import { levels, decks } from '../studio/content.js';
import translate from '../api/translate.js';

test('Daily decks contain the four levels and complete German examples', () => {
  assert.deepEqual(Object.keys(decks), levels);
  assert.deepEqual(levels, ['A1', 'A2', 'B1', 'B2']);
  for (const level of levels) {
    const rows = decks[level];
    assert.ok(rows.length >= 3);
    assert.equal(new Set(rows.map(w => w.de)).size, rows.length);
    assert.ok(rows.every(w => w.de && w.uz && w.example));
  }
});

test('Recover usable bookmarks from a damaged profile and keep guest state separate', t => {
  const word = { de: 'die Rechnung', uz: 'hisob-varaq' };
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const store = new Map([['lernstudio.v1.15', JSON.stringify({
    level: 'B2', goal: 0, days: null, saved: [null, word, {}], counts: 30,
    speechReview: [null], drafts: { 'write-B2': 'Mein Entwurf', 'write-A2': 5 }
  })], ['lernstudio.v1.guest', '{']]);
  Object.defineProperty(globalThis,'localStorage',{configurable:true, value: {
    getItem: key => store.get(key), setItem: (key,value) => store.set(key,value),
  }});
  t.after(() => {
    if (previous) Object.defineProperty(globalThis,'localStorage',previous);
    else delete globalThis.localStorage;
  });
  const profile = stateFor(15);
  assert.deepEqual(profile.data.saved, [word]);
  assert.deepEqual(profile.data.drafts, { 'write-B2': 'Mein Entwurf' });
  assert.equal(profile.data.level, 'B2');
  assert.equal(profile.data.goal, 50);
  assert.deepEqual(profile.data.days, {});
  assert.deepEqual(profile.data.speechReview, []);
  assert.ok(profile.save());
  assert.deepEqual(stateFor().data.saved, []);
  assert.deepEqual(stateFor(15).data.saved, [word]);
});

test('Translation preserves auto for German words containing ch and ng and respects manual direction', async t => {
  const before = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'test';
  t.after(() => {
    if (before === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = before;
  });
  const calls = [];
  t.mock.method(globalThis,'fetch', async (_, options) => {
    const input = JSON.parse(JSON.parse(options.body).contents[0].parts[0].text);
    calls.push(input);
    const result = {
      detected_lang: input.direction === 'uz-de' ? 'uz' : 'de',
      translation: 'hisob', german_text: 'die Rechnung', article: 'die',
      part_of_speech: 'Ot', grammar_note: '', example_de: '', example_uz: '',
    };
    return Response.json({candidates:[{content:{parts:[{text:JSON.stringify(result)}]}}]});
  });
  async function request(body) {
    const response = {setHeader(){}, status(code){this.code=code;return this;},json(value){this.value=value;}};
    await translate({method:'POST',body}, response);
    return response;
  }
  assert.equal((await request({text:'Rechnung'})).value.translation, 'hisob');
  assert.equal((await request({text:'hisob',direction:'uz-de'})).value.translation, 'die Rechnung');
  assert.equal((await request({text:123})).code, 400);
  assert.equal((await request('{')).code, 400);
  assert.equal((await request({text:'abc',direction:'xy'})).code, 400);
  assert.deepEqual(calls,[{text:'Rechnung',direction:'auto'}, {text:'hisob',direction:'uz-de'}]);
});
