import {Hono} from "hono";
import {ChatUseCase} from "../application/usecase/ChatUseCase.js";
import {ApiTokenAuthenticationMiddleware} from "./middleware/ApiTokenAuthenticationMiddleware.js";
import {GlobalErrorHandlingMiddleware} from "./middleware/GlobalErrorHandlingMiddleware.js";
import {PromptRouteController} from "./route/PromptRouteController.js";
import {ChatRouteController} from "./route/ChatRouteController.js";
import {ChatStreamRouteController} from "./route/ChatStreamRouteController.js";
import {TeamsActivityHandler} from "../teams/handler/TeamsActivityHandler.js";
import {BotFrameworkTeamsAdapter} from "../teams/adapter/BotFrameworkTeamsAdapter.js";
import {IncomingWebhookTeamsAdapter} from "../teams/adapter/IncomingWebhookTeamsAdapter.js";
export type TeamsServerConfiguration={
    readonly appId?: string | undefined;
    readonly replyWebhookUrl?: string | undefined;
};
export class HonoChatServer{
    private readonly _app: Hono;
    constructor(chatUseCase: ChatUseCase, apiTokens: string | readonly string[], teamsHandler?: TeamsActivityHandler | undefined, teamsConfiguration?: TeamsServerConfiguration | undefined){
        this._app=new Hono();
        if(teamsHandler!==undefined && teamsConfiguration!==undefined){
            this.registerTeamsRoutes(teamsHandler, teamsConfiguration);
        }
        this._app.use(new ApiTokenAuthenticationMiddleware().createMiddleware(apiTokens));
        new PromptRouteController().registerRoutes(this._app, chatUseCase);
        new ChatRouteController().registerRoutes(this._app, chatUseCase);
        new ChatStreamRouteController().registerRoutes(this._app, chatUseCase);
        this._app.onError(new GlobalErrorHandlingMiddleware().createMiddleware());
    }
    fetch(request: Request): Response | Promise<Response>{
        return this._app.fetch(request);
    }
    private registerTeamsRoutes(teamsHandler: TeamsActivityHandler, teamsConfiguration: TeamsServerConfiguration): void{
        this._app.post("/api/teams/botframework", async function(c) {
            const appId=teamsConfiguration.appId;
            if(appId===undefined){
                return c.json({error: "Teams Bot Framework appId is not configured"}, 500);
            }
            const adapter=new BotFrameworkTeamsAdapter(teamsHandler, appId);
            return adapter.processActivity(c.req.raw);
        });
        this._app.post("/api/teams/webhook", async function(c) {
            const adapter=new IncomingWebhookTeamsAdapter(teamsHandler, teamsConfiguration.replyWebhookUrl);
            const response=await adapter.handleWebhook(await c.req.json());
            return new Response(JSON.stringify(response), {
                status: response.status,
                headers: {"Content-Type": "application/json"},
            });
        });
    }
}
