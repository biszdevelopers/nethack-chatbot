import {AiConfiguration} from "../../config/AiConfiguration.js";
import {OpenAiCompatibleChatModelClient} from "./OpenAiCompatibleChatModelClient.js";
export class DeepSeekChatModelClient extends OpenAiCompatibleChatModelClient{
    constructor(configuration?: AiConfiguration){
        super((configuration!==undefined&&configuration!==null?configuration:new AiConfiguration({apiKey:"", model:"deepseek-v4-flash", baseUrl:"https://api.deepseek.com"})));
    }
    static createDefault(apiKey: string): DeepSeekChatModelClient{
        return new DeepSeekChatModelClient(new AiConfiguration({apiKey:apiKey, model:"deepseek-v4-flash", baseUrl:"https://api.deepseek.com"}));
    }
}
