# Prerender service for JS-rendered pages

This service fetches a JavaScript-rendered URL in headless Chromium and returns final HTML so clients that do not execute JavaScript (including many AI crawlers) can read page content.

## API

### `GET /render?url=<encoded-url>`

Returns prerendered HTML (`text/html`) for the target URL.

#### Success
- `200 OK`
- Response body: rendered HTML document

#### Errors
- `400` missing or invalid `url` query parameter
- `502` target page failed to load/render
- `504` rendering timed out

### `GET /health`

Simple liveness endpoint:
- `200 OK` with `{ "ok": true }`

## Run locally

1. Install dependencies:
   - `npm install`
2. Start service:
   - `npm start`

Default URL: `http://localhost:3000`

Example:

```bash
curl "http://localhost:3000/render?url=https%3A%2F%2Fexample.com"
```

## Configuration

Environment variables:

- `PORT` (default: `3000`)
- `NAVIGATION_TIMEOUT_MS` (default: `30000`)
- `RENDER_DELAY_MS` (default: `1200`)
- `TOTAL_TIMEOUT_MS` (default: `45000`)
- `MAX_CONCURRENCY` (default: `4`)

## Security and operations note

This version intentionally runs as an open endpoint (no auth), per current requirement. Open render endpoints can be abused (bot traffic, internal URL probing, heavy browser load). For production, consider API key auth and/or URL allowlisting.

## Netlify Functions version

This repository now includes a Netlify-compatible function implementation:

- Render function: [render.js](./netlify/functions/render.js)
- Health function: [health.js](./netlify/functions/health.js)
- Routing config: [netlify.toml](./netlify.toml)

### Netlify endpoint shape

After deployment, call:

- `GET https://<your-site>.netlify.app/render?url=<encoded-url>`
- `GET https://<your-site>.netlify.app/health`

`netlify.toml` rewrites `/render` and `/health` to function paths.

### Deploy steps

1. Push this repository to GitHub.
2. In Netlify, create a new site from the repository.
3. Keep default build settings (no frontend build required for this API-only service).
4. Set environment variables as needed:
   - `NAVIGATION_TIMEOUT_MS`
   - `RENDER_DELAY_MS`
   - `TOTAL_TIMEOUT_MS`
5. Deploy and test:
   - `https://<your-site>.netlify.app/health`
   - `https://<your-site>.netlify.app/render?url=https%3A%2F%2Fexample.com`

### Runtime note

Netlify Functions can work for this, but Chromium-based rendering on serverless can still see cold-start and timeout pressure at higher load.
