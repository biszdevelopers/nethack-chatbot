export class ChatResponseDto{
    private readonly _reply: string;
    constructor(reply: string){
        this._reply=reply;
    }
    get reply(): string{
        return this._reply;
    }
}
