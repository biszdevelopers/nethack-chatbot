import {Context, ErrorHandler} from "hono";
import {ChatbotException} from "../../domain/exception/ChatbotException.js";
export class GlobalErrorHandlingMiddleware{
    createMiddleware(): ErrorHandler{
        return (function(this: GlobalErrorHandlingMiddleware, err: Error, _c: Context) {
            const status=this.resolveStatus(err);
            const reasonPhrase=this.resolveReasonPhrase(status);
            return new Response(JSON.stringify({
                timestamp: new Date().toISOString(),
                status:status,
                error: reasonPhrase,
                message: err.message,
            }), {
                status:status,
                headers: {"Content-Type": "application/json"},
            });
        }).bind(this);
    }
    private resolveStatus(err: Error): number{
        if(err instanceof ChatbotException){
            return err.httpStatusCode;
        }
        return 500;
    }
    private resolveReasonPhrase(status: number): string{
        const phrases: Record<number, string>={
            400: "Bad Request",
            401: "Unauthorized",
            403: "Forbidden",
            404: "Not Found",
            429: "Too Many Requests",
            500: "Internal Server Error",
        };
        return (phrases[status]!==undefined&&phrases[status]!==null?phrases[status]:"Internal Server Error");
    }
}
