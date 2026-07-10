# Microsoft Teams Integration

The server exposes two Teams-compatible endpoints when a `TeamsActivityHandler` is configured on the `HonoChatServer`.

---

## Configuration

```typescript
import {NethackChatbotTeamsActivityHandler} from "../dist/index.mjs";
import {HonoChatServer} from "../dist/index.mjs";

const teamsHandler=new NethackChatbotTeamsActivityHandler(chatUseCase, "casual");

const server=new HonoChatServer(chatUseCase, apiTokens, teamsHandler, {
    appId: "your-bot-framework-app-id",
    replyWebhookUrl: "https://your-tenant.webhook.office.com/...",
});
```

| Config field | Required | Description |
|---|---|---|
| `appId` | For Bot Framework | Azure Bot Channel Registration application ID. Used to validate the JWT `Authorization` header. |
| `replyWebhookUrl` | For incoming webhooks | Teams channel incoming webhook URL. If set, the bot posts replies back through this webhook. |

---

## Bot Framework Endpoint

### `POST /api/teams/botframework`

Register this URL as the messaging endpoint in the Azure Bot Channel Registration. Microsoft Teams sends activities to this endpoint.

**Authentication:** The adapter validates the JWT `Authorization` header against the Bot Framework public keys using the `appId`. Requests with invalid or missing tokens are rejected.

**Activity handling:** Activities are dispatched through the `TeamsActivityHandler` class hierarchy:

| Activity type | Handler method | Default behavior |
|---|---|---|
| `message` | `onMessage(activity)` | Returns the chatbot's reply. |
| `invoke` | `onInvoke(activity)` | Returns no-content response. |
| `conversationUpdate` | `onConversationUpdate(activity)` | Returns no-content response. |
| `typing` | `onTyping(activity)` | Returns no-content response. |

**Conversation context:** The Teams user's AAD object ID (`activity.from.id`) is used as the `userId` for conversation history isolation. Each Teams user has an independent context.

**NethackChatbotTeamsActivityHandler:** The concrete handler class passes the incoming message text through `ChatUseCase.processMessage()` with a configurable default prompt type. The response is sent back as a reply activity.

---

## Incoming Webhook Endpoint

### `POST /api/teams/webhook`

Configure this URL in a Teams channel's incoming webhook connector. When the channel sends a webhook event, the server processes it through the `IncomingWebhookTeamsAdapter`.

**Webhook processing:** The webhook payload is dispatched to the same `TeamsActivityHandler` as the Bot Framework endpoint. If `replyWebhookUrl` is configured, the bot posts the response back to the channel via a webhook call.

---

## TeamsActivityHandler

An abstract base class for handling Teams activities:

```typescript
abstract class TeamsActivityHandler{
    onMessage(activity: TeamsActivity): Promise<TeamsActivityResponse> | TeamsActivityResponse;
    onInvoke(activity: TeamsActivity): Promise<TeamsActivityResponse> | TeamsActivityResponse;
    onConversationUpdate(activity: TeamsActivity): Promise<TeamsActivityResponse> | TeamsActivityResponse;
    onTyping(activity: TeamsActivity): Promise<TeamsActivityResponse> | TeamsActivityResponse;
    dispatch(activity: TeamsActivity): Promise<TeamsActivityResponse>;
}
```

Override the handler methods to customize behavior. The default implementation returns `TeamsActivityResponse.noContent()` for all activity types.
