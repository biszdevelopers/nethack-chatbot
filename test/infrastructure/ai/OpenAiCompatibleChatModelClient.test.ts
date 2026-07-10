import {describe, expect, it, vi, beforeEach, afterEach} from "vitest";
import {OpenAiCompatibleChatModelClient} from "../../../src/infrastructure/ai/OpenAiCompatibleChatModelClient.js";
import {AiConfiguration} from "../../../src/config/AiConfiguration.js";
import {ChatMessage} from "../../../src/domain/model/ChatMessage.js";
import {ChatRoleValues} from "../../../src/domain/model/ChatRole.js";
describe("OpenAiCompatibleChatModelClient", function() {
    let fetchMock: ReturnType<typeof vi.fn>;
    let originalFetch: typeof fetch;
    beforeEach(function() {
        fetchMock=vi.fn();
        originalFetch=globalThis.fetch;
        globalThis.fetch=fetchMock as unknown as typeof fetch;
    });
    afterEach(function() {
        globalThis.fetch=originalFetch;
    });
    it("returns completion content", async function() {
        fetchMock.mockResolvedValue({
            json: vi.fn().mockResolvedValue({
                choices: [{message: {content: "Hello"}}],
            }),
        });
        const client=new OpenAiCompatibleChatModelClient(new AiConfiguration({apiKey:"key", model:"model", baseUrl:"https://api.example.com"}));
        const result=await client.complete([new ChatMessage(ChatRoleValues.user, "Hi")]);
        expect(result).toBe("Hello");
        expect(fetchMock).toHaveBeenCalledWith("https://api.example.com/chat/completions", expect.objectContaining({
            method: "POST",
            headers: expect.objectContaining({
                "Authorization": "Bearer key",
                "Content-Type": "application/json",
            }),
            body: expect.stringContaining("\"model\":\"model\""),
        }));
    });
    it("returns fallback when no choice", async function() {
        fetchMock.mockResolvedValue({
            json: vi.fn().mockResolvedValue({choices: []}),
        });
        const client=new OpenAiCompatibleChatModelClient(new AiConfiguration({apiKey:"key", model:"model", baseUrl:"https://api.example.com"}));
        const result=await client.complete([new ChatMessage(ChatRoleValues.user, "Hi")]);
        expect(result).toBe("Sorry, I couldn't generate a response.");
    });
    it("streams tokens", async function() {
        const chunks=[
            "data: {\"choices\":[{\"delta\":{\"content\":\"Hello\"}}]}\n\ndata: {\"choices\":[{\"delta\":{\"content\":\" ",
            "world\"}}]}\n\ndata: [DONE]\n\n",
        ];
        fetchMock.mockResolvedValue({
            body: new ReadableStream<Uint8Array>({
                start(controller){
                    for(const chunk of chunks){
                        controller.enqueue(new TextEncoder().encode(chunk));
                    }
                    controller.close();
                },
            }),
        });
        const client=new OpenAiCompatibleChatModelClient(new AiConfiguration({apiKey:"key", model:"model", baseUrl:"https://api.example.com"}));
        const tokens: string[]=[];
        for await(const token of client.completeStream([new ChatMessage(ChatRoleValues.user, "Hi")])){
            tokens.push(token);
        }
        expect(tokens).toEqual(["Hello", " world"]);
        expect(fetchMock).toHaveBeenCalledWith("https://api.example.com/chat/completions", expect.objectContaining({
            method: "POST",
            body: expect.stringContaining("\"stream\":true"),
        }));
    });
});
