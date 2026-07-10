# NetHack Chatbot

TypeScript conversational AI server and embeddable library for Node.js, Bun, and Microsoft Teams. Provides REST API endpoints for per-user chat with prompt-based personas, streaming responses, multi-token authentication, and automatic conversation context management via the Recency-Weighted Adaptive Truncation (RWAT) algorithm. Ported from a Spring Boot Java application; environment variables remain backward-compatible.

## Quick Start

```bash
bun install
cp .env.example .env   # edit OPENAI_API_KEY and CHAT_API_TOKEN
bun run dev            # start server at http://localhost:3000
```

```bash
curl -H "X-API-Token: $CHAT_API_TOKEN" http://localhost:3000/api/prompts
```

## Commands

| Command | Action |
|---|---|
| `bun run dev` | Start server with file watching |
| `bun run build` | Build ESM, CJS, and type declarations |
| `bun run test` | Run Vitest test suite |
| `bun run lint` | Run ESLint |
| `bun run typecheck` | Run TypeScript type checking |
| `bun run demo` | Start demo proxy (port 8080) |

## Documentation

| Document | Contents |
|---|---|
| `docs/api.md` | Full REST API reference — all endpoints, request/response formats, error codes, authentication |
| `docs/library.md` | Programmatic library API — `NethackChatbotBuilder`, `NethackChatbot`, all exported classes and interfaces |
| `docs/configuration.md` | Environment variables, rate limiting algorithm, prompt files, AI provider compatibility |
| `docs/context.md` | RWAT context management algorithm — budget calculation, exchange scoring, filler detection, compaction |
| `docs/teams.md` | Microsoft Teams Bot Framework and incoming webhook integration |
| `docs/demo.md` | Demo frontend setup and architecture |

## Programmatic Use (Three Lines)

```bash
bun run build   # produce dist/index.mjs
```

```typescript
import {NethackChatbotBuilder, AiConfiguration} from "./dist/index.mjs";
const bot=await NethackChatbotBuilder.create()
    .withAiConfiguration(new AiConfiguration({apiKey, model, baseUrl}))
    .withSystemPrompt("You are a helpful assistant.").build();
const {reply}=await bot.chat({userId:"alice",message:"Hi"},"default");
```

No server required. Rate limiting is disabled by default in programmatic mode. See `docs/library.md` for full API coverage, including `chatStream()`, `chatDirect()`, and `listPrompts()`.

## Demo

```bash
bun run dev    # Terminal 1
bun run demo   # Terminal 2 → http://localhost:8080
```

## Migration from Spring Boot

The TypeScript rewrite preserves the original Spring Boot environment variable names, defaults, and prompt file format. Prompts moved from `src/main/resources/static/nethack-assistants/prompts/` to the repository-root `prompts/` directory.
