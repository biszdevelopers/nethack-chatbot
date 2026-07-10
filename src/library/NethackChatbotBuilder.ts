import {AiConfiguration} from "../config/AiConfiguration.js";
import {RateLimitConfiguration} from "../config/RateLimitConfiguration.js";
import {EnvironmentConfigurationLoader} from "../config/EnvironmentConfigurationLoader.js";
import {ConversationRepository} from "../domain/port/ConversationRepository.js";
import {ChatUseCase} from "../application/usecase/ChatUseCase.js";
import {FileSystemPromptRepository} from "../infrastructure/persistence/FileSystemPromptRepository.js";
import {TokenBucketRateLimiter} from "../infrastructure/ratelimit/TokenBucketRateLimiter.js";
import {DeepSeekChatModelClient} from "../infrastructure/ai/DeepSeekChatModelClient.js";
import {OpenAiCompatibleChatModelClient} from "../infrastructure/ai/OpenAiCompatibleChatModelClient.js";
import {NethackChatbot} from "./NethackChatbot.js";
export class NethackChatbotBuilder{
    private _aiConfiguration: AiConfiguration;
    private _rateLimitConfiguration: RateLimitConfiguration;
    private _promptsDirectoryPath: string;
    private _conversationRepository: ConversationRepository | undefined;
    private constructor(){
        const defaultConfiguration=EnvironmentConfigurationLoader.load(process.env);
        this._aiConfiguration=defaultConfiguration.aiConfiguration;
        this._rateLimitConfiguration=defaultConfiguration.rateLimitConfiguration;
        this._promptsDirectoryPath="./prompts";
    }
    static create(): NethackChatbotBuilder{
        return new NethackChatbotBuilder();
    }
    withAiConfiguration(aiConfiguration: AiConfiguration): this{
        this._aiConfiguration=aiConfiguration;
        return this;
    }
    withRateLimitConfiguration(rateLimitConfiguration: RateLimitConfiguration): this{
        this._rateLimitConfiguration=rateLimitConfiguration;
        return this;
    }
    withPromptsDirectory(promptsDirectoryPath: string): this{
        this._promptsDirectoryPath=promptsDirectoryPath;
        return this;
    }
    withApiToken(_apiToken: string): this{
        return this;
    }
    withConversationRepository(conversationRepository: ConversationRepository): this{
        this._conversationRepository=conversationRepository;
        return this;
    }
    async build(): Promise<NethackChatbot>{
        const promptRepository=await FileSystemPromptRepository.loadFromDirectory(this._promptsDirectoryPath);
        const rateLimiter=new TokenBucketRateLimiter(this._rateLimitConfiguration);
        const chatModelClient=this._aiConfiguration.model.toLowerCase().startsWith("deepseek")?new DeepSeekChatModelClient(this._aiConfiguration):new OpenAiCompatibleChatModelClient(this._aiConfiguration);
        const chatUseCase=new ChatUseCase(promptRepository, chatModelClient, rateLimiter, this._conversationRepository);
        return new NethackChatbot(chatUseCase);
    }
}
