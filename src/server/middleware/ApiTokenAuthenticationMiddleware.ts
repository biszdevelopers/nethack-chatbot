import {MiddlewareHandler} from "hono";
import {AuthenticationException} from "../../domain/exception/AuthenticationException.js";
export class ApiTokenAuthenticationMiddleware{
    createMiddleware(expectedToken: string): MiddlewareHandler{
        return async function(c, next) {
            const token=c.req.header("X-API-Token");
            if(token!==expectedToken){
                throw new AuthenticationException("Missing or invalid X-API-Token header.");
            }
            await next();
        };
    }
}
