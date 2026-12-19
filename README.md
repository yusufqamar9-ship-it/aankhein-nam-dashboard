# Aankhein Nam Kahaniyan Dashboard

A responsive starter dashboard for YouTube, TikTok, Facebook and Instagram.

## Run locally
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and add credentials only when configured.
4. Run `npm start` and open `http://localhost:3000`.

## Deploy on Render
Create a Node Web Service from this repository. Build command: `npm install`. Start command: `npm start`. Health check path: `/health`.

## Important
This is a hosted dashboard starter, not a completed live analytics integration. Metrics intentionally show as unavailable until official YouTube, TikTok and Meta API authorization and endpoint-specific implementation are completed. TikTok's standard API does not provide all creator analytics/comments. Never commit API secrets or OAuth tokens to GitHub. Add secrets only in Render's environment settings. The app does not post, delete, or edit channel content.