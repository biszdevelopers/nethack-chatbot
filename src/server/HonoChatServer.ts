import {Hono} from 'hono';
import {ChatUseCase} from '../application/usecase/ChatUseCase.js';
import {ApiTokenAuthenticationMiddleware} from './middleware/ApiTokenAuthenticationMiddleware.js';
import {GlobalErrorHandlingMiddleware} from './middleware/GlobalErrorHandlingMiddleware.js';
import {PromptRouteController} from './route/PromptRouteController.js';
import {ChatRouteController} from './route/ChatRouteController.js';
import {ChatStreamRouteController} from './route/ChatStreamRouteController.js';
export class HonoChatServer{
    private readonly _app: Hono;
    constructor(chatUseCase: ChatUseCase, apiToken: string){
        this._app=new Hono();
        this._app.use(new ApiTokenAuthenticationMiddleware().createMiddleware(apiToken));
        new PromptRouteController().registerRoutes(this._app, chatUseCase);
        new ChatRouteController().registerRoutes(this._app, chatUseCase);
        new ChatStreamRouteController().registerRoutes(this._app, chatUseCase);
        this._app.onError(new GlobalErrorHandlingMiddleware().createMiddleware());
    }
    fetch(request: Request): Response | Promise<Response>{
        return this._app.fetch(request);
    }
}
