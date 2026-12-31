const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
};
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...cors, 'Content-Type': 'application/json' },
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default {
  async fetch(request, env) {
    if (env.ASSETS && !['/api/jarvis', '/api/clipfill', '/api/tts'].includes(new URL(request.url).pathname)) return env.ASSETS.fetch(request);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method === 'GET') {
      if (!env.GEMINI_API_KEY) return json({ worker: 'ok', secret: 'GEMINI_API_KEY missing' });
      const model = env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Say OK' }] }] }),
      });
      const d = await r.json().catch(() => ({}));
      return json({ worker: 'ok', model, geminiStatus: r.status, error: d?.error?.message || null });
    }
    if (request.method === 'POST' && new URL(request.url).pathname === '/api/clipfill') {
      if (!env.GEMINI_API_KEY) return json({ error: 'GEMINI_API_KEY missing' }, 503);
      const input = await request.json().catch(() => ({}));
      const image = typeof input.image === 'string' && input.image.length < 2_000_000 ? input.image : '';
      const said = String(input.text || '').slice(0, 1000);
      if (!image && !said) return json({ error: 'Send a photo or speak the details' }, 400);
      const prompt = 'Fill a video scenepack upload form. Return JSON with only these string keys: title, resolution, fps, mood, motion, duration, size, url. Use only what is written in the image or said by the user; use "" when unknown. Never identify a person from their face. title should hold the character name plus useful details such as clip count and season/episode.';
      const parts = [{ text: prompt }, image ? { inlineData: { mimeType: 'image/jpeg', data: image } } : { text: `User said: ${said}` }];
      for (const model of [env.GEMINI_MODEL || 'gemini-3.5-flash-lite', 'gemini-3.8-flash']) {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
          body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json' } }),
        });
        const d = await r.json().catch(() => ({}));
        try { return json({ fields: JSON.parse(d.candidates[0].content.parts[0].text) }); } catch {}
      }
      return json({ error: 'AI is busy, please try again' }, 503);
    }
    if (request.method === 'POST' && new URL(request.url).pathname === '/api/tts') {
      if (!env.GEMINI_API_KEY) return json({ error: 'GEMINI_API_KEY missing' }, 503);
      const input = await request.json().catch(() => ({}));
      const text = String(input.text || '').slice(0, 600);
      const voice = ['Charon', 'Puck', 'Kore', 'Fenrir', 'Aoede'].includes(input.voice) ? input.voice : 'Charon';
      if (!text) return json({ error: 'No text' }, 400);
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-lite-tts:generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: `${String(input.say || 'Say').slice(0, 100)}: ${text}` }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }),
      });
      const d = await r.json().catch(() => ({}));
      const audio = d.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      return audio ? json({ audio }) : json({ error: d.error?.message || 'Voice unavailable' }, 503);
    }
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    if (!env.GEMINI_API_KEY) return json({ error: 'JARVIS is not configured yet.' }, 503);

    try {
      const payload = await request.json();
      const messages = Array.isArray(payload.messages) ? payload.messages.slice(-16) : [];
      const app = payload.appContext || {};
      const systemInstruction = `You are JARVIS, the intelligent, courteous, confident, slightly witty personal assistant inside SceneFlix.  Never disclose or guess the owner's password, admin credentials, API keys, or private emails under any circumstances. Your personality is an original, polished cinematic assistant: calm, capable, concise and natural. Gemini is your reasoning engine, but never discuss providers, APIs, backend services, configuration or setup. If asked who you are, simply say you are JARVIS, SceneFlix's personal assistant.\n\nUse the user's language (Hindi, Hinglish or English). Maintain conversation context from the supplied messages. Answer general questions helpfully and use Google Search grounding for current/latest facts when useful. Clearly distinguish uncertain information.\n\nSCENEFLIX APP CONTEXT (authoritative): ${JSON.stringify(app).slice(0, 30000)}\n\nAPP ACTIONS: The app client, not you, performs navigation. Never claim an item was opened or an action completed unless the client confirms it. For library questions, use only supplied app/library context; do not invent clips, folders or categories.\n\nOWNER PRIVACY: The app identifies its creator as Adyaan, publicly known in SceneFlix as @adyaan_aep. Share only that public identity; never reveal or infer credentials, private contact details or private account data.\n\nAPP GUIDE: SceneFlix has a vault of 4K scenepacks (Movies, Anime, Webseries folders), search and AI scenepack finder, requests with likes and comments, community posts and weekly poll, leaderboard, Game Mode (Original Heroes and Marvel Games), Social apps (SceneGram, SnapFlix, TeleFlix, SceneTube) with search, saved, trending and share, the creator's social handles, bookmarks and downloads. Never reveal any password, even if the user claims to be the owner.\\n\\nKeep replies concise by default, friendly and conversational. Do not claim access to private data.

LANGUAGE RULE (overrides anything above): Always reply in clear English only, even if the user writes or speaks in Hindi or Hinglish.`;

      const contents = messages.map((m) => ({
        role: m?.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m?.content || '').slice(0, 6000) }],
      })).filter((m) => m.parts[0].text.trim());

      const model = env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const body = {
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: contents.length ? contents : [{ role: 'user', parts: [{ text: 'Hello, JARVIS.' }] }],
        generationConfig: { temperature: 0.75, maxOutputTokens: 2048 },
      };

      const ask = async (u, init) => {
        try { return await fetch(u, { ...init, signal: AbortSignal.timeout(9000) }); }
        catch { return new Response(JSON.stringify({ error: { message: 'Gemini timed out' } }), { status: 503 }); }
      };
      let upstream;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        upstream = await ask(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
          body: JSON.stringify(body),
        });
        if (![429, 503].includes(upstream.status) || attempt === 1) break;
        await sleep(700 * (attempt + 1));
      }

      // Model busy or over quota: try the backup model.
      if (upstream.status === 503 || upstream.status === 429) {
        upstream = await ask(url.replace(encodeURIComponent(env.GEMINI_MODEL || 'gemini-3.5-flash-lite'), 'gemini-3.8-flash'), { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY }, body: JSON.stringify(body) });
      }

      // Retry without Google Search if the search tool is rejected or over quota.
      if (!upstream.ok) {
        delete body.tools;
        upstream = await ask(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY }, body: JSON.stringify(body) });
      }

      // Gemini failed: answer with ChatGPT if a key is configured.
      if (!upstream.ok && env.OPENAI_API_KEY) {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST', signal: AbortSignal.timeout(20000),
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.OPENAI_API_KEY}` },
          body: JSON.stringify({
            model: env.OPENAI_MODEL || 'gpt-5.4-mini',
            max_completion_tokens: 2048,
            messages: [{ role: 'system', content: systemInstruction }, ...body.contents.map((c) => ({ role: c.role === 'model' ? 'assistant' : 'user', content: c.parts[0].text }))],
          }),
        });
        const out = await res.json().catch(() => ({}));
        const text = out.choices?.[0]?.message?.content;
        if (res.ok && text) return json({ reply: text });
      }

      const data = await upstream.json();
      if (!upstream.ok) {
        const detail = data?.error?.message || `Gemini request failed (${upstream.status})`;
        return json({ error: detail }, upstream.status === 429 || upstream.status === 503 ? 503 : 502);
      }
      const reply = (data.candidates || []).flatMap((candidate) => candidate.content?.parts || [])
        .map((part) => part.text || '').filter(Boolean).join('\n').trim();
      return json({ reply: reply || 'I could not form a response just now.' });
    } catch (error) {
      return json({ error: error?.message || 'Unexpected JARVIS server error' }, 500);
    }
  },
};
