import {AiConfiguration} from "./AiConfiguration.js";
import {ChatbotConfiguration} from "./ChatbotConfiguration.js";
import {RateLimitConfiguration} from "./RateLimitConfiguration.js";
export class EnvironmentConfigurationLoader{
    static load(processEnv: NodeJS.ProcessEnv): ChatbotConfiguration{
        return new ChatbotConfiguration({
            aiConfiguration: new AiConfiguration({
                apiKey: (processEnv.OPENAI_API_KEY!==undefined&&processEnv.OPENAI_API_KEY!==null?processEnv.OPENAI_API_KEY:""),
                model: (processEnv.OPENAI_MODEL!==undefined&&processEnv.OPENAI_MODEL!==null?processEnv.OPENAI_MODEL:"deepseek-v4-flash"),
                baseUrl: (processEnv.OPENAI_URL!==undefined&&processEnv.OPENAI_URL!==null?processEnv.OPENAI_URL:"https://api.deepseek.com"),
            }),
            rateLimitConfiguration: RateLimitConfiguration.fromEnvironment(processEnv),
            apiTokens: EnvironmentConfigurationLoader.parseTokens(processEnv.CHAT_API_TOKEN),
        });
    }
    static parseTokens(value: string | undefined): readonly string[]{
        if(value===undefined||value===null||value.trim()===""){
            return [];
        }
        return value.split(",").map(function(t){return t.trim();}).filter(function(t){return t.length>0;});
    }
}
