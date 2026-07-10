import {ChatModelClient} from "../../domain/port/ChatModelClient.js";
import {ChatMessage} from "../../domain/model/ChatMessage.js";
import {AiConfiguration} from "../../config/AiConfiguration.js";
import {OpenAiChatCompletionRequest} from "./dto/OpenAiChatCompletionRequest.js";
import {OpenAiChatCompletionResponse} from "./dto/OpenAiChatCompletionResponse.js";
import {parseStreamChunk} from "./mapper/OpenAiStreamChunkParser.js";
const FALLBACK_RESPONSE="Sorry, I couldn't generate a response.";
export class OpenAiCompatibleChatModelClient implements ChatModelClient{
    private readonly _configuration: AiConfiguration;
    constructor(configuration: AiConfiguration){
        this._configuration=configuration;
    }
    async complete(messages: readonly ChatMessage[]): Promise<string>{
        const requestBody=this.buildRequestBody(messages, false);
        const response=await fetch(`${this._configuration.baseUrl}/chat/completions`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${this._configuration.apiKey}`,
            },
            body: JSON.stringify(requestBody),
        });
        const completion=(await response.json()) as OpenAiChatCompletionResponse;
        if(completion.choices===undefined||completion.choices===null){
            return FALLBACK_RESPONSE;
        }
        const firstChoice=completion.choices[0];
        if(firstChoice===undefined||firstChoice.message===undefined){
            return FALLBACK_RESPONSE;
        }
        return (firstChoice.message.content!==undefined&&firstChoice.message.content!==null?firstChoice.message.content:FALLBACK_RESPONSE);
    }
    async *completeStream(messages: readonly ChatMessage[]): AsyncIterable<string>{
        const requestBody=this.buildRequestBody(messages, true);
        const response=await fetch(`${this._configuration.baseUrl}/chat/completions`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${this._configuration.apiKey}`,
            },
            body: JSON.stringify(requestBody),
        });
        if(response.body===null){
            return;
        }
        const reader=response.body.getReader();
        const decoder=new TextDecoder();
        let buffer="";
        try{
            while(true){
                const __destructured=await reader.read();
                const done=__destructured.done;
                const value=__destructured.value;
                if(done){
                    break;
                }
                buffer+=decoder.decode(value, {stream: true});
                const lines=buffer.split("\n");
                buffer=(function(__v){return __v!==undefined&&__v!==null?__v:"";})(lines.pop());
                for(const line of lines){
                    const token=parseStreamChunk(line);
                    if(token!==null){
                        yield token;
                    }
                }
            }
            if(buffer!==""){
                const token=parseStreamChunk(buffer);
                if(token!==null){
                    yield token;
                }
            }
        }
        finally{
            reader.releaseLock();
        }
    }
    private buildRequestBody(messages: readonly ChatMessage[], stream: boolean): OpenAiChatCompletionRequest{
        return {
            model: this._configuration.model,
            messages: messages.map(function(message) { return message.toOpenAiMessage(); }),
            temperature: 0.7,
            stream:stream,
            thinking: {type: "disabled"},
        };
    }
}
