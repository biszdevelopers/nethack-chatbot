export class ChatRequestDto{
    private readonly _userId: string;
    private readonly _message: string;
    constructor(input: {userId: string; message: string}){
        this._userId=input.userId;
        this._message=input.message;
    }
    get userId(): string{
        return this._userId;
    }
    get message(): string{
        return this._message;
    }
}
