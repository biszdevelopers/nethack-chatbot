import {describe, expect, it, vi} from "vitest";
import {mkdtemp, writeFile, rm} from "fs/promises";
import {join} from "path";
import {tmpdir} from "os";
import {NethackChatbotBuilder} from "../../src/library/NethackChatbotBuilder.js";
import {AiConfiguration} from "../../src/config/AiConfiguration.js";
import {RateLimitConfiguration} from "../../src/config/RateLimitConfiguration.js";
import {RateLimitExceededException} from "../../src/domain/exception/RateLimitExceededException.js";
async function createTemporaryPromptDirectory(promptName: string): Promise<string>{
    const directoryPath=await mkdtemp(join(tmpdir(), "prompts-"));
    await writeFile(join(directoryPath, `${promptName}.md`), "You are a NetHack assistant.");
    return directoryPath;
}
describe("NethackChatbotBuilder", function() {
    it("builds a chatbot that lists loaded prompts", async function() {
        const directoryPath=await createTemporaryPromptDirectory("nethack");
        try{
            const chatbot=await NethackChatbotBuilder.create()
                .withPromptsDirectory(directoryPath)
                .build();
            expect(chatbot.listPrompts()).toEqual(["nethack"]);
        }
        finally{
            await rm(directoryPath, {recursive: true, force: true});
        }
    });
    it("builds a chatbot that chats through the configured AI client", async function() {
        const directoryPath=await createTemporaryPromptDirectory("nethack");
        const originalFetch=globalThis.fetch;
        globalThis.fetch=vi.fn(async function() { return new Response(JSON.stringify({choices: [{message: {content: "Built reply"}}]}), {status: 200, headers: {"Content-Type": "application/json"}}); });
        try{
            const chatbot=await NethackChatbotBuilder.create()
                .withPromptsDirectory(directoryPath)
                .withAiConfiguration(new AiConfiguration({apiKey: "test-key", model: "openai-test", baseUrl: "http://localhost"}))
                .build();
            const response=await chatbot.chat({userId: "user-1", message: "hi"}, "nethack");
            expect(response.reply).toBe("Built reply");
            expect(globalThis.fetch).toHaveBeenCalledTimes(1);
        }
        finally{
            globalThis.fetch=originalFetch;
            await rm(directoryPath, {recursive: true, force: true});
        }
    });
    it("applies the configured rate limit", async function() {
        const directoryPath=await createTemporaryPromptDirectory("nethack");
        try{
            const chatbot=await NethackChatbotBuilder.create()
                .withPromptsDirectory(directoryPath)
                .withAiConfiguration(new AiConfiguration({apiKey: "test-key", model: "openai-test", baseUrl: "http://localhost"}))
                .withRateLimitConfiguration(new RateLimitConfiguration({capacity: 0, refillTokens: 0, refillSeconds: 60}))
                .build();
            await expect(chatbot.chat({userId: "user-1", message: "hi"}, "nethack")).rejects.toThrow(RateLimitExceededException);
        }
        finally{
            await rm(directoryPath, {recursive: true, force: true});
        }
    });
    it("accepts an API token without affecting the built chatbot", async function() {
        const directoryPath=await createTemporaryPromptDirectory("nethack");
        try{
            const chatbot=await NethackChatbotBuilder.create()
                .withApiToken("secret-token")
                .withPromptsDirectory(directoryPath)
                .build();
            expect(chatbot.listPrompts()).toEqual(["nethack"]);
        }
        finally{
            await rm(directoryPath, {recursive: true, force: true});
        }
    });
});
