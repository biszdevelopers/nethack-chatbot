import {describe, expect, it, vi, beforeEach, afterEach} from "vitest";
import {DeepSeekChatModelClient} from "../../../src/infrastructure/ai/DeepSeekChatModelClient.js";
import {ChatMessage} from "../../../src/domain/model/ChatMessage.js";
import {ChatRoleValues} from "../../../src/domain/model/ChatRole.js";
describe("DeepSeekChatModelClient", function() {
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
    it("createDefault configures DeepSeek endpoint", async function() {
        fetchMock.mockResolvedValue({
            json: vi.fn().mockResolvedValue({choices: [{message: {content: "OK"}}]}),
        });
        const client=DeepSeekChatModelClient.createDefault("secret");
        const result=await client.complete([new ChatMessage(ChatRoleValues.user, "Hi")]);
        expect(result).toBe("OK");
        expect(fetchMock).toHaveBeenCalledWith("https://api.deepseek.com/chat/completions", expect.objectContaining({
            headers: expect.objectContaining({"Authorization": "Bearer secret"}),
            body: expect.stringContaining("\"model\":\"deepseek-v4-flash\""),
        }));
    });
    it("uses default configuration when none provided", async function() {
        fetchMock.mockResolvedValue({
            json: vi.fn().mockResolvedValue({choices: [{message: {content: "Default"}}]}),
        });
        const client=new DeepSeekChatModelClient();
        await client.complete([new ChatMessage(ChatRoleValues.user, "Hi")]);
        expect(fetchMock).toHaveBeenCalledWith("https://api.deepseek.com/chat/completions", expect.objectContaining({
            body: expect.stringContaining("\"model\":\"deepseek-v4-flash\""),
        }));
    });
});
