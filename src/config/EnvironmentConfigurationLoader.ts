import {AiConfiguration} from './AiConfiguration.js';
import {ChatbotConfiguration} from './ChatbotConfiguration.js';
import {RateLimitConfiguration} from './RateLimitConfiguration.js';
export class EnvironmentConfigurationLoader{
    static load(processEnv: NodeJS.ProcessEnv): ChatbotConfiguration{
        return new ChatbotConfiguration({
            aiConfiguration: new AiConfiguration({
                apiKey: processEnv.OPENAI_API_KEY ?? '',
                model: processEnv.OPENAI_MODEL ?? 'deepseek-v4-flash',
                baseUrl: processEnv.OPENAI_URL ?? 'https://api.deepseek.com',
            }),
            rateLimitConfiguration: RateLimitConfiguration.fromEnvironment(processEnv),
            apiToken: processEnv.CHAT_API_TOKEN ?? '',
        });
    }
}
