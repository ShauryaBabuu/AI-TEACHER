<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Zoya — Real-time AI Teacher

A real-time, voice-to-voice JEE & BSEB Class 11–12 AI teacher, built with React + Vite on the
frontend and a Gemini Live API WebSocket bridge on the backend.

## Bring your own API key

This app doesn't ship with — or require — a Gemini API key of its own. Each visitor enters
their **own** free Gemini API key the first time they open the app (or later from the
Settings ⚙️ panel). The key is saved only in that visitor's browser (`localStorage`) and is
sent along with each voice session so the backend can talk to Gemini on their behalf — it's
never written to a `.env` file, a database, or anywhere else on the server.

Get a free key: https://aistudio.google.com/app/apikey

## Architecture

- `src/` — the React/Vite frontend (UI, audio streaming, API key modal & Settings panel).
- `api/live.ts` — a [Vercel Function that serves a WebSocket](https://vercel.com/docs/functions/websockets)
  connection at `/api/live`. It bridges the browser's microphone/speaker audio to the Gemini
  Live API using whichever API key the browser sends on that connection.

There is no separate Node server to run or deploy — both the static frontend and the `/api/live`
WebSocket function are deployed together as a single Vercel project.

## Deploying to Vercel

1. Push this project to a GitHub repo and import it in Vercel (or run `vercel` from this
   directory with the [Vercel CLI](https://vercel.com/docs/cli)).
2. No environment variables need to be configured — there's nothing to set in
   Project Settings → Environment Variables for this to work.
3. Deploy. Vercel automatically builds the Vite frontend as static assets and deploys
   `api/live.ts` as a WebSocket-capable Vercel Function.
4. Make sure [Fluid Compute](https://vercel.com/docs/fluid-compute) is enabled on the
   project (it's on by default for projects created after April 23, 2025) — WebSockets on
   Vercel Functions require it.

**Session length:** `vercel.json` sets `api/live.ts`'s `maxDuration` to `300` seconds (5
minutes), which is the maximum on the Hobby plan. Pro/Enterprise projects can raise this
(up to 800s, or 1800s in beta) by editing that value.

## Run Locally

**Prerequisites:** Node.js, and the [Vercel CLI](https://vercel.com/docs/cli) (`npm i -g vercel`)

1. Install dependencies:
   `npm install`
2. To test the full app (frontend **and** the `/api/live` voice backend together), run:
   `vercel dev`
   Then open the printed local URL and enter your own Gemini API key when prompted.

   For quick frontend-only UI iteration (no voice backend), you can instead run
   `npm run dev`, but voice sessions won't connect since `/api/live` isn't served that way.
