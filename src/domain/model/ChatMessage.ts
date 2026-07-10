import {ChatRole} from './ChatRole.js';
export class ChatMessage{
    private readonly _role: ChatRole;
    private readonly _content: string;
    constructor(role: ChatRole, content: string){
        this._role=role;
        this._content=content;
    }
    get role(): ChatRole{
        return this._role;
    }
    get content(): string{
        return this._content;
    }
    toOpenAiMessage(): {role: string; content: string}{
        return {
            role: this._role,
            content: this._content,
        };
    }
}
