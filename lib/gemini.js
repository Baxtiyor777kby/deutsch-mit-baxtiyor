const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/';
const models = ['gemini-3.1-flash-lite', 'gemini-3.5-flash', 'gemini-3-flash-preview'];

export async function generateJson({ instruction, parts, schema, valid, timeout = 16500, budget = 3 }) {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!key) throw new Error('configuration');
  const ends = Date.now() + timeout;
  for (const [index, model] of models.slice(0, budget).entries()) {
    const remaining = ends - Date.now();
    if (remaining < 250) break;
    const cap = index + 1 >= budget ? remaining : Math.min(8200, remaining);
    try {
      const response = await fetch(endpoint + model + ':generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        signal: AbortSignal.timeout(cap),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: instruction }] },
          contents: [{ role: 'user', parts }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 3500, responseMimeType: 'application/json', responseSchema: schema },
        }),
      });
      if (!response.ok) {
        console.warn('Gemini request', model, response.status);
        continue;
      }
      const data = await response.json();
      const output = (data.candidates?.[0]?.content?.parts || [])
        .filter(part => !part.thought && typeof part.text === 'string')
        .map(part => part.text).join('').trim();
      const answer = JSON.parse(output);
      if (valid(answer)) return answer;
      console.warn('Gemini response rejected', model, data.candidates?.[0]?.finishReason || 'empty');
    } catch (error) {
      console.warn('Gemini response unavailable', model, error.name);
    }
  }
  throw new Error('upstream');
}
