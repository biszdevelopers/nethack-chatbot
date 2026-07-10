import {ChatbotException} from "./ChatbotException.js";
export class ValidationException extends ChatbotException{
    constructor(detailMessage: string){
        super(400, detailMessage);
    }
}
