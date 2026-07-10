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
class StreamingChatModelClient implements ChatModelClient{
    private readonly _tokens: readonly string[];
    constructor(tokens: readonly string[]){
        this._tokens=tokens;
    }
    async complete(): Promise<string>{
        return this._tokens.join("");
    }
    async *completeStream(): AsyncIterable<string>{
        for(const token of this._tokens){
            yield token;
        }
    }
}
class AllowAllRateLimiter implements RateLimiter{
    tryConsume(): boolean{
        return true;
    }
}
function createServer(tokens: readonly string[]): HonoChatServer{
    const promptRepository=new StaticPromptRepository({nethack: "You are a NetHack assistant."});
    const chatModelClient=new StreamingChatModelClient(tokens);
    const rateLimiter=new AllowAllRateLimiter();
    const chatUseCase=new ChatUseCase(promptRepository, chatModelClient, rateLimiter);
    return new HonoChatServer(chatUseCase, "test-token");
}
function createStreamRequest(body: Record<string, string>, token?: string): Request{
    const headers: Record<string, string>={"Content-Type": "application/json"};
    if(token!==undefined){
        headers["X-API-Token"]=token;
    }
    return new Request("http://localhost/api/chat/nethack/stream", {
        method: "POST",
        headers:headers,
        body: JSON.stringify(body),
    });
}
describe("ChatStreamRouteController", function() {
    it("streams tokens as SSE events for a valid request", async function() {
        const server=createServer(["Hello", ", ", "world"]);
        const response=await server.fetch(createStreamRequest({userId: "user-1", message: "hi"}, "test-token"));
        expect(response.status).toBe(200);
        expect(response.headers.get("Content-Type")).toMatch(/text\/event-stream/);
        const body=await response.text();
        expect(body).toContain("event: message");
        expect(body).toContain("data: Hello");
        expect(body).toContain("data: , ");
        expect(body).toContain("data: world");
    });
    it("rejects requests without an API token", async function() {
        const server=createServer(["token"]);
        const response=await server.fetch(createStreamRequest({userId: "user-1", message: "hi"}));
        expect(response.status).toBe(401);
    });
    it("rejects requests with an invalid body", async function() {
        const server=createServer(["token"]);
        const response=await server.fetch(createStreamRequest({userId: "", message: ""}, "test-token"));
        expect(response.status).toBe(400);
    });
});
