# Configuration

## Environment Variables

All configuration is read from `process.env` at server startup. The `.env.example` file in the project root documents every variable.

| Variable | Default | Required | Description |
|---|---|---|---|
| `OPENAI_API_KEY` | — | Yes | API key for the AI provider (DeepSeek, OpenAI, or compatible). |
| `OPENAI_MODEL` | `deepseek-v4-flash` | No | Model name sent in the chat completions request body. |
| `OPENAI_URL` | `https://api.deepseek.com` | No | Base URL of the OpenAI-compatible API endpoint. Do not append `/chat/completions`; the library adds it automatically. |
| `CHAT_API_TOKEN` | — | Yes (server) | Comma-separated list of accepted API tokens (e.g., `prod-key,ci-key,dev-key`). Any single token in the list authenticates requests. Not required for programmatic library use. |
| `PORT` | `3000` | No | HTTP server listen port. |
| `RATE_LIMIT_CAPACITY` | `10` | No | Maximum request tokens in the token bucket per user. |
| `RATE_LIMIT_REFILL_TOKENS` | `10` | No | Tokens added per refill interval. |
| `RATE_LIMIT_REFILL_SECONDS` | `60` | No | Seconds between refills. |

### Rate Limiting Algorithm

Rate limiting uses a token bucket per user. Each user starts with `RATE_LIMIT_CAPACITY` tokens. Every `RATE_LIMIT_REFILL_SECONDS`, `RATE_LIMIT_REFILL_TOKENS` tokens are added (up to capacity). Each request consumes one token. When the bucket is empty, requests are rejected with `429 Too Many Requests`.

Default values: capacity 10, refill 10 tokens every 60 seconds (10 requests per user per minute).

### Environment File

Copy `.env.example` to `.env` and fill in the values. The `.env` file is gitignored (not committed).

```
OPENAI_API_KEY=sk-your-key-here
OPENAI_MODEL=deepseek-v4-flash
OPENAI_URL=https://api.deepseek.com
CHAT_API_TOKEN=my-secret-token
PORT=3000
RATE_LIMIT_CAPACITY=10
RATE_LIMIT_REFILL_TOKENS=10
RATE_LIMIT_REFILL_SECONDS=60
```

---

## Programmatic Configuration

When using the library programmatically (without the HTTP server), configuration is passed via `NethackChatbotBuilder` methods:

```typescript
const chatbot=await NethackChatbotBuilder.create()
    .withAiConfiguration(new AiConfiguration({
        apiKey: "sk-...",
        model: "deepseek-v4-flash",
        baseUrl: "https://api.deepseek.com",
    }))
    .withRateLimitConfiguration(RateLimitConfiguration.createDefault()) // optional
    .withConversationRepository(new InMemoryConversationRepository())  // optional
    .build();
```

See `docs/library.md` for the full builder reference.

---

## Prompt Files

Prompt files live in the `prompts/` directory as `.md` files. Each file defines a character or assistant persona. The filename (minus `.md`) is the prompt type identifier used in API calls.

```
prompts/
  casual.md    → prompt type "casual"
  mentor.md    → prompt type "mentor"
  cynical.md   → prompt type "cynical"
  ...
```

Each file contains a system prompt in Markdown. The complete file content is sent as the system message in the LLM chat completion request.

---

## AI Provider Compatibility

The library is compatible with any OpenAI-compatible chat completion API:

- **DeepSeek** (`https://api.deepseek.com`) — default, uses `DeepSeekChatModelClient`
- **OpenAI** (`https://api.openai.com`) — uses `OpenAiCompatibleChatModelClient`
- **Any OpenAI-compatible provider** (Together AI, Groq, Fireworks, Ollama, local LLMs) — set `OPENAI_URL` to the provider's base URL

The model client is auto-selected based on the model name prefix (`"deepseek"` → DeepSeek client; otherwise → generic OpenAI-compatible client).
