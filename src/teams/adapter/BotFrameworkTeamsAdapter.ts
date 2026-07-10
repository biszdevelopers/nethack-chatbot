import {jwtVerify, createRemoteJWKSet, decodeJwt, JWTPayload} from "jose";
import {TeamsActivityHandler} from "../handler/TeamsActivityHandler.js";
import {TeamsActivity} from "../model/TeamsActivity.js";
import {TeamsActivityResponse} from "../model/TeamsActivityResponse.js";
import {ValidationException} from "../../domain/exception/ValidationException.js";
export class BotFrameworkTeamsAdapter{
    private readonly _handler: TeamsActivityHandler;
    private readonly _appId: string;
    private readonly _appPassword: string | undefined;
    private readonly _jwksUrl="https://login.botframework.com/v1/.well-known/openkeys";
    constructor(handler: TeamsActivityHandler, appId: string, appPassword?: string | undefined){
        this._handler=handler;
        this._appId=appId;
        this._appPassword=appPassword;
    }
    async processActivity(request: Request): Promise<Response>{
        const authorizationHeader=request.headers.get("Authorization");
        if(authorizationHeader===null){
            return new Response("Unauthorized: missing Authorization header", {status: 401});
        }
        const token=this.extractBearerToken(authorizationHeader);
        if(token===undefined){
            return new Response("Unauthorized: missing Bearer token", {status: 401});
        }
        const validationResult=await this.validateToken(token);
        if(validationResult!==undefined){
            return validationResult;
        }
        let body: unknown;
        try{
            body=await request.json();
        }
        catch{
            return new Response("Bad Request: invalid JSON body", {status: 400});
        }
        let activity: TeamsActivity;
        try{
            activity=TeamsActivity.fromJson(body);
        }
        catch(error){
            if(error instanceof ValidationException){
                return new Response(error.detailMessage, {status: 400});
            }
            return new Response("Bad Request: invalid activity", {status: 400});
        }
        const response=await this._handler.dispatch(activity);
        return this.toHttpResponse(response);
    }
    private extractBearerToken(header: string): string | undefined{
        const parts=header.split(" ");
        if(parts.length!==2 || parts[0]!=="Bearer"){
            return undefined;
        }
        return parts[1];
    }
    private async validateToken(token: string): Promise<Response | undefined>{
        const decodedPayload=decodeJwt(token);
        if(!this.isValidIssuer(decodedPayload) || !this.isValidAudience(decodedPayload)){
            return new Response("Forbidden: invalid issuer or audience", {status: 403});
        }
        try{
            const jwks=createRemoteJWKSet(new URL(this._jwksUrl));
            await jwtVerify(token, jwks);
        }
        catch{
            return new Response("Unauthorized: invalid token signature", {status: 401});
        }
        return undefined;
    }
    private isValidIssuer(payload: JWTPayload): boolean{
        const issuer=payload.iss;
        return typeof issuer==="string" && issuer.includes("https://api.botframework.com");
    }
    private isValidAudience(payload: JWTPayload): boolean{
        const audience=payload.aud;
        if(typeof audience==="string"){
            return audience===this._appId;
        }
        if(Array.isArray(audience)){
            return audience.includes(this._appId);
        }
        return false;
    }
    private toHttpResponse(response: TeamsActivityResponse): Response{
        if(response.activity===undefined){
            return new Response(null, {status: response.status});
        }
        return new Response(JSON.stringify(response.activity), {
            status: response.status,
            headers: {"Content-Type": "application/json"},
        });
    }
}
