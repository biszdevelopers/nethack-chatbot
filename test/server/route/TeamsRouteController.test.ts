import {describe, expect, it, beforeEach, afterEach} from "vitest";
import {HonoChatServer, TeamsServerConfiguration} from "../../../src/server/HonoChatServer.js";
import {ChatUseCase} from "../../../src/application/usecase/ChatUseCase.js";
import {PromptRepository} from "../../../src/domain/port/PromptRepository.js";
import {ChatModelClient} from "../../../src/domain/port/ChatModelClient.js";
import {RateLimiter} from "../../../src/domain/port/RateLimiter.js";
import {PromptType, createPromptType} from "../../../src/domain/model/PromptType.js";
import {TeamsActivityHandler} from "../../../src/teams/handler/TeamsActivityHandler.js";
import {TeamsActivity} from "../../../src/teams/model/TeamsActivity.js";
import {TeamsActivityResponse} from "../../../src/teams/model/TeamsActivityResponse.js";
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
class EchoTeamsActivityHandler extends TeamsActivityHandler{
    async onMessage(activity: TeamsActivity): Promise<TeamsActivityResponse>{
        return TeamsActivityResponse.ok(new TeamsActivity({
            type: "message",
            text: `echo:${activity.text}`,
        }));
    }
}
function createChatUseCase(reply: string): ChatUseCase{
    const promptRepository=new StaticPromptRepository({nethack: "You are a NetHack assistant."});
    const chatModelClient=new FixedReplyChatModelClient(reply);
    const rateLimiter=new AllowAllRateLimiter();
    return new ChatUseCase(promptRepository, chatModelClient, rateLimiter);
}
function createServer(teamsConfiguration?: TeamsServerConfiguration): HonoChatServer{
    const chatUseCase=createChatUseCase("Greetings, adventurer!");
    const teamsHandler=new EchoTeamsActivityHandler();
    return new HonoChatServer(chatUseCase, "test-token", teamsHandler, teamsConfiguration);
}
let originalFetch: typeof fetch;
describe("TeamsRouteController", function() {
    beforeEach(function() {
        originalFetch=globalThis.fetch;
    });
    afterEach(function() {
        globalThis.fetch=originalFetch;
    });
    it("webhook route dispatches activity without API token", async function() {
        const server=createServer({replyWebhookUrl: "https://example.com/webhook"});
        globalThis.fetch=async function():Promise<Response> {
            return new Response(null, {status: 200});
        };
        const response=await server.fetch(new Request("http://localhost/api/teams/webhook", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({type: "message", text: "hello", from: {id: "user-1", name: "User One"}}),
        }));
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({status: 200, activity: {type: "message", text: "echo:hello"}});
    });
    it("botframework route requires appId configuration", async function() {
        const server=createServer({});
        const response=await server.fetch(new Request("http://localhost/api/teams/botframework", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({type: "message", text: "hello"}),
        }));
        expect(response.status).toBe(500);
    });
    it("existing chat routes still require API token when Teams is configured", async function() {
        const server=createServer({replyWebhookUrl: "https://example.com/webhook"});
        const response=await server.fetch(new Request("http://localhost/api/prompts"));
        expect(response.status).toBe(401);
    });
    it("webhook route does not exist when Teams handler is not configured", async function() {
        const chatUseCase=createChatUseCase("Greetings, adventurer!");
        const server=new HonoChatServer(chatUseCase, "test-token");
        const response=await server.fetch(new Request("http://localhost/api/teams/webhook", {
            method: "POST",
            headers: {"Content-Type": "application/json", "X-API-Token": "test-token"},
            body: JSON.stringify({type: "message", text: "hello"}),
        }));
        expect(response.status).toBe(404);
    });
});
