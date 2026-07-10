import {Hono} from 'hono';
import {ChatUseCase} from '../application/usecase/ChatUseCase.js';
import {ApiTokenAuthenticationMiddleware} from './middleware/ApiTokenAuthenticationMiddleware.js';
import {GlobalErrorHandlingMiddleware} from './middleware/GlobalErrorHandlingMiddleware.js';
export class HonoChatServer{
    private readonly _app: Hono;
    constructor(chatUseCase: ChatUseCase, apiToken: string){
        this._app=new Hono();
        this._app.use(new ApiTokenAuthenticationMiddleware().createMiddleware(apiToken));
        this._app.onError(new GlobalErrorHandlingMiddleware().createMiddleware());
    }
    fetch(request: Request): Response | Promise<Response>{
        return this._app.fetch(request);
    }
}
