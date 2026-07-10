import {TeamsActivityHandler} from "../handler/TeamsActivityHandler.js";
import {TeamsActivity} from "../model/TeamsActivity.js";
import {TeamsActivityResponse} from "../model/TeamsActivityResponse.js";
export class IncomingWebhookTeamsAdapter{
    private readonly _handler: TeamsActivityHandler;
    private readonly _replyWebhookUrl: string | undefined;
    constructor(handler: TeamsActivityHandler, replyWebhookUrl?: string | undefined){
        this._handler=handler;
        this._replyWebhookUrl=replyWebhookUrl;
    }
    async handleWebhook(payload: unknown): Promise<TeamsActivityResponse>{
        const activity=this.buildActivity(payload);
        const response=await this._handler.dispatch(activity);
        if(this._replyWebhookUrl!==undefined && response.activity!==undefined){
            try{
                await fetch(this._replyWebhookUrl, {
                    method: "POST",
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify(response.activity),
                });
            }
            catch(error){
                void error;
            }
        }
        return response;
    }
    private buildActivity(payload: unknown): TeamsActivity{
        if(this.isMessagePayload(payload)){
            return TeamsActivity.fromJson(payload);
        }
        return new TeamsActivity({
            type: "message",
            text: typeof payload==="string" ? payload : JSON.stringify(payload),
        });
    }
    private isMessagePayload(payload: unknown): payload is Record<string, unknown>{
        if(!this.isRecord(payload)){
            return false;
        }
        return typeof payload.text==="string" && this.isRecord(payload.from);
    }
    private isRecord(value: unknown): value is Record<string, unknown>{
        return typeof value==="object" && value!==null && !Array.isArray(value);
    }
}
