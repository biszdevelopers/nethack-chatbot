import {ConversationRepository} from "../../domain/port/ConversationRepository.js";
import {ChatMessage} from "../../domain/model/ChatMessage.js";
export class InMemoryConversationRepository implements ConversationRepository{
    private readonly _conversations: Map<string, ChatMessage[]>;
    private readonly _maxMessages: number;
    constructor(maxMessages?: number){
        this._conversations=new Map();
        this._maxMessages=maxMessages!==undefined&&maxMessages!==null?maxMessages:20;
    }
    append(userId: string, message: ChatMessage): void{
        let history=this._conversations.get(userId);
        if(history===undefined){
            history=[];
            this._conversations.set(userId, history);
        }
        history.push(message);
        while(history.length>this._maxMessages){
            history.shift();
        }
    }
    getHistory(userId: string): readonly ChatMessage[]{
        const history=this._conversations.get(userId);
        return history!==undefined?history:[];
    }
    clear(userId: string): void{
        this._conversations.delete(userId);
    }
}
