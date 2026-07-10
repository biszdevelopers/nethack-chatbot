import {TeamsChannelAccount} from "./TeamsChannelAccount.js";
import {TeamsConversationAccount} from "./TeamsConversationAccount.js";
import {ValidationException} from "../../domain/exception/ValidationException.js";
export class TeamsActivity{
    private readonly _type: string;
    private readonly _id: string | undefined;
    private readonly _timestamp: string | undefined;
    private readonly _channelId: string | undefined;
    private readonly _from: TeamsChannelAccount | undefined;
    private readonly _conversation: TeamsConversationAccount | undefined;
    private readonly _recipient: TeamsChannelAccount | undefined;
    private readonly _text: string | undefined;
    private readonly _value: unknown | undefined;
    constructor(input: {
        type: string;
        id?: string | undefined;
        timestamp?: string | undefined;
        channelId?: string | undefined;
        from?: TeamsChannelAccount | undefined;
        conversation?: TeamsConversationAccount | undefined;
        recipient?: TeamsChannelAccount | undefined;
        text?: string | undefined;
        value?: unknown | undefined;
    }){
        this._type=input.type;
        this._id=input.id;
        this._timestamp=input.timestamp;
        this._channelId=input.channelId;
        this._from=input.from;
        this._conversation=input.conversation;
        this._recipient=input.recipient;
        this._text=input.text;
        this._value=input.value;
    }
    get type(): string{
        return this._type;
    }
    get id(): string | undefined{
        return this._id;
    }
    get timestamp(): string | undefined{
        return this._timestamp;
    }
    get channelId(): string | undefined{
        return this._channelId;
    }
    get from(): TeamsChannelAccount | undefined{
        return this._from;
    }
    get conversation(): TeamsConversationAccount | undefined{
        return this._conversation;
    }
    get recipient(): TeamsChannelAccount | undefined{
        return this._recipient;
    }
    get text(): string | undefined{
        return this._text;
    }
    get value(): unknown | undefined{
        return this._value;
    }
    toJSON(): Record<string, unknown>{
        const result: Record<string, unknown>={
            type: this._type,
        };
        if(this._id!==undefined){
            result.id=this._id;
        }
        if(this._timestamp!==undefined){
            result.timestamp=this._timestamp;
        }
        if(this._channelId!==undefined){
            result.channelId=this._channelId;
        }
        if(this._from!==undefined){
            result.from=this._from.toJSON();
        }
        if(this._conversation!==undefined){
            result.conversation=this._conversation.toJSON();
        }
        if(this._recipient!==undefined){
            result.recipient=this._recipient.toJSON();
        }
        if(this._text!==undefined){
            result.text=this._text;
        }
        if(this._value!==undefined){
            result.value=this._value;
        }
        return result;
    }
    static fromJson(json: unknown): TeamsActivity{
        if(!TeamsActivity.isRecord(json)){
            throw new ValidationException("TeamsActivity JSON must be an object");
        }
        const type=json.type;
        if(typeof type!=="string"){
            throw new ValidationException("TeamsActivity type must be a string");
        }
        return new TeamsActivity({
            type:type,
            id: TeamsActivity.readOptionalString(json, "id"),
            timestamp: TeamsActivity.readOptionalString(json, "timestamp"),
            channelId: TeamsActivity.readOptionalString(json, "channelId"),
            from: TeamsActivity.parseChannelAccount(json.from),
            conversation: TeamsActivity.parseConversationAccount(json.conversation),
            recipient: TeamsActivity.parseChannelAccount(json.recipient),
            text: TeamsActivity.readOptionalString(json, "text"),
            value: json.value,
        });
    }
    private static isRecord(value: unknown): value is Record<string, unknown>{
        return typeof value==="object" && value!==null && !Array.isArray(value);
    }
    private static readOptionalString(record: Record<string, unknown>, key: string): string | undefined{
        const value=record[key];
        if(value===undefined){
            return undefined;
        }
        if(typeof value!=="string"){
            throw new ValidationException(`TeamsActivity ${key} must be a string`);
        }
        return value;
    }
    private static parseChannelAccount(value: unknown): TeamsChannelAccount | undefined{
        if(value===undefined || value===null){
            return undefined;
        }
        if(!TeamsActivity.isRecord(value)){
            throw new ValidationException("TeamsActivity channel account must be an object");
        }
        const id=value.id;
        const name=value.name;
        if(typeof id!=="string" || typeof name!=="string"){
            throw new ValidationException("TeamsActivity channel account id and name must be strings");
        }
        return new TeamsChannelAccount({id:id, name:name});
    }
    private static parseConversationAccount(value: unknown): TeamsConversationAccount | undefined{
        if(value===undefined || value===null){
            return undefined;
        }
        if(!TeamsActivity.isRecord(value)){
            throw new ValidationException("TeamsActivity conversation account must be an object");
        }
        const id=value.id;
        const name=value.name;
        const isGroup=value.isGroup;
        if(typeof id!=="string" || typeof name!=="string" || typeof isGroup!=="boolean"){
            throw new ValidationException("TeamsActivity conversation account id and name must be strings and isGroup must be a boolean");
        }
        return new TeamsConversationAccount({id:id, name:name, isGroup:isGroup});
    }
}
