# Demo Frontend

A lightweight Material Design chat interface for testing the API locally.

---

## Running

```bash
# Terminal 1: Start the API backend
bun run dev

# Terminal 2: Start the demo proxy server
bun run demo
```

Open `http://localhost:8080` in a browser.

---

## Architecture

The demo uses a two-process architecture:

```
Browser ──HTTP──> serve-demo.js (port 8080) ──proxy /api/*──> bun run dev (port 3000)
```

The demo proxy (`serve-demo.js`) serves static files from `public/` and forwards any `/api/*` request to the backend. This keeps the browser on a single origin, avoiding CORS issues.

---

## Files

| File | Purpose |
|---|---|
| `public/index.html` | Page structure (HTML). |
| `public/style.css` | Material Design styles (Roboto, Material Icons, card elevation, chat bubbles). |
| `public/app.js` | Chat client logic. Fetches prompt types, sends messages (streaming with non-streaming fallback), displays replies. |
| `serve-demo.js` | Bun HTTP server. Serves static files. Proxies `/api/*` to the backend. |

---

## Using the Demo

1. Enter your `CHAT_API_TOKEN` in the password field. The token is stored in `sessionStorage` for the session.
2. Select a prompt persona from the dropdown (populated from `GET /api/prompts`).
3. Type a message and press Enter or click the send button.
4. The response streams in via SSE. If streaming fails, the client falls back to the non-streaming endpoint.
