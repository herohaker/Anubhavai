# अनुभव Humanizer AI

A responsive, no-account writing workspace with an AI Humanizer and a sentence-level AI Detector. The detector describes style signals, not proof of authorship. Submitted text is sent to Google Gemini. The app does not log or store submitted text.

## Run locally

Use Node.js 20 or newer. `npm test` runs validation and mocked Gemini checks. Run `npm run dev` to open the workspace on port 4173. Set a local `GEMINI_API_KEY` in the environment for live requests; never commit or put the key in frontend code.

## Deploy on Vercel

1. Import the GitHub repository with **Other** as Framework Preset. `vercel.json` serves `public/` and the server function in `api/`.
2. Add `GEMINI_API_KEY` as a sensitive Production environment variable in Vercel. Optionally set `GEMINI_MODEL` (default: `gemini-3.5-flash-lite`; use a Gemini Developer API model available to your project).
3. Deploy or redeploy from `main`. Without a key, the interface loads and explains that Gemini is not configured.
4. Before promoting widely, add a Vercel Firewall rate-limit rule for POST `/api/text` and set a suitable Gemini project usage cap. The built-in guard applies per running function instance and is not an account-wide spend cap.

No account database, tracking scripts, or client-exposed API keys. No claim of reliable AI authorship detection.
