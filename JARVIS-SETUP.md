# SceneFlix JARVIS setup

## Included in this update
- Floating JARVIS launcher available throughout the app.
- First-open greeting: “Hello, I'm JARVIS. Welcome to SceneFlix.”
- Voice input using the browser Speech Recognition API (Chrome/Android Chrome recommended; microphone permission required).
- Spoken replies using the device's speech synthesis engine.
- Text conversation UI with conversation context.
- “Find With JARVIS” action inside category folders view.
- Local voice/text navigation for matching categories, folders, nested folders and scenepacks.
- Optional OpenAI-powered general conversation through a server-side Netlify Function. The API key is never placed in frontend code.

## Enable ChatGPT-like general conversation (GitHub Pages deployment)
This project currently deploys to **GitHub Pages**, which cannot run server-side functions. Deploy the included Cloudflare Worker as the secure AI backend:

1. Create an API key in your OpenAI API account.
2. Install Wrangler and log in to your Cloudflare account (`npm install -g wrangler`, then `wrangler login`).
3. From the project root, deploy the Worker: `wrangler deploy --config cloudflare/wrangler.jarvis.toml`.
4. Add the API key as a Worker secret: `wrangler secret put OPENAI_API_KEY --config cloudflare/wrangler.jarvis.toml`. Paste the key only into the Wrangler prompt; never put it in frontend code or a `VITE_` variable.
5. Optional: set a model secret/variable named `JARVIS_MODEL` if you want a different model enabled for your API project. Default is `gpt-6.2-sol`.
6. Copy the deployed Worker URL (for example, `https://sceneflix-jarvis-api.<your-subdomain>.workers.dev`). In GitHub, open **Settings → Secrets and variables → Actions → Variables** and create `VITE_JARVIS_API_URL` with that URL.
7. Push/re-run the GitHub Pages workflow so Vite builds the app with that endpoint.

The included `cloudflare/jarvis-worker.js` calls the OpenAI Responses API server-side, so the API key is not exposed to app users. A Netlify Function alternative is also included in `netlify/functions/jarvis.mjs` if you deploy the app on Netlify instead. API usage may incur charges under your OpenAI API account. A ChatGPT subscription does not itself include API credits.

## Notes and limitations
- Speech recognition availability depends on the browser/device and often requires HTTPS and microphone permission.
- Spoken output uses the installed device/browser voice, not a cloned Iron Man/JARVIS voice.
- The AI receives only the app context explicitly sent by SceneFlix. It does not automatically know private owner information or users' personal data. The owner identity exposed to JARVIS is only the app's public label: Adyaan Ahmad / @adyaan_aep.
- Navigation works against the current SceneFlix vault data. A match opens the relevant category/folder path; the assistant does not bypass access controls.
- Without the Worker URL and `OPENAI_API_KEY`, local navigation and basic built-in responses remain available, but open-ended ChatGPT-like answers are unavailable. Configure a Cloudflare rate-limiting rule for the Worker to help protect against unexpected API usage.
