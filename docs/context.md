# Conversation Context Management

Each user (`userId`) receives an isolated conversation history stored in memory. When the accumulated token count approaches the model's context window, the server applies the Recency-Weighted Adaptive Truncation (RWAT) algorithm.

---

## Architecture

```
ChatUseCase.processMessage(dto, promptType)
  │
  ├─ 1. Rate limiter check (if configured)
  ├─ 2. Fetch system prompt from PromptRepository
  ├─ 3. Get conversation history from ConversationRepository
  │      (empty array if no repository configured)
  ├─ 4. trimToBudget(history, systemTokens, messageTokens)
  │      │
  │      ├─ Budget = maxContextTokens - system - message - 1024
  │      ├─ Phase A: Keep latest 4 messages unconditionally
  │      ├─ Phase B: Score older exchanges by recency + signal + density
  │      ├─ Phase C: Drop greetings/filler, keep assistant-only when low-value
  │      └─ Phase D: Compaction pass if budget underutilized
  │
  ├─ 5. Build message array: [system, ...trimmedHistory, currentUser]
  ├─ 6. Call ChatModelClient.complete(messages)
  ├─ 7. Append user message + assistant reply to ConversationRepository
  └─ 8. Return reply
```

---

## RWAT Algorithm Detail

### Budget Calculation

```
budget = maxContextTokens - systemPromptTokens - currentMessageTokens - 1024
```

Default `maxContextTokens`: 32,000. The 1,024-token reserve guarantees room for the LLM response.

### Phase A: Latest Messages

The most recent four messages (two user+assistant exchanges) are always included at full fidelity. These provide coherent local context for the immediate conversational turn.

### Phase B: Exchange Scoring

Older history is processed in user+assistant pairs. Each pair receives a composite score:

```
score = recencyNorm × (userScore + assistantScore) × densityMultiplier
```

| Factor | Weight | Detail |
|---|---|---|
| `recencyNorm` | 0–1 | Position in history ∕ total exchanges. Most recent exchanges score higher. |
| `userScore` | 0.0 / 0.3 / 0.6 | 0.0 for greetings/filler, 0.3 for ordinary messages, 0.6 for messages containing key phrases (requests, questions, decisions, preferences). |
| `assistantScore` | 0.05 / 0.2 / 0.4 / 0.5 | 0.05 for very short responses, 0.2 for moderate length, 0.4 for longer responses, 0.5 for responses containing key phrases. |
| `densityMultiplier` | 0.6–1.0 | Penalizes very long exchanges that consume tokens for low informational value. Computed as `min(1, 60 / max(1, totalChars))`. |

**Retention thresholds:**
- Score ≥ 0.4: full exchange retained (both user and assistant messages).
- Score ≥ 0.15 and assistant has key information: assistant message retained alone (user message dropped to save tokens).
- Score < 0.15: exchange dropped entirely.

### Phase C: Greeting and Filler Detection

Messages matching known filler patterns are automatically culled:

```
hi, hello, hey, ok, okay, sure, thanks, thank you, ty,
lol, nice, cool, "got it", "ok thanks", bye, goodbye, no, yes
```

When a user message is pure filler and the assistant response does not contain key information, the entire exchange is dropped. If the assistant response contains substance, only the assistant message is kept.

### Phase D: Compaction Pass

After the primary selection pass, if fewer than 50% of the available token budget was consumed, the algorithm evicts the oldest retained block of non-critical messages. This prevents context from accumulating unnecessary weight in very long sessions where most exchanges are retained.

---

## Conversation Repository

### InMemoryConversationRepository

Stores up to 20 messages per user in process memory. This is the default and only built-in persistent store. No database, no external service required.

```typescript
// Custom capacity
const repo=new InMemoryConversationRepository(50); // keep up to 50 messages
```

### Custom Repository

Implement `ConversationRepository` to persist in Redis, PostgreSQL, SQLite, or any other backend:

```typescript
import {ConversationRepository, ChatMessage} from "../dist/index.mjs";

class RedisConversationRepository implements ConversationRepository{
    append(userId: string, message: ChatMessage): void{
        // append to Redis list
    }
    getHistory(userId: string): readonly ChatMessage[]{
        // read from Redis list
        return [];
    }
    clear(userId: string): void{
        // delete from Redis
    }
}
```

### Stream Behavior

When using `chatStream()` or the `/stream` endpoint:
- History storage is deferred until the stream completes.
- If the stream yields zero tokens (e.g., LLM provider error), no assistant message is written to the history. This prevents polluting the context with empty responses.

---

## Token Estimation

Token counts are estimated using a simple heuristic: `Math.ceil(text.length / 3.5)`. This approximates the average token-to-character ratio for English text. No external tokenizer is required.

---

## Stateless Mode

When no `ConversationRepository` is provided (programmatic use), each `chat()` call is fully stateless. No history is stored or loaded. The message sent to the LLM consists only of the system prompt and the current user message.
