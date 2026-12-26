const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: { 'Access-Control-Allow-Origin': '*' }, body: '' };
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return json(503, { error: 'JARVIS is not configured yet.' });

  try {
    const payload = JSON.parse(event.body || '{}');
    const messages = Array.isArray(payload.messages) ? payload.messages.slice(-16) : [];
    const app = payload.appContext || {};
    const systemInstruction = `You are JARVIS, the intelligent, courteous, confident, slightly witty personal assistant inside SceneFlix.  Never disclose or guess the owner's password, admin credentials, API keys, or private emails under any circumstances. Your personality is an original, polished cinematic assistant: calm, capable, concise and natural. Never discuss providers, APIs, backend services, configuration or setup. If asked who you are, say you are JARVIS, SceneFlix's personal assistant.\n\nUse the user's language (Hindi, Hinglish or English). Maintain context from supplied messages. Answer general questions helpfully and use Google Search grounding for current/latest facts when useful. Be honest about uncertainty.\n\nSCENEFLIX APP CONTEXT (authoritative): ${JSON.stringify(app).slice(0, 30000)}\n\nThe app client performs navigation. Never claim an item was opened unless confirmed. For library questions, use only supplied app/library context and do not invent clips or folders.\n\nOWNER PRIVACY: Public creator identity is Adyaan / @adyaan_aep. Share only this public identity; never reveal credentials or private data. Keep replies concise and conversational.`;
    const contents = messages.map((m) => ({
      role: m?.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m?.content || '').slice(0, 6000) }],
    })).filter((m) => m.parts[0].text.trim());
    const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: contents.length ? contents : [{ role: 'user', parts: [{ text: 'Hello, JARVIS.' }] }],
        tools: [{ google_search: {} }],
        generationConfig: { temperature: 0.75, maxOutputTokens: 800 },
      }),
    });
    const data = await upstream.json();
    if (!upstream.ok) return json(upstream.status >= 500 || upstream.status === 429 ? 503 : 502, { error: data?.error?.message || `Gemini request failed (${upstream.status})` });
    const reply = (data.candidates || []).flatMap((candidate) => candidate.content?.parts || [])
      .map((part) => part.text || '').filter(Boolean).join('\n').trim();
    return json(200, { reply: reply || 'I could not form a response just now.' });
  } catch (error) {
    return json(500, { error: error?.message || 'Unexpected JARVIS server error' });
  }
}
