const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body),
});

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: { 'Access-Control-Allow-Origin': '*' }, body: '' };
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return json(503, { error: 'JARVIS AI is not configured yet. Add OPENAI_API_KEY in your hosting environment variables.' });

  try {
    const payload = JSON.parse(event.body || '{}');
    const messages = Array.isArray(payload.messages) ? payload.messages.slice(-16) : [];
    const app = payload.appContext || {};
    const instructions = `You are JARVIS, the intelligent, courteous, confident, slightly witty voice assistant inside SceneFlix. Speak naturally like a helpful high-end cinematic assistant, not like a robotic FAQ. You can answer general questions using your model knowledge, explain SceneFlix, and help users navigate it. Be honest when you do not know something. Never claim you performed an app action unless the client confirms it.\n\nSCENEFLIX FACTS (treat as authoritative app context): ${JSON.stringify(app)}\n\nOWNER PRIVACY: The app identifies its owner/creator as Adyaan Ahmad, known publicly in SceneFlix as @adyaan_aep. Do not reveal credentials, private email addresses, passwords, secrets, or private account data. Do not invent biographical facts about the owner. If asked about the owner, share only the public identity above and say the app has not provided further verified biography.\n\nAPP NAVIGATION: If a user asks to open/find a category, folder, character, or scenepack, respond with a short confirmation phrased as an intended action. The app client handles exact library navigation. If the item is not in the supplied library context, say so instead of pretending it opened.\n\nKeep answers concise by default. The user may speak Hindi, Hinglish, or English; respond in the same language. Avoid claiming to know literally everything or having access to the internet unless tools are actually provided.`;

    const input = messages.map((m) => ({
      role: m?.role === 'assistant' ? 'assistant' : 'user',
      content: String(m?.content || '').slice(0, 6000),
    }));
    const upstream = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.JARVIS_MODEL || 'gpt-6.2-sol',
        instructions,
        input,
        max_output_tokens: 700,
        store: false,
      }),
    });
    const data = await upstream.json();
    if (!upstream.ok) {
      const detail = data?.error?.message || `OpenAI request failed (${upstream.status})`;
      return json(upstream.status >= 500 ? 502 : upstream.status, { error: detail });
    }
    const reply = data.output_text || (data.output || []).flatMap((item) => item.content || []).filter((part) => part.type === 'output_text').map((part) => part.text).join('\n') || 'I could not form a response.';
    return json(200, { reply });
  } catch (error) {
    return json(500, { error: error?.message || 'Unexpected JARVIS server error' });
  }
}
