import {describe, expect, it} from "vitest";
import {HonoChatServer} from "../../../src/server/HonoChatServer.js";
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
        // Intentionally empty stream for test scaffolding.
    }
}
class AllowAllRateLimiter implements RateLimiter{
    tryConsume(): boolean{
        return true;
    }
}
function createServer(): HonoChatServer{
    const promptRepository=new StaticPromptRepository({nethack: "You are a NetHack assistant."});
    const chatModelClient=new FixedReplyChatModelClient("Greetings, adventurer!");
    const rateLimiter=new AllowAllRateLimiter();
    const chatUseCase=new ChatUseCase(promptRepository, chatModelClient, rateLimiter);
    return new HonoChatServer(chatUseCase, "test-token");
}
function createChatRequest(body: Record<string, string>, token?: string): Request{
    const headers: Record<string, string>={"Content-Type": "application/json"};
    if(token!==undefined){
        headers["X-API-Token"]=token;
    }
    return new Request("http://localhost/api/chat/nethack", {
        method: "POST",
        headers:headers,
        body: JSON.stringify(body),
    });
}
describe("ChatRouteController", function() {
    it("returns a reply for a valid chat request", async function() {
        const server=createServer();
        const response=await server.fetch(createChatRequest({userId: "user-1", message: "hello"}, "test-token"));
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({reply: "Greetings, adventurer!"});
    });
    it("rejects requests without an API token", async function() {
        const server=createServer();
        const response=await server.fetch(createChatRequest({userId: "user-1", message: "hello"}));
        expect(response.status).toBe(401);
    });
    it("rejects requests with an invalid body", async function() {
        const server=createServer();
        const response=await server.fetch(createChatRequest({userId: "", message: ""}, "test-token"));
        expect(response.status).toBe(400);
    });
});
