import {ChatbotException} from "./ChatbotException.js";
export class AuthenticationException extends ChatbotException{
    constructor(detailMessage: string){
        super(401, detailMessage);
    }
}
