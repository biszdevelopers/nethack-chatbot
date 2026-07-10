export abstract class ChatbotException extends Error{
    readonly httpStatusCode: number;
    readonly detailMessage: string;
    constructor(httpStatusCode: number, detailMessage: string){
        super(detailMessage);
        this.httpStatusCode=httpStatusCode;
        this.detailMessage=detailMessage;
    }
}
