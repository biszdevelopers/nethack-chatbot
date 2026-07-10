import {ChatMessage} from "../model/ChatMessage.js";
export interface ChatModelClient{
    complete(messages: readonly ChatMessage[]): Promise<string>;
    completeStream(messages: readonly ChatMessage[]): AsyncIterable<string>;
}
