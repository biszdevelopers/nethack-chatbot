import {describe, expect, it} from "vitest";
import {HonoChatServer} from "../../../src/server/HonoChatServer.js";
import {ChatUseCase} from "../../../src/application/usecase/ChatUseCase.js";
import {PromptRepository} from "../../../src/domain/port/PromptRepository.js";
import {ChatModelClient} from "../../../src/domain/port/ChatModelClient.js";
import {RateLimiter} from "../../../src/domain/port/RateLimiter.js";
import {PromptType, createPromptType} from "../../../src/domain/model/PromptType.js";
class StaticPromptRepository implements PromptRepository{
    private readonly _prompts: Record<string, string>;
    private readonly _types: PromptType[];
    constructor(prompts: Record<string, string>){
        this._prompts=prompts;
        this._types=Object.keys(prompts).map(createPromptType);
    }
    findByType(type: PromptType): string{
        return (this._prompts[type]!==undefined&&this._prompts[type]!==null?this._prompts[type]:"");
    }
    findAllTypes(): readonly PromptType[]{
        return this._types;
    }
}
class NoOpChatModelClient implements ChatModelClient{
    async complete(): Promise<string>{
        return "";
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
    const promptRepository=new StaticPromptRepository({casual: "Casual prompt", formal: "Formal prompt"});
    const chatModelClient=new NoOpChatModelClient();
    const rateLimiter=new AllowAllRateLimiter();
    const chatUseCase=new ChatUseCase(promptRepository, chatModelClient, rateLimiter);
    return new HonoChatServer(chatUseCase, "test-token");
}
describe("PromptRouteController", function() {
    it("returns prompt types for authorized requests", async function() {
        const server=createServer();
        const response=await server.fetch(new Request("http://localhost/api/prompts", {
            headers: {"X-API-Token": "test-token"},
        }));
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual(["casual", "formal"]);
    });
    it("rejects unauthorized requests", async function() {
        const server=createServer();
        const response=await server.fetch(new Request("http://localhost/api/prompts"));
        expect(response.status).toBe(401);
    });
});
