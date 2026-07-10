import {ChatbotException} from './ChatbotException.js';
export class PromptNotFoundException extends ChatbotException{
    constructor(detailMessage: string){
        super(404, detailMessage);
    }
}
