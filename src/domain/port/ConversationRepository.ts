import {ChatMessage} from "../model/ChatMessage.js";
export interface ConversationRepository{
    append(userId: string, message: ChatMessage): void;
    getHistory(userId: string): readonly ChatMessage[];
    clear(userId: string): void;
}
