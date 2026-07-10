# NetHack Chatbot — AGENTS.md

## Project overview

TypeScript chatbot serving HTTP (Hono) and Microsoft Teams. Clean Architecture — `domain/`, `application/`, `infrastructure/`, `server/`, `config/`, `teams/`. Ported from a Spring Boot Java app. Single package, no monorepo.

## Commands (run with Bun)

| Action | Command |
|---|---|
| Dev server (watch) | `bun run dev` |
| Build (rolldown ESM+CJS + dts) | `bun run build` |
| Test all | `bun run test` |
| Typecheck | `bun run typecheck` |
| Lint | `bun run lint` |

Order: `lint -> typecheck -> test` before committing.

## TypeScript formatting rules (CRITICAL — match existing style exactly)

This project uses an extremely dense, Java-flavored style with NO whitespace around operators or after keywords. Every new file and edit MUST follow these patterns. Do NOT introduce standard TypeScript spacing — it will create noisy diffs and violate repo convention.

**No spaces around assignment and comparison operators:**
```typescript
const x=a+b;
if(x===0)
this._foo=bar;
for(let i=0;i<10;i++)
```

**No space after keywords (`if`, `for`, `while`, `async`, `function`, `class`, `export`):**
```typescript
if(condition)
async function name()
export class Foo{
for(const x of y)
```

**No space before opening braces:**
```typescript
class Foo{
async function name(): Promise<void>{
constructor(){
if(condition){
```

**Imports with no spaces inside braces:**
```typescript
import {Foo} from "./Bar.js";
```

**Always use `.js` extension in local imports:**
```typescript
import {Foo} from "../domain/port/Foo.js";
```

**Semicolons required.**
On top of that, you must follow any existing formatting rules or habits of the edited file of code so that the code you write is always cohesive.

## OOP conventions (STRICT — no functional/FP patterns)

This project is intentionally Java-flavored OOP. Every rule below is enforced:

- **Classes only.** Do not write standalone functions, arrow functions, closures, or module-level utilities. If you need a helper, put it as a `private static` or `private` method on the nearest class, or create a dedicated class.
- **No arrow functions.** Use `async function`, `function`, or method shorthand. Never `const foo = () => {}`.
- **No `.map()`, `.filter()`, `.reduce()` with inline lambdas.** Use `for` loops or `for...of` with explicit class method calls.
- **Constructor injection for dependencies.** No DI framework, no decorators, no `tsyringe` or `inversify`.
- **All instance fields are `private readonly`** (prefixed `_`). Getters/setters where needed.
- **No `const` exports of objects as namespaces.** Use classes with `static` methods or enums.
- **No discriminated unions as algebraic types.** Use class hierarchies with abstract base classes.
- **`interface` only for pure contracts (ports).** Data objects are classes with constructors.

## Architecture notes

- Entrypoints: `src/server.ts` (server), `src/index.ts` (library barrel).
- Port/adapter boundary: `domain/port/*.ts` = interfaces; `infrastructure/*/` = implementations.
- Wire everything manually in `server.ts` (see `main()` there).
- `.env` is gitignored. Env vars documented in README.
- Prompts live in `prompts/` as `.md` files — do not import them in code.
- Teams integration lives in `src/teams/` and is optional — the server can run without it.
- ESLint disables ALL spacing rules intentionally — do not add a formatter (Prettier, Biome, etc.).
- Smoke test files (`test/smoke/`) are ignored by ESLint — they validate the build artifact.

## Documentation — keep docs/ in sync

Documentation lives in `docs/`. When you add, remove, or change any API endpoint, library method, configuration variable, error type, or behavioral algorithm, update the matching `.md` file in `docs/` in the same commit. The README is a concise overview only — all specifics belong in `docs/`.

| docs file | Covers |
|---|---|
| `docs/api.md` | REST endpoints, authentication, error format |
| `docs/library.md` | Builder, chatbot class, all types, all errors |
| `docs/configuration.md` | Env vars, rate limiting, prompts, AI providers |
| `docs/context.md` | RWAT algorithm, conversation repos, token estimation |
| `docs/teams.md` | Bot Framework, webhooks, handler |
| `docs/demo.md` | Demo proxy, frontend files, usage |

## Context and chat architecture

- **`ConversationRepository`** (`domain/port/`) — interface for per-user message history. Default no-op. `InMemoryConversationRepository` (`infrastructure/persistence/`) stores up to 20 messages per user in process memory.
- **RWAT algorithm** (`ChatUseCase.trimToBudget()`) — Recency-Weighted Adaptive Truncation. Scores each exchange by recency, semantic signal, and density. Keeps latest 4 messages unconditionally, drops greetings/filler, retains only assistant responses when user message is low-value.
- **`RateLimiter` is optional in `ChatUseCase`** — `undefined` = no rate limiting (programmatic use). Only instantiated when `server.ts` wires a `TokenBucketRateLimiter`.
- **`StaticPromptRepository`** (`infrastructure/persistence/`) — holds a single prompt string inline. Used when `NethackChatbotBuilder.withSystemPrompt()` is called instead of `withPromptsDirectory()`.
- **Multi-token auth** — `CHAT_API_TOKEN` env var can be comma-separated. `ApiTokenAuthenticationMiddleware` iterates the set. Backward-compatible with single-token config.
- **`ChatUseCase.completeDirect()`** — bypasses prompt repo and conversation history entirely. Caller provides the full `ChatMessage[]` array. No rate limiting applies.
