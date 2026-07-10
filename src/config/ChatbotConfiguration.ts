import {AiConfiguration} from "./AiConfiguration.js";
import {RateLimitConfiguration} from "./RateLimitConfiguration.js";
export class ChatbotConfiguration{
    readonly aiConfiguration: AiConfiguration;
    readonly rateLimitConfiguration: RateLimitConfiguration;
    readonly apiToken: string;
    constructor(configuration: {aiConfiguration: AiConfiguration; rateLimitConfiguration: RateLimitConfiguration; apiToken: string}){
        this.aiConfiguration=configuration.aiConfiguration;
        this.rateLimitConfiguration=configuration.rateLimitConfiguration;
        this.apiToken=configuration.apiToken;
    }
    static createDefault(): ChatbotConfiguration{
        return new ChatbotConfiguration({
            aiConfiguration: AiConfiguration.createDefault(),
            rateLimitConfiguration: RateLimitConfiguration.createDefault(),
            apiToken: "",
        });
    }
}
