import {TeamsActivity} from '../model/TeamsActivity.js';
import {TeamsActivityResponse} from '../model/TeamsActivityResponse.js';
import {TeamsActivityTypes} from '../model/TeamsActivityTypes.js';
export abstract class TeamsActivityHandler{
    onMessage(_activity: TeamsActivity): Promise<TeamsActivityResponse> | TeamsActivityResponse{
        return TeamsActivityResponse.noContent();
    }
    onInvoke(_activity: TeamsActivity): Promise<TeamsActivityResponse> | TeamsActivityResponse{
        return TeamsActivityResponse.noContent();
    }
    onConversationUpdate(_activity: TeamsActivity): Promise<TeamsActivityResponse> | TeamsActivityResponse{
        return TeamsActivityResponse.noContent();
    }
    onTyping(_activity: TeamsActivity): Promise<TeamsActivityResponse> | TeamsActivityResponse{
        return TeamsActivityResponse.noContent();
    }
    async dispatch(activity: TeamsActivity): Promise<TeamsActivityResponse>{
        if(activity.type===TeamsActivityTypes.message){
            return this.onMessage(activity);
        }
        else if(activity.type===TeamsActivityTypes.invoke){
            return this.onInvoke(activity);
        }
        else if(activity.type===TeamsActivityTypes.conversationUpdate){
            return this.onConversationUpdate(activity);
        }
        else if(activity.type===TeamsActivityTypes.typing){
            return this.onTyping(activity);
        }
        return TeamsActivityResponse.noContent();
    }
}
