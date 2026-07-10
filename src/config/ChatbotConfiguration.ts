import {AiConfiguration} from "./AiConfiguration.js";
import {RateLimitConfiguration} from "./RateLimitConfiguration.js";
export class ChatbotConfiguration{
    readonly aiConfiguration: AiConfiguration;
    readonly rateLimitConfiguration: RateLimitConfiguration;
    readonly apiTokens: readonly string[];
    constructor(configuration: {aiConfiguration: AiConfiguration; rateLimitConfiguration: RateLimitConfiguration; apiTokens: readonly string[]}){
        this.aiConfiguration=configuration.aiConfiguration;
        this.rateLimitConfiguration=configuration.rateLimitConfiguration;
        this.apiTokens=configuration.apiTokens;
    }
    static createDefault(): ChatbotConfiguration{
        return new ChatbotConfiguration({
            aiConfiguration: AiConfiguration.createDefault(),
            rateLimitConfiguration: RateLimitConfiguration.createDefault(),
            apiTokens: [],
        });
    }
}
