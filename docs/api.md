# REST API

All HTTP endpoints served by the server entry point (`src/server.ts`). Requires the `X-API-Token` header on every request.

---

## Authentication

Every request must carry the `X-API-Token` header. The server accepts any token present in the comma-separated `CHAT_API_TOKEN` environment variable.

```
X-API-Token: <any-token-from-CHAT_API_TOKEN>
```

Requests without this header or with a token not in the approved set receive a `401 Unauthorized` response.

---

## `GET /api/prompts`

Returns the list of available prompt types. Prompt types correspond to `.md` filenames in the `prompts/` directory (e.g., `casual.md` produces type `"casual"`).

**Response `200`:**

```json
["casual", "chill", "clear", "cynical", "emotional", "energetic", "excited", "focused", "formal", "long", "mentor", "pragmatic", "supportive", "warm"]
```

**Example:**

```bash
curl -H "X-API-Token: $CHAT_API_TOKEN" http://localhost:3000/api/prompts
```

---

## `POST /api/chat/:promptType`

Sends a single message and receives a complete reply as JSON. The server retrieves the system prompt for the given `:promptType`, appends any prior conversation history for this user, calls the LLM, stores the result in the conversation history, and returns the reply.

**Path parameter:**

| Name | Type | Description |
|---|---|---|
| `promptType` | `string` | One of the prompt types returned by `GET /api/prompts`. |

**Request body:**

```json
{
    "userId": "string (required, non-empty)",
    "message": "string (required, non-empty)"
}
```

**Response `200`:**

```json
{
    "reply": "The LLM-generated response text."
}
```

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Request body fails Zod validation (missing or empty `userId`/`message`). |
| `401` | Missing or invalid `X-API-Token`. |
| `404` | `promptType` does not match any loaded prompt file. |
| `429` | Rate limit exceeded for this `userId`. |
| `500` | LLM provider call failed or internal error. |

**Example:**

```bash
curl -X POST \
  -H "X-API-Token: $CHAT_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"userId":"alice","message":"How do I identify cursed items?"}' \
  http://localhost:3000/api/chat/mentor
```

**Behavior notes:**

- Each `userId` has an isolated conversation history. Different users do not share context.
- The system prompt for the given `promptType` is always prepended as the first message.
- Conversation history (prior user and assistant messages) is injected between the system prompt and the current user message, subject to the RWAT context budget.
- After the LLM responds, both the user message and the assistant response are appended to the conversation history for the user.
- Rate limiting applies when the server was configured with rate limit parameters.

---

## `POST /api/chat/:promptType/stream`

Same as the non-streaming endpoint, but the reply is delivered as server-sent events (SSE). Each token from the LLM is sent as a separate SSE event.

**SSE event format:**

```
event: message
data: <token>

event: message
data: <next token>

event: message
data: [DONE]

```

The stream terminates with a `data: [DONE]` line.

**Request body:** Identical to the non-streaming endpoint.

```json
{
    "userId": "string (required, non-empty)",
    "message": "string (required, non-empty)"
}
```

**Example:**

```bash
curl -X POST \
  -H "X-API-Token: $CHAT_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"userId":"alice","message":"How do I identify cursed items?"}' \
  http://localhost:3000/api/chat/mentor/stream
```

**Error handling:** If the stream endpoint returns a non-`200` response, the client should fall back to the non-streaming endpoint. A `200` response with zero SSE events indicates the LLM provider returned an empty response; the client may retry via the non-streaming endpoint.

**Behavior notes:**

- Conversation history is stored only after the stream completes successfully (all tokens received). If the stream errors midway, the partial response is discarded from history.
- If the stream yields zero tokens, no assistant message is written to the conversation history (to prevent polluting context with empty responses).

---

## `POST /api/teams/botframework`

Microsoft Teams Bot Framework adapter endpoint. Validates the incoming JWT `Authorization` header against Bot Framework public keys, then dispatches the activity to the registered `TeamsActivityHandler`.

**Configuration:** Requires `teamsConfiguration.appId` to be set on `HonoChatServer`.

**Request format:** Standard Bot Framework Activity JSON (see Microsoft documentation).

**Response:** Bot Framework Activity response JSON.

---

## `POST /api/teams/webhook`

Microsoft Teams incoming webhook adapter endpoint. Receives a webhook payload from a Teams channel and dispatches it to the registered `TeamsActivityHandler`.

**Configuration:** If `teamsConfiguration.replyWebhookUrl` is provided, the bot posts its reply back to the originating Teams channel via that webhook URL.

**Request format:** Teams incoming webhook JSON payload.

**Response:** `{status: number, body?: string}`

---

## Error Response Format

All errors return JSON with the following structure:

```json
{
    "timestamp": "2026-07-10T10:53:23.690Z",
    "status": 400,
    "error": "ValidationException",
    "message": "userId is required"
}
```

| Field | Description |
|---|---|
| `timestamp` | ISO 8601 timestamp of when the error occurred. |
| `status` | HTTP status code. |
| `error` | Error class name (`ValidationException`, `AuthenticationException`, `PromptNotFoundException`, `RateLimitExceededException`). |
| `message` | Human-readable error description. |

Unhandled errors (not subclasses of `ChatbotException`) return status `500` with `error: "Internal Server Error"` and the original error message.
