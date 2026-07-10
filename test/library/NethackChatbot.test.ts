import {describe, expect, it} from "vitest";
import {NethackChatbot} from "../../src/library/NethackChatbot.js";
import {ChatUseCase} from "../../src/application/usecase/ChatUseCase.js";
import {PromptRepository} from "../../src/domain/port/PromptRepository.js";
import {ChatModelClient} from "../../src/domain/port/ChatModelClient.js";
import {RateLimiter} from "../../src/domain/port/RateLimiter.js";
import {ChatMessage} from "../../src/domain/model/ChatMessage.js";
import {PromptType, createPromptType} from "../../src/domain/model/PromptType.js";
import {ValidationException} from "../../src/domain/exception/ValidationException.js";
class InMemoryPromptRepository implements PromptRepository{
    private readonly _prompts: Map<PromptType, string>;
    constructor(prompts: Record<string, string>){
        this._prompts=new Map();
        for(const __element of Object.entries(prompts)){
                        const key=__element[0];
            const value=__element[1];
this._prompts.set(createPromptType(key), value);
        }
    }
    findByType(type: PromptType): string{
        const prompt=this._prompts.get(type);
        if(prompt===undefined){
            throw new Error("Prompt not found: "+type);
        }
        return prompt;
    }
    findAllTypes(): readonly PromptType[]{
        return Array.from(this._prompts.keys());
    }
}
class FixedReplyChatModelClient implements ChatModelClient{
    private readonly _reply: string;
    private readonly _streamTokens: readonly string[];
    constructor(reply: string, streamTokens: readonly string[]){
                if(streamTokens===undefined){streamTokens=[];}
        this._reply=reply;
        this._streamTokens=streamTokens;
    }
    async complete(_messages: readonly ChatMessage[]): Promise<string>{
        return this._reply;
    }
    completeStream(_messages: readonly ChatMessage[]): AsyncIterable<string>{
        const tokens=this._streamTokens;
        return {
            async *[Symbol.asyncIterator](): AsyncIterator<string>{
                for(const token of tokens){
                    yield token;
                }
            },
        };
    }
}
class CountingRateLimiter implements RateLimiter{
    private readonly _allowedUserIds: Set<string>;
    private readonly _consumedUserIds: string[];
    constructor(allowedUserIds: readonly string[]){
        this._allowedUserIds=new Set(allowedUserIds);
        this._consumedUserIds=[];
    }
    tryConsume(userId: string): boolean{
        this._consumedUserIds.push(userId);
        return this._allowedUserIds.has(userId);
    }
    get consumedUserIds(): readonly string[]{
        return this._consumedUserIds;
    }
}
describe("NethackChatbot", function() {
    it("returns a reply from chat", async function() {
        const promptRepository=new InMemoryPromptRepository({nethack: "You are a NetHack assistant."});
        const chatModelClient=new FixedReplyChatModelClient("Hello, adventurer!");
        const rateLimiter=new CountingRateLimiter(["user-1"]);
        const chatUseCase=new ChatUseCase(promptRepository, chatModelClient, rateLimiter);
        const chatbot=new NethackChatbot(chatUseCase);
        const response=await chatbot.chat({userId: "user-1", message: "hi"}, "nethack");
        expect(response.reply).toBe("Hello, adventurer!");
        expect(rateLimiter.consumedUserIds).toEqual(["user-1"]);
    });
    it("throws ValidationException when userId is empty", async function() {
        const promptRepository=new InMemoryPromptRepository({nethack: "You are a NetHack assistant."});
        const chatModelClient=new FixedReplyChatModelClient("");
        const rateLimiter=new CountingRateLimiter(["user-1"]);
        const chatUseCase=new ChatUseCase(promptRepository, chatModelClient, rateLimiter);
        const chatbot=new NethackChatbot(chatUseCase);
        await expect(chatbot.chat({userId: "", message: "hi"}, "nethack")).rejects.toThrow(ValidationException);
    });
    it("throws ValidationException when message is empty", async function() {
        const promptRepository=new InMemoryPromptRepository({nethack: "You are a NetHack assistant."});
        const chatModelClient=new FixedReplyChatModelClient("");
        const rateLimiter=new CountingRateLimiter(["user-1"]);
        const chatUseCase=new ChatUseCase(promptRepository, chatModelClient, rateLimiter);
        const chatbot=new NethackChatbot(chatUseCase);
        await expect(chatbot.chat({userId: "user-1", message: ""}, "nethack")).rejects.toThrow(ValidationException);
    });
    it("throws ValidationException when fields contain only whitespace", async function() {
        const promptRepository=new InMemoryPromptRepository({nethack: "You are a NetHack assistant."});
        const chatModelClient=new FixedReplyChatModelClient("");
        const rateLimiter=new CountingRateLimiter(["user-1"]);
        const chatUseCase=new ChatUseCase(promptRepository, chatModelClient, rateLimiter);
        const chatbot=new NethackChatbot(chatUseCase);
        await expect(chatbot.chat({userId: "   ", message: "hi"}, "nethack")).rejects.toThrow(ValidationException);
        await expect(chatbot.chat({userId: "user-1", message: "   "}, "nethack")).rejects.toThrow(ValidationException);
    });
    it("streams tokens from chatStream", async function() {
        const promptRepository=new InMemoryPromptRepository({nethack: "You are a NetHack assistant."});
        const chatModelClient=new FixedReplyChatModelClient("", ["Hello", ", ", "world"]);
        const rateLimiter=new CountingRateLimiter(["user-1"]);
        const chatUseCase=new ChatUseCase(promptRepository, chatModelClient, rateLimiter);
        const chatbot=new NethackChatbot(chatUseCase);
        const tokens: string[]=[];
        for await(const token of chatbot.chatStream({userId: "user-1", message: "hi"}, "nethack")){
            tokens.push(token);
        }
        expect(tokens).toEqual(["Hello", ", ", "world"]);
        expect(rateLimiter.consumedUserIds).toEqual(["user-1"]);
    });
    it("throws ValidationException when chatStream request is invalid", function() {
        const promptRepository=new InMemoryPromptRepository({nethack: "You are a NetHack assistant."});
        const chatModelClient=new FixedReplyChatModelClient("", ["token"]);
        const rateLimiter=new CountingRateLimiter(["user-1"]);
        const chatUseCase=new ChatUseCase(promptRepository, chatModelClient, rateLimiter);
        const chatbot=new NethackChatbot(chatUseCase);
        expect(function() { return chatbot.chatStream({userId: "", message: "hi"}, "nethack"); }).toThrow(ValidationException);
    });
    it("lists all prompt types", function() {
        const promptRepository=new InMemoryPromptRepository({nethack: "NetHack prompt", spoilers: "Spoiler prompt"});
        const chatModelClient=new FixedReplyChatModelClient("");
        const rateLimiter=new CountingRateLimiter([]);
        const chatUseCase=new ChatUseCase(promptRepository, chatModelClient, rateLimiter);
        const chatbot=new NethackChatbot(chatUseCase);
        const promptTypes: readonly string[]=chatbot.listPrompts();
        expect(promptTypes).toEqual([createPromptType("nethack"), createPromptType("spoilers")]);
    });
});
