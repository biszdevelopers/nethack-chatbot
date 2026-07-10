import {TeamsActivityHandler} from "./TeamsActivityHandler.js";
import {TeamsActivity} from "../model/TeamsActivity.js";
import {TeamsActivityResponse} from "../model/TeamsActivityResponse.js";
import {ChatUseCase} from "../../application/usecase/ChatUseCase.js";
import {ChatRequestDto} from "../../application/dto/ChatRequestDto.js";
import {createPromptType} from "../../domain/model/PromptType.js";
export class NethackChatbotTeamsActivityHandler extends TeamsActivityHandler{
    private readonly _chatUseCase: ChatUseCase;
    private readonly _defaultPromptType: string;
    constructor(chatUseCase: ChatUseCase, defaultPromptType: string){
        super();
        this._chatUseCase=chatUseCase;
        this._defaultPromptType=defaultPromptType;
    }
    async onMessage(activity: TeamsActivity): Promise<TeamsActivityResponse>{
        const text=activity.text;
        if(text===undefined){
            return TeamsActivityResponse.noContent();
        }
        const userId=(function(__v){return __v!==undefined&&__v!==null?__v:"teams-user";})((function(__o){return __o!==undefined&&__o!==null?__o.id:undefined;})(activity.from));
        const requestDto=new ChatRequestDto({userId:userId, message: text});
        const response=await this._chatUseCase.processMessage(requestDto, createPromptType(this._defaultPromptType));
        const replyActivity=new TeamsActivity({
            type: "message",
            text: response.reply,
            conversation: activity.conversation,
            from: activity.recipient,
            recipient: activity.from,
        });
        return TeamsActivityResponse.ok(replyActivity);
    }
}
