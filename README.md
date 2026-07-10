# NetHack Chatbot

TypeScript conversational AI server for Node.js web applications and Microsoft Teams. Provides a REST API for per-user chat with prompt-based personas, streaming responses, multi-token authentication, and automatic conversation context management. Ported from a Spring Boot Java application; environment variables remain backward-compatible.

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `OPENAI_API_KEY` | *(required)* | API key for the AI provider. |
| `OPENAI_MODEL` | `deepseek-v4-flash` | Model name sent to the chat completions endpoint. |
| `OPENAI_URL` | `https://api.deepseek.com` | Base URL of the AI provider. |
| `CHAT_API_TOKEN` | *(required)* | Comma-separated list of accepted API tokens (e.g., `key1,key2,key3`). Any single token authenticates requests. |
| `RATE_LIMIT_CAPACITY` | `10` | Maximum tokens in the rate-limit bucket per user. |
| `RATE_LIMIT_REFILL_TOKENS` | `10` | Tokens added per refill interval. |
| `RATE_LIMIT_REFILL_SECONDS` | `60` | Seconds between refills. |
| `PORT` | `3000` | HTTP server port. |

## Commands

```bash
bun install
bun run dev      # Start the server with file watching
bun run build    # Build ESM, CJS, and type declarations
bun run test     # Run the Vitest test suite
bun run lint     # Run ESLint
bun run typecheck # Run TypeScript type checking
bun run demo     # Start the demo proxy server (port 8080)
```

## REST API

All endpoints require the `X-API-Token` header. The server accepts any token listed in `CHAT_API_TOKEN`.

### `GET /api/prompts`

Lists available prompt personas (derived from `.md` files in the `prompts/` directory).

```bash
curl -H "X-API-Token: $CHAT_API_TOKEN" http://localhost:3000/api/prompts
```

### `POST /api/chat/:promptType`

Sends a message and receives a JSON reply. The server maintains per-user conversation context automatically.

```bash
curl -X POST -H "X-API-Token: $CHAT_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"userId":"alice","message":"How do I identify cursed items?"}' \
  http://localhost:3000/api/chat/mentor
```

Each `userId` has an isolated conversation history. Subsequent messages from the same `userId` automatically include prior context.

### `POST /api/chat/:promptType/stream`

Receives the reply as server-sent events.

```bash
curl -X POST -H "X-API-Token: $CHAT_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"userId":"alice","message":"How do I identify cursed items?"}' \
  http://localhost:3000/api/chat/mentor/stream
```

## Conversation Context Management

Each user receives an isolated conversation history. When the accumulated token count approaches the model's context window, the server applies a Recency-Weighted Adaptive Truncation (RWAT) algorithm to preserve the most relevant information while minimizing token expenditure:

- **Latest messages are always retained in full.** The most recent four messages (two exchanges) are never truncated, ensuring coherent responses for the immediate conversational turn.

- **Older exchanges are scored and selectively retained.** Each prior exchange receives a composite score based on: recency (how close the exchange is to the current conversation), information density (substantive length versus filler), and semantic signal (presence of key phrases such as requests, decisions, preferences, and questions).

- **Greetings and filler exchanges are automatically culled.** Single-word acknowledgments ("ok," "sure," "thanks") and pure salutations ("hi," "hello") are not propagated into the model prompt. Only the corresponding assistant response is retained if it contains substantive content.

- **Low-scoring exchanges may retain only the assistant response.** When an exchange scores below the retention threshold but the assistant response contains key information, the assistant message is kept in isolation to preserve informational value without the overhead of the user message.

- **A secondary compaction pass runs when utilization is low.** If fewer than half the available budget is consumed after the primary selection pass, the algorithm evicts the oldest retained block of non-critical messages to prevent context from accumulating unnecessary weight over very long sessions.

Context history is stored in memory and scoped to the process lifetime. No database or external storage is required.

## Multi-Token Authentication

`CHAT_API_TOKEN` can contain a comma-separated list of valid tokens:

```
CHAT_API_TOKEN=service-token,cicd-token,demo-token
```

Incoming `X-API-Token` headers are matched against the full set. This allows distinct credentials per environment (CI/CD, demo deployment, production service) without redeployment.

## Programmatic Library API

The library can be embedded in any Node.js application without running a web server. Rate limiting is disabled by default in programmatic use; it activates only when the HTTP server is started.

### Quick start (three lines)

```typescript
import {NethackChatbotBuilder, AiConfiguration} from "nethack-chatbot";

const chatbot=await NethackChatbotBuilder.create()
    .withAiConfiguration(new AiConfiguration({
        apiKey: process.env.OPENAI_API_KEY!,
        model: "deepseek-v4-flash",
        baseUrl: "https://api.deepseek.com",
    }))
    .withSystemPrompt("You are a helpful NetHack expert.")
    .build();

const response=await chatbot.chat({userId:"alice",message:"What is NetHack?"},"default");
```

No prompts directory, no rate limit configuration, no boilerplate. The builder defaults to no rate limiting and no conversation repository when omitted.

### Inline prompt (no filesystem)

Use `withSystemPrompt()` instead of `withPromptsDirectory()` to skip filesystem I/O entirely. The prompt type defaults to `"default"` but can be customized via the second argument.

```typescript
const chatbot=await NethackChatbotBuilder.create()
    .withAiConfiguration(new AiConfiguration({apiKey, model, baseUrl}))
    .withSystemPrompt("You are a witty rogue who speaks in riddles.", "riddler")
    .build();

const riddle=await chatbot.chat({userId:"alice",message:"Tell me a riddle"},"riddler");
```

### Filesystem prompts (required for the server; optional for embedding)

```typescript
const chatbot=await NethackChatbotBuilder.create()
    .withAiConfiguration(new AiConfiguration({apiKey, model, baseUrl}))
    .withConversationRepository(new InMemoryConversationRepository())
    .withPromptsDirectory("./prompts")
    .build();

const r1=await chatbot.chat({userId:"alice",message:"Hi, I'm Alice"},"casual");
const r2=await chatbot.chat({userId:"alice",message:"What's my name?"},"casual");
```

### Conversation context

When `withConversationRepository()` is provided, the chatbot maintains per-user history across calls. The RWAT algorithm manages the context window automatically. When omitted, each call is stateless.

### Stream with context

```typescript
for await(const token of chatbot.chatStream({userId:"alice",message:"Tell me more"},"casual")){
    process.stdout.write(token);
}
```

### Direct LLM call (no context, no prompt system)

```typescript
import {ChatMessage, ChatRoleValues} from "nethack-chatbot";

const reply=await chatbot.chatDirect([
    new ChatMessage(ChatRoleValues.system, "You are a helpful assistant."),
    new ChatMessage(ChatRoleValues.user, "What is NetHack?"),
]);
```

The `chatDirect` method bypasses the prompt repository and conversation history entirely. The caller owns the full message array.

### List available prompt types

```typescript
const prompts: readonly string[]=chatbot.listPrompts();
```

### Rate limiting

Rate limiting is enabled only when `withRateLimitConfiguration()` is called on the builder. It is inactive by default, making programmatic integration seamless. The HTTP server entry point (`server.ts`) always configures rate limiting.

### Custom conversation storage

Implement `ConversationRepository` to persist conversation history in a database, Redis, or any other store. When omitted, the chatbot operates without context persistence.

## Microsoft Teams Integration

The server exposes two Teams endpoints when a Teams activity handler is configured.

### Bot Framework

`POST /api/teams/botframework`

Register this URL as the messaging endpoint in the Azure Bot Channel Registration. Provide the Bot Framework app ID via `teamsConfiguration.appId`. The adapter validates the JWT `Authorization` header against the Bot Framework public keys. Conversation context is maintained per Teams user.

### Incoming Webhook

`POST /api/teams/webhook`

Use this endpoint with a Teams channel incoming webhook. Provide the webhook reply URL via `teamsConfiguration.replyWebhookUrl` if the bot should post its reply back to the channel.

## Demo

A lightweight demo frontend is available at `http://localhost:8080` when the demo server is running:

```bash
bun run dev    # Terminal 1: start the API backend
bun run demo   # Terminal 2: start the demo proxy (port 8080)
```

The demo proxy serves static files from `public/` and forwards `/api/*` requests to the backend. Source files are organized as:

- `public/index.html` — page structure
- `public/style.css` — Material Design styles
- `public/app.js` — chat client logic
- `serve-demo.js` — Bun proxy server

## Migration from Spring Boot

The TypeScript rewrite preserves the original Spring Boot environment variable names, defaults, and prompt file format. Prompts moved from `src/main/resources/static/nethack-assistants/prompts/` to the repository-root `prompts/` directory. All variables documented above remain backward-compatible with the original Java deployment.
