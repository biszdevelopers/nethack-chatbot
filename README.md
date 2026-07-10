# NetHack Chatbot

A TypeScript chatbot for Node.js web apps and Microsoft Teams. It provides a REST API for chatting with prompt-based AI personas, streaming responses, and Microsoft Teams integration via Bot Framework and incoming webhooks.

This project is a Node.js/TypeScript rewrite of the original Spring Boot NetHack chatbot. Environment variables remain backward-compatible.

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OPENAI_API_KEY` | *(required)* | API key for the AI provider. |
| `OPENAI_MODEL` | `deepseek-v4-flash` | Model name sent to the chat completions endpoint. |
| `OPENAI_URL` | `https://api.deepseek.com` | Base URL of the AI provider. |
| `CHAT_API_TOKEN` | *(required)* | Token required in the `X-API-Token` header for REST endpoints. |
| `RATE_LIMIT_CAPACITY` | `10` | Maximum tokens in the bucket per user. |
| `RATE_LIMIT_REFILL_TOKENS` | `10` | Tokens added per refill interval. |
| `RATE_LIMIT_REFILL_SECONDS` | `60` | Seconds between refills. |
| `PORT` | `3000` | HTTP server port. |

## Running with Bun

```bash
bun install
bun run dev
```

Other scripts:

```bash
bun run build     # Build dist/index.mjs, dist/index.cjs, and dist/index.d.ts
bun run test      # Run Vitest suite
bun run typecheck # Run TypeScript type checking
bun run lint      # Run ESLint
```

## REST API

All endpoints except health checks require the `X-API-Token` header.

### `GET /api/prompts`

List available prompt personas.

```bash
curl -H "X-API-Token: $CHAT_API_TOKEN" http://localhost:3000/api/prompts
```

### `POST /api/chat/:promptType`

Send a message and receive a JSON reply.

```bash
curl -X POST -H "X-API-Token: $CHAT_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"userId":"user-1","message":"How do I identify cursed items?"}' \
  http://localhost:3000/api/chat/nethack
```

### `POST /api/chat/:promptType/stream`

Receive the reply as server-sent events.

```bash
curl -X POST -H "X-API-Token: $CHAT_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"userId":"user-1","message":"How do I identify cursed items?"}' \
  http://localhost:3000/api/chat/nethack/stream
```

## Programmatic Library API

Use `NethackChatbotBuilder` to embed the chatbot in your own application.

```typescript
import {NethackChatbotBuilder, AiConfiguration, RateLimitConfiguration} from 'nethack-chatbot';

const chatbot = await NethackChatbotBuilder.create()
    .withAiConfiguration(new AiConfiguration({
        apiKey: process.env.OPENAI_API_KEY!,
        model: 'deepseek-v4-flash',
        baseUrl: 'https://api.deepseek.com',
    }))
    .withRateLimitConfiguration(RateLimitConfiguration.createDefault())
    .withPromptsDirectory('./prompts')
    .build();

const response = await chatbot.chat(
    {userId: 'user-1', message: 'How do I escape a bear trap?'},
    'nethack'
);
console.log(response.reply);

for await (const token of await chatbot.chatStream(
    {userId: 'user-1', message: 'Tell me about Sokoban'},
    'nethack'
)) {
    process.stdout.write(token);
}

const prompts = chatbot.listPrompts();
console.log(prompts);
```

## Microsoft Teams Integration

The server exposes two Teams endpoints when a Teams activity handler is configured.

### Bot Framework

`POST /api/teams/botframework`

Register this URL as the messaging endpoint in the Azure Bot Channel Registration. Provide the Bot Framework app ID via `teamsConfiguration.appId`. The adapter validates the JWT `Authorization` header against the Bot Framework public keys.

### Incoming Webhook

`POST /api/teams/webhook`

Use this endpoint with a Teams channel incoming webhook. Provide the webhook reply URL via `teamsConfiguration.replyWebhookUrl` if the bot should post its reply back to the channel.

## Migration from Spring Boot

The TypeScript rewrite uses the same environment variables as the original Spring Boot application:

- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `OPENAI_URL`
- `CHAT_API_TOKEN`
- `RATE_LIMIT_CAPACITY`
- `RATE_LIMIT_REFILL_TOKENS`
- `RATE_LIMIT_REFILL_SECONDS`
- `PORT`

Defaults are preserved: model `deepseek-v4-flash`, base URL `https://api.deepseek.com`, and rate limit `10/10/60`. Prompt markdown files have moved from `src/main/resources/static/nethack-assistants/prompts/` to the repository-root `prompts/` directory.
