import {ChatbotException} from './ChatbotException.js';
export class RateLimitExceededException extends ChatbotException{
    constructor(detailMessage: string){
        super(429, detailMessage);
    }
}
