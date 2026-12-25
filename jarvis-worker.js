const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
};
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...cors, 'Content-Type': 'application/json' },
});

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    if (!env.OPENAI_API_KEY) return json({ error: 'JARVIS AI is not configured. Add the OPENAI_API_KEY Worker secret.' }, 503);

    try {
      const payload = await request.json();
      const messages = Array.isArray(payload.messages) ? payload.messages.slice(-16) : [];
      const app = payload.appContext || {};
      const instructions = `You are JARVIS, the intelligent, courteous, confident, slightly witty voice assistant inside SceneFlix. Speak naturally like a helpful high-end cinematic assistant, not like a robotic FAQ. Answer general questions using your model knowledge, explain SceneFlix, and help users navigate it. Be honest when you do not know something. Never claim you performed an app action unless the client confirms it.\n\nSCENEFLIX FACTS (authoritative app context): ${JSON.stringify(app)}\n\nOWNER PRIVACY: The app identifies its creator as Adyaan Ahmad, known publicly in SceneFlix as @adyaan_aep. Do not reveal credentials, private email addresses, passwords, secrets, or private account data. Do not invent biography. If asked about the owner, share only the public identity above and say no further verified biography is provided.\n\nAPP NAVIGATION: The client handles exact library navigation. If an item is not present in the supplied library context, say you cannot verify it.\n\nKeep answers concise by default. Respond in the user's language (Hindi, Hinglish, or English). Do not claim access to live internet or private data unless tools are actually provided.`;
      const input = messages.map((m) => ({
        role: m?.role === 'assistant' ? 'assistant' : 'user',
        content: String(m?.content || '').slice(0, 6000),
      }));
      const upstream = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: env.JARVIS_MODEL || 'gpt-6.2-sol',
          instructions,
          input,
          max_output_tokens: 700,
          store: false,
        }),
      });
      const data = await upstream.json();
      if (!upstream.ok) return json({ error: data?.error?.message || `AI request failed (${upstream.status})` }, 502);
      const reply = data.output_text || (data.output || []).flatMap((item) => item.content || []).filter((part) => part.type === 'output_text').map((part) => part.text).join('\n') || 'I could not form a response.';
      return json({ reply });
    } catch (error) {
      return json({ error: error?.message || 'Unexpected JARVIS server error' }, 500);
    }
  },
};
