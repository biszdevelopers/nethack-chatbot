/// <reference types="bun" />
import {EnvironmentConfigurationLoader} from "./config/EnvironmentConfigurationLoader.js";
import {FileSystemPromptRepository} from "./infrastructure/persistence/FileSystemPromptRepository.js";
import {InMemoryConversationRepository} from "./infrastructure/persistence/InMemoryConversationRepository.js";
import {TokenBucketRateLimiter} from "./infrastructure/ratelimit/TokenBucketRateLimiter.js";
import {DeepSeekChatModelClient} from "./infrastructure/ai/DeepSeekChatModelClient.js";
import {ChatUseCase} from "./application/usecase/ChatUseCase.js";
import {HonoChatServer} from "./server/HonoChatServer.js";
async function main(): Promise<void>{
    const configuration=EnvironmentConfigurationLoader.load(process.env);
    const promptRepository=await FileSystemPromptRepository.loadFromDirectory("./prompts");
    const rateLimiter=new TokenBucketRateLimiter(configuration.rateLimitConfiguration);
    const chatModelClient=new DeepSeekChatModelClient(configuration.aiConfiguration);
    const conversationRepository=new InMemoryConversationRepository();
    const chatUseCase=new ChatUseCase(promptRepository, chatModelClient, rateLimiter, conversationRepository);
    const server=new HonoChatServer(chatUseCase, configuration.apiTokens);
    const port=parseInt((process.env.PORT!==undefined&&process.env.PORT!==null?process.env.PORT:"3000"));
    console.log(`Starting NetHack chatbot server on port ${port}...`);
    const httpServer=Bun.serve({
        fetch: server.fetch.bind(server),
        port:port,
    });
    console.log(`NetHack chatbot server listening on http://localhost:${httpServer.port}`);
    function shutdown(): void{
        console.log("Shutting down NetHack chatbot server...");
        httpServer.stop();
        process.exit(0);
    }
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
}
main();
