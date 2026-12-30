import assert from 'node:assert/strict';
import test from 'node:test';
import speaking from '../api/sprechen.js';
import bot from '../api/bot.js';
import { remainingSeconds, speakingParts } from '../studio/flight.js';

function response() {
  return {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.code = code; return this; },
    json(value) { this.value = value; return this; },
  };
}

const feedback = {
  recognized_speech: 'Я часто читаю книги.',
  detected_language: 'ru', verdict: 'translation',
  uz_reply: 'Fikringizni nemischada ifodalash mumkin.',
  de_reply: 'Ich lese oft Bücher.',
  corrected_de: 'Ich lese oft Bücher.',
  sample_answer: 'Ich lese oft Bücher. Am liebsten lese ich Krimis.',
  strength: 'Nimani yoqtirishingizni aytdingiz.', next_step: 'Am liebsten lese ich …',
  pronunciation_tip: 'Bu izoh rus tilida aytilgan javobga tegishli emas.',
  mistakes: [{ wrong: 'читаю', correct: 'lese', explanation: 'Tarjima grammatika xatosi emas.' }],
  useful_phrases: [{ phrase: 'Am liebsten …', meaning: 'Eng ko‘p …' }],
};

test('Sprechen sends only the current mode context and handles multilingual audio', async t => {
  const previousKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'test-key';
  t.after(() => {
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  });
  const sent = [];
  t.mock.method(globalThis, 'fetch', async (_, { body }) => {
    sent.push(JSON.parse(body).contents[0].parts);
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(feedback) }] } }] });
  });
  const free = response();
  await speaking({ method: 'POST', body: { mode: 'chat', text: 'Salom!', taskPrompt: 'EXAM' } }, free);
  assert.equal(free.code, 200);
  assert.equal(free.value.recognized_speech, 'Salom!');
  assert.equal(JSON.parse(sent[0][0].text).prompt, undefined);

  const exam = response();
  await speaking({ method: 'POST', body: {
    mode: 'exam', level: 'B1', taskPrompt: 'Was lesen Sie gern?', language: 'ru', audioMime: 'audio/mp4',
    audioBase64: Buffer.alloc(200, 3).toString('base64'),
  } }, exam);
  assert.equal(exam.code, 200);
  assert.equal(JSON.parse(sent[1][0].text).prompt, 'Was lesen Sie gern?');
  assert.equal(sent[1][1].inlineData.mimeType, 'audio/m4a');
  assert.equal(exam.value.recognized_speech, feedback.recognized_speech);
  assert.deepEqual(exam.value.mistakes, []);
  assert.equal(exam.value.pronunciation_tip, '');
  assert.equal(exam.value.next_step, feedback.next_step);
  assert.equal(exam.value.useful_phrases.length, 1);

  const mismatch = response();
  await speaking({ method: 'POST', body: {
    mode: 'exam', language: 'uz', taskPrompt: 'Was lesen Sie gern?', audioMime: 'audio/wav',
    audioBase64: Buffer.alloc(200, 3).toString('base64'),
  } }, mismatch);
  assert.equal(mismatch.code, 200);
  assert.equal(mismatch.value.verdict, 'unclear');
  assert.equal(mismatch.value.recognized_speech, '');
  assert.equal(mismatch.value.corrected_de, '');
  assert.deepEqual(mismatch.value.useful_phrases, []);

  const invalid = response();
  await speaking({ method: 'POST', body: { audioBase64: 'A'.repeat(101) } }, invalid);
  assert.equal(invalid.code, 422);
  assert.equal(sent.length, 3);
});

test('Telegram routes direct commands, ignores group chatter and recovers stale menu messages', async t => {
  const previousToken = process.env.BOT_TOKEN;
  process.env.BOT_TOKEN = 'example-token';
  t.after(() => {
    if (previousToken === undefined) delete process.env.BOT_TOKEN;
    else process.env.BOT_TOKEN = previousToken;
  });
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const method = url.split('/').at(-1);
    calls.push([method, JSON.parse(options.body)]);
    if (method === 'getChatMember') return Response.json({ ok: true, result: { status: 'member' } });
    if (method === 'editMessageText') {
      return Response.json({ ok: false, error_code: 400, description: 'Bad Request: message to edit not found' }, { status: 400 });
    }
    return Response.json({ ok: true, result: {} });
  });
  const chat = { id: 456, type: 'private' };
  const from = { id: 123 };
  const headers = { 'x-telegram-bot-api-secret-token': process.env.TELEGRAM_WEBHOOK_SECRET };
  await bot({ method: 'POST', headers, body: { message: { chat: { ...chat, type: 'group' }, from, text: 'Hallo!' } } }, response());
  await bot({ method: 'POST', headers, body: { message: { chat, from, text: '/start@different_bot' } } }, response());
  assert.equal(calls.length, 0);

  for (const text of ['/start', '/start@Telc_imtihoni_bot', '/start welcome']) {
    await bot({ method: 'POST', headers, body: { message: { chat, from: { ...from, first_name: 'A & B' }, text } } }, response());
    const [method, payload] = calls.at(-1);
    assert.equal(method, 'sendMessage');
    assert.equal(payload.text, '<b>Salom, A &amp; B!</b>');
    assert.deepEqual(payload.reply_markup.inline_keyboard, [[{
      text: 'Ilovani ochish', web_app: { url: 'https://deutsch-mit-baxtiyor.vercel.app/' },
    }]]);
  }

  await bot({ method: 'POST', headers, body: { message: { chat, from, text: '/menu' } } }, response());
  assert.ok(calls.at(-1)[1].reply_markup.inline_keyboard.length > 1);

  await bot({ method: 'POST', headers, body: { message: { chat, from, text: '/sprechen' } } }, response());
  assert.ok(calls.at(-1)[1].reply_markup.inline_keyboard[0][0].web_app.url.endsWith('?open=speak'));

  await bot({ method: 'POST', headers, body: { callback_query: {
    id: 'callback', data: 'home', from, message: { chat, message_id: 123 },
  } } }, response());
  assert.deepEqual(calls.slice(-4).map(([method]) => method), ['answerCallbackQuery', 'getChatMember', 'editMessageText', 'sendMessage']);
  assert.equal(calls.at(-1)[1].message_id, undefined);
  assert.ok(calls.at(-1)[1].reply_markup.inline_keyboard.flat().some(button => button.web_app?.url.endsWith('?open=sprint')));
});

test('Sprint follows the three speaking tasks and its clock uses an absolute deadline', () => {
  assert.deepEqual(speakingParts.map(part => part.title), ['Einander kennenlernen', 'Über ein Thema sprechen', 'Gemeinsam etwas planen']);
  assert.ok(speakingParts.every(part => part.phrases.length >= 2 && part.points.length >= 3 && part.model));
  assert.equal(remainingSeconds(60_000, 0), 60);
  assert.equal(remainingSeconds(60_000, 59_700), 1);
  assert.equal(remainingSeconds(60_000, 74_000), 0);
});

test('Sprechen retries a failed chat with a smaller response and the last exchange', async t => {
  const previous = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'test';
  t.after(() => {
    if (previous === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previous;
  });
  const attempts = [];
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    const request = JSON.parse(options.body);
    attempts.push(request);
    if (attempts.length === 1) return Response.json({ error: 'temporary' }, { status: 503 });
    const answer = {
      detected_language: 'uz', verdict: 'question', corrected_de: '',
      uz_reply: 'Buni muloyim tarzda so‘rashingiz mumkin.',
      de_reply: 'Könnten wir den Termin auf morgen verschieben?',
    };
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }] });
  });
  const responseBody = response();
  const text = 'Uchrashuvni ertaga ko‘chirsak bo‘ladimi?';
  const history = ['Hallo!', 'Guten Tag!', 'Ich habe eine Frage.', 'Gerne!'].map((text,i) =>
    ({ role: i % 2 ? 'assistant' : 'user', text }));
  await speaking({ method:'POST', body: { mode:'chat', text, history } }, responseBody);
  assert.equal(responseBody.code, 200);
  assert.equal(attempts.length, 2);
  assert.equal(attempts[0].generationConfig.responseSchema.properties.sample_answer, undefined);
  assert.equal(attempts[1].generationConfig.responseSchema.properties.mistakes, undefined);
  const retry = JSON.parse(attempts[1].contents[0].parts[0].text);
  assert.deepEqual(retry.history, history.slice(-2));
  assert.equal(retry.input, text);
  assert.equal(responseBody.value.recognized_speech, text);
  assert.deepEqual(responseBody.value.mistakes, []);
  assert.match(responseBody.value.de_reply, /verschieben/);
});
