# SceneFlix JARVIS setup (Gemini)

JARVIS uses a Gemini model for its AI responses. The browser's built-in speech recognition and speech synthesis remain in use; no ElevenLabs integration or credential is required.

## Cloudflare Worker

1. Deploy `cloudflare/jarvis-worker.js` as your Worker.
2. In **Worker → Settings → Variables and Secrets**, add a secret named `GEMINI_API_KEY` and paste your newly generated Google AI Studio key there. Never put the key in `src/`, a `VITE_` variable, GitHub source code, or a public ZIP.
3. Optional: add a text variable named `GEMINI_MODEL`. The default in this version is `gemini-3.8-flash`; use a model that is available to your Google AI Studio project.
4. Copy the deployed Worker URL. In GitHub, open **Settings → Secrets and variables → Actions → Variables** and create `VITE_JARVIS_API_URL` with that URL, then rebuild/redeploy the app.

## Netlify alternative

If the app is deployed on Netlify, configure `GEMINI_API_KEY` as a server-side environment variable in Netlify and deploy the included `netlify/functions/jarvis.mjs` function. Do not use a `VITE_` prefix for the API key.

Google Search grounding is enabled for current-information questions. Google API usage may be subject to model availability, quotas and billing for your AI Studio project. A ChatGPT subscription does not include Gemini API usage.
