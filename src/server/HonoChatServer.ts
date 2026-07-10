import {Hono} from 'hono';
import {ChatUseCase} from '../application/usecase/ChatUseCase.js';
export class HonoChatServer{
    private readonly _app: Hono;
    constructor(chatUseCase: ChatUseCase, apiToken: string){
        this._app=new Hono();
    }
    fetch(request: Request): Response | Promise<Response>{
        return this._app.fetch(request);
    }
}
