import {Hono} from "hono";
import {ChatUseCase} from "../../application/usecase/ChatUseCase.js";
import {ChatRequestDto} from "../../application/dto/ChatRequestDto.js";
import {chatRequestSchema, ChatRequestSchemaType} from "../../application/validation/ChatRequestSchema.js";
import {ZodValidationMiddleware} from "../middleware/ZodValidationMiddleware.js";
import {createPromptType} from "../../domain/model/PromptType.js";
export class ChatRouteController{
    registerRoutes(app: Hono, chatUseCase: ChatUseCase): void{
        const validationMiddleware=new ZodValidationMiddleware();
        app.post("/api/chat/:promptType", validationMiddleware.createMiddleware(chatRequestSchema), async function(c) {
            const validatedBody=c.get("validatedBody") as ChatRequestSchemaType;
            const promptType=createPromptType(c.req.param("promptType"));
            const requestDto=new ChatRequestDto(validatedBody);
            const response=await chatUseCase.processMessage(requestDto, promptType);
            return c.json({reply: response.reply});
        });
    }
}
