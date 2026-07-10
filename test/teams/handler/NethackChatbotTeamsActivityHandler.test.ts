import {describe, expect, it} from "vitest";
import {NethackChatbotTeamsActivityHandler} from "../../../src/teams/handler/NethackChatbotTeamsActivityHandler.js";
import {TeamsActivity} from "../../../src/teams/model/TeamsActivity.js";
import {TeamsChannelAccount} from "../../../src/teams/model/TeamsChannelAccount.js";
import {TeamsConversationAccount} from "../../../src/teams/model/TeamsConversationAccount.js";
import {ChatUseCase} from "../../../src/application/usecase/ChatUseCase.js";
import {PromptRepository} from "../../../src/domain/port/PromptRepository.js";
import {ChatModelClient} from "../../../src/domain/port/ChatModelClient.js";
import {RateLimiter} from "../../../src/domain/port/RateLimiter.js";
import {PromptType, createPromptType} from "../../../src/domain/model/PromptType.js";
class StaticPromptRepository implements PromptRepository{
    private readonly _prompts: Record<string, string>;
    constructor(prompts: Record<string, string>){
        this._prompts=prompts;
    }
    findByType(type: PromptType): string{
        return (this._prompts[type]!==undefined&&this._prompts[type]!==null?this._prompts[type]:"");
    }
    findAllTypes(): readonly PromptType[]{
        return Object.keys(this._prompts).map(createPromptType);
    }
}
class FixedReplyChatModelClient implements ChatModelClient{
    private readonly _reply: string;
    constructor(reply: string){
        this._reply=reply;
    }
    async complete(): Promise<string>{
        return this._reply;
    }
    async *completeStream(): AsyncIterable<string>{
    }
}
class AllowAllRateLimiter implements RateLimiter{
    tryConsume(): boolean{
        return true;
    }
}
function createChatUseCase(reply: string): ChatUseCase{
    const promptRepository=new StaticPromptRepository({nethack: "You are a NetHack assistant."});
    const chatModelClient=new FixedReplyChatModelClient(reply);
    const rateLimiter=new AllowAllRateLimiter();
    return new ChatUseCase(promptRepository, chatModelClient, rateLimiter);
}
function createMessageActivity(text: string): TeamsActivity{
    return new TeamsActivity({
        type: "message",
        text:text,
        from: new TeamsChannelAccount({id: "user-1", name: "User One"}),
        conversation: new TeamsConversationAccount({id: "conversation-1", name: "Conversation One", isGroup: false}),
        recipient: new TeamsChannelAccount({id: "bot-1", name: "NetHack Bot"}),
    });
}
describe("NethackChatbotTeamsActivityHandler", function() {
    it("returns noContent when message text is missing", async function() {
        const handler=new NethackChatbotTeamsActivityHandler(createChatUseCase("reply"), "nethack");
        const response=await handler.onMessage(new TeamsActivity({type: "message"}));
        expect(response.status).toBe(204);
        expect(response.activity).toBeUndefined();
    });
    it("replies with chatbot response for message activities", async function() {
        const handler=new NethackChatbotTeamsActivityHandler(createChatUseCase("Greetings, adventurer!"), "nethack");
        const response=await handler.onMessage(createMessageActivity("hello"));
        expect(response.status).toBe(200);
        expect((function(__o){return __o!==undefined&&__o!==null?__o.text:undefined;})(response.activity)).toBe("Greetings, adventurer!");
        expect((function(__o){return __o!==undefined&&__o!==null?(function(__o){return __o!==undefined&&__o!==null?__o.id:undefined;})(__o.conversation):undefined;})(response.activity)).toBe("conversation-1");
        expect((function(__o){return __o!==undefined&&__o!==null?(function(__o){return __o!==undefined&&__o!==null?__o.id:undefined;})(__o.from):undefined;})(response.activity)).toBe("bot-1");
        expect((function(__o){return __o!==undefined&&__o!==null?(function(__o){return __o!==undefined&&__o!==null?__o.id:undefined;})(__o.recipient):undefined;})(response.activity)).toBe("user-1");
    });
    it("uses fallback user id when from is missing", async function() {
        const handler=new NethackChatbotTeamsActivityHandler(createChatUseCase("Hello!"), "nethack");
        const response=await handler.onMessage(new TeamsActivity({type: "message", text: "hi"}));
        expect(response.status).toBe(200);
        expect((function(__o){return __o!==undefined&&__o!==null?__o.text:undefined;})(response.activity)).toBe("Hello!");
    });
});
