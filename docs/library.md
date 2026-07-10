# Programmatic Library API

The library can be imported and used directly in any Node.js or Bun application without running the HTTP server. Rate limiting is inactive by default in programmatic use.

---

## Installation

The package is not published to a registry. Build the dist bundle from the repository root, then import from the dist output:

```bash
bun run build
```

The build produces `dist/index.mjs` (ESM), `dist/index.cjs` (CommonJS), and `dist/index.d.ts` (type declarations). Import via path or local dependency:

```typescript
// Import from the built dist bundle (relative to your project)
import {NethackChatbotBuilder} from "./dist/index.mjs";
```

---

## Quick Start

```bash
bun run build
```

```typescript
import {NethackChatbotBuilder, AiConfiguration} from "./dist/index.mjs";

const chatbot=await NethackChatbotBuilder.create()
    .withAiConfiguration(new AiConfiguration({
        apiKey: process.env.OPENAI_API_KEY!,
        model: "deepseek-v4-flash",
        baseUrl: "https://api.deepseek.com",
    }))
    .withSystemPrompt("You are a helpful NetHack expert.")
    .build();

const response=await chatbot.chat(
    {userId:"alice",message:"What is NetHack?"},
    "default"
);
console.log(response.reply);
```

---

## NethackChatbotBuilder

### `static NethackChatbotBuilder.create()`

Returns a new builder instance. Reads `OPENAI_API_KEY`, `OPENAI_MODEL`, and `OPENAI_URL` from the environment by default.

### `.withAiConfiguration(config: AiConfiguration)`

Sets the AI provider configuration (API key, model name, base URL). Required.

```typescript
new AiConfiguration({
    apiKey: "sk-...",
    model: "deepseek-v4-flash",
    baseUrl: "https://api.deepseek.com",
})
```

### `.withSystemPrompt(prompt: string, type?: string)`

Sets an inline system prompt, bypassing the filesystem prompt directory. The optional `type` argument sets the prompt type identifier (default `"default"`). Use this for simple integrations that do not need a `prompts/` directory.

```typescript
builder.withSystemPrompt("You are a witty rogue.", "rogue");
```

### `.withPromptsDirectory(path: string)`

Loads prompts from a directory of `.md` files. Each filename (minus `.md`) becomes a prompt type. Required when you want the full prompt system; optional when using `withSystemPrompt()`.

```typescript
builder.withPromptsDirectory("./my-prompts");
```

### `.withRateLimitConfiguration(config: RateLimitConfiguration)`

Enables token-bucket rate limiting per user. When omitted, no rate limiting is applied. The HTTP server entry point always configures rate limiting; programmatic use defaults to none.

```typescript
builder.withRateLimitConfiguration(new RateLimitConfiguration({
    capacity: 10,
    refillTokens: 10,
    refillSeconds: 60,
}));
```

### `.withConversationRepository(repo: ConversationRepository)`

Enables per-user conversation history. When omitted, each `chat()` call is stateless (no context retained).

```typescript
import {InMemoryConversationRepository} from "./dist/index.mjs";
builder.withConversationRepository(new InMemoryConversationRepository());
```

Implement `ConversationRepository` to persist history in a database, Redis, or any other backend.

### `.withApiToken(token: string)`

Accepted for backward compatibility with server configurations. Has no effect on programmatic behavior.

### `async .build(): Promise<NethackChatbot>`

Constructs the chatbot with all configured dependencies. Loads prompts from the filesystem if `withPromptsDirectory()` was called. Instantiates the AI model client (DeepSeek model class or generic OpenAI-compatible class). Returns the ready-to-use `NethackChatbot` instance.

---

## NethackChatbot

### `async chat(request, promptType): Promise<{reply: string}>`

Sends a message in the context of a prompt persona. Maintains conversation history if a `ConversationRepository` was configured.

```typescript
const result=await chatbot.chat(
    {userId:"alice", message:"Hello!"},
    "casual"
);
// result.reply === "hey alice! what's up lol"
```

| Parameter | Type | Description |
|---|---|---|
| `request.userId` | `string` | Unique user identifier. History is isolated per user. |
| `request.message` | `string` | The message text. |
| `promptType` | `string` | Which system prompt to use (must match a loaded prompt type). |

**Throws:** `ValidationException` if `userId` or `message` is empty or whitespace-only. `RateLimitExceededException` if rate limiting is configured and the user exceeded their budget.

### `chatStream(request, promptType): AsyncIterable<string>`

Same as `chat()`, but returns an async iterable of string tokens. Conversation history is stored only after the full stream completes.

```typescript
for await(const token of chatbot.chatStream(
    {userId:"alice", message:"Tell me a story"},
    "casual"
)){
    process.stdout.write(token);
}
```

**Throws:** `ValidationException` synchronously if the request is invalid. `RateLimitExceededException` if rate limited.

### `async chatDirect(messages): Promise<string>`

Calls the LLM directly with a caller-provided message array. Bypasses the prompt repository, conversation history, and rate limiter entirely. The caller owns all context management.

```typescript
import {ChatMessage, ChatRoleValues} from "./dist/index.mjs";

const reply=await chatbot.chatDirect([
    new ChatMessage(ChatRoleValues.system, "You are a poet."),
    new ChatMessage(ChatRoleValues.user, "Write a haiku about NetHack."),
]);
```

| Parameter | Type | Description |
|---|---|---|
| `messages` | `readonly ChatMessage[]` | Full message array sent verbatim to the LLM. |

**Use cases:** External context management (your own database), pre-built message chains, custom prompt engineering that bypasses the built-in prompt system.

### `listPrompts(): readonly string[]`

Returns the list of loaded prompt types.

```typescript
const prompts: readonly string[]=chatbot.listPrompts();
// ["casual", "chill", "clear", "cynical", ...]
```

---

## Core Types

### `ChatMessage`

```typescript
class ChatMessage{
    constructor(role: ChatRole, content: string);
    get role(): ChatRole;
    get content(): string;
    toOpenAiMessage(): {role: string; content: string};
}
```

### `ChatRoleValues`

```typescript
const ChatRoleValues={
    system: "system",
    user: "user",
    assistant: "assistant",
} as const;
```

### `AiConfiguration`

```typescript
class AiConfiguration{
    readonly apiKey: string;
    readonly model: string;
    readonly baseUrl: string;
    constructor(config: {apiKey: string; model: string; baseUrl: string});
    static createDefault(): AiConfiguration;
}
```

### `RateLimitConfiguration`

```typescript
class RateLimitConfiguration{
    readonly capacity: number;
    readonly refillTokens: number;
    readonly refillSeconds: number;
    constructor(config: {capacity: number; refillTokens: number; refillSeconds: number});
    static createDefault(): RateLimitConfiguration;
    static fromEnvironment(env: NodeJS.ProcessEnv): RateLimitConfiguration;
}
```

### `ConversationRepository` (interface)

```typescript
interface ConversationRepository{
    append(userId: string, message: ChatMessage): void;
    getHistory(userId: string): readonly ChatMessage[];
    clear(userId: string): void;
}
```

Built-in implementation:

```typescript
class InMemoryConversationRepository implements ConversationRepository{
    constructor(maxMessages?: number); // default 20
}
```

### `PromptRepository` (interface)

```typescript
interface PromptRepository{
    findByType(type: PromptType): string;
    findAllTypes(): readonly PromptType[];
}
```

Built-in implementations:

- `FileSystemPromptRepository` — loads `.md` files from a directory. Use `static loadFromDirectory(path)` to instantiate.
- `StaticPromptRepository` — holds a single prompt string in memory. Used internally by `withSystemPrompt()`.

### `ChatModelClient` (interface)

```typescript
interface ChatModelClient{
    complete(messages: readonly ChatMessage[]): Promise<string>;
    completeStream(messages: readonly ChatMessage[]): AsyncIterable<string>;
}
```

Built-in implementations:

- `DeepSeekChatModelClient` — optimized for DeepSeek models. Selected automatically when model name starts with `"deepseek"`.
- `OpenAiCompatibleChatModelClient` — generic OpenAI-compatible API client.

### `RateLimiter` (interface)

```typescript
interface RateLimiter{
    tryConsume(userId: string): boolean;
}
```

Built-in implementation: `TokenBucketRateLimiter`.

---

## Error Types

All library errors extend `ChatbotException`:

| Class | HTTP Status | Description |
|---|---|---|
| `ChatbotException` | (abstract) | Abstract base for all chatbot errors. |
| `AuthenticationException` | 401 | Invalid or missing API token. |
| `PromptNotFoundException` | 404 | Prompt type not found. |
| `RateLimitExceededException` | 429 | User exceeded rate limit. |
| `ValidationException` | 400 | Invalid request parameters. |

```typescript
import {ValidationException, RateLimitExceededException} from "./dist/index.mjs";

try{
    const result=await chatbot.chat({userId:"", message:""}, "casual");
}catch(e){
    if(e instanceof ValidationException){
        console.log(e.message); // "userId is required"
    }
}
```
