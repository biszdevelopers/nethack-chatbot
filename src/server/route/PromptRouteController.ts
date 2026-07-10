import {Hono} from "hono";
import {ChatUseCase} from "../../application/usecase/ChatUseCase.js";
export class PromptRouteController{
    registerRoutes(app: Hono, chatUseCase: ChatUseCase): void{
        app.get("/api/prompts", function(c) {
            const response=chatUseCase.listPromptTypes();
            return c.json(response.promptTypes.slice());
        });
    }
}
