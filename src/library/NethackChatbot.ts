import {ChatUseCase} from "../application/usecase/ChatUseCase.js";
import {ChatRequestDto} from "../application/dto/ChatRequestDto.js";
import {ChatMessage} from "../domain/model/ChatMessage.js";
import {createPromptType} from "../domain/model/PromptType.js";
import {ValidationException} from "../domain/exception/ValidationException.js";
export class NethackChatbot{
    private readonly _chatUseCase: ChatUseCase;
    constructor(chatUseCase: ChatUseCase){
        this._chatUseCase=chatUseCase;
    }
    async chat(request: {userId: string; message: string}, promptType: string): Promise<{reply: string}>{
        this._validateRequest(request);
        const dto=new ChatRequestDto(request);
        const response=await this._chatUseCase.processMessage(dto, createPromptType(promptType));
        return {reply: response.reply};
    }
    chatStream(request: {userId: string; message: string}, promptType: string): AsyncIterable<string>{
        this._validateRequest(request);
        const dto=new ChatRequestDto(request);
        return this._chatUseCase.processMessageStream(dto, createPromptType(promptType));
    }
    async chatDirect(messages: readonly ChatMessage[]): Promise<string>{
        return this._chatUseCase.completeDirect(messages);
    }
    listPrompts(): readonly string[]{
        return this._chatUseCase.listPromptTypes().promptTypes;
    }
    private _validateRequest(request: {userId: string; message: string}): void{
        if(request.userId.trim()===""){
            throw new ValidationException("userId is required");
        }
        if(request.message.trim()===""){
            throw new ValidationException("message is required");
        }
    }
}
