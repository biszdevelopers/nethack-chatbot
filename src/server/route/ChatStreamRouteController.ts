import {Hono} from "hono";
import {streamSSE} from "hono/streaming";
import {ChatUseCase} from "../../application/usecase/ChatUseCase.js";
import {ChatRequestDto} from "../../application/dto/ChatRequestDto.js";
import {chatRequestSchema, ChatRequestSchemaType} from "../../application/validation/ChatRequestSchema.js";
import {ZodValidationMiddleware} from "../middleware/ZodValidationMiddleware.js";
import {createPromptType} from "../../domain/model/PromptType.js";
export class ChatStreamRouteController{
    registerRoutes(app: Hono, chatUseCase: ChatUseCase): void{
        const validationMiddleware=new ZodValidationMiddleware();
        app.post("/api/chat/:promptType/stream", validationMiddleware.createMiddleware(chatRequestSchema), async function(c) {
            const validatedBody=c.get("validatedBody") as ChatRequestSchemaType;
            const promptType=createPromptType(c.req.param("promptType"));
            const requestDto=new ChatRequestDto(validatedBody);
            const stream=chatUseCase.processMessageStream(requestDto, promptType);
            return streamSSE(c, async function(sseStream) {
                for await(const token of stream){
                    await sseStream.writeSSE({event: "message", data: token});
                }
            });
        });
    }
}
