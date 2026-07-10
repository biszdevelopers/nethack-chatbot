import {MiddlewareHandler} from "hono";
import {AuthenticationException} from "../../domain/exception/AuthenticationException.js";
export class ApiTokenAuthenticationMiddleware{
    createMiddleware(expectedTokens: string | readonly string[]): MiddlewareHandler{
        const tokens: readonly string[]=typeof expectedTokens==="string"?[expectedTokens]:expectedTokens;
        return async function(c, next) {
            const token=c.req.header("X-API-Token");
            if(token===undefined||token===null||token===""){
                throw new AuthenticationException("Missing or invalid X-API-Token header.");
            }
            let valid=false;
            for(const t of tokens){
                if(t===token){
                    valid=true;
                    break;
                }
            }
            if(!valid){
                throw new AuthenticationException("Missing or invalid X-API-Token header.");
            }
            await next();
        };
    }
}
