import {MiddlewareHandler, ContextVariableMap} from 'hono';
import {ZodSchema} from 'zod';
import {ValidationException} from '../../domain/exception/ValidationException.js';
declare module 'hono'{
    interface ContextVariableMap{
        validatedBody: unknown;
    }
}
export class ZodValidationMiddleware{
    createMiddleware<T>(schema: ZodSchema<T>): MiddlewareHandler{
        return async (c, next)=>{
            let body: unknown;
            try{
                body=await c.req.json();
            }
            catch{
                throw new ValidationException('Invalid JSON body');
            }
            const result=schema.safeParse(body);
            if(!result.success){
                const firstIssue=result.error.issues[0];
                const message=firstIssue===undefined ? 'Validation failed' : firstIssue.message;
                throw new ValidationException(message);
            }
            c.set('validatedBody', result.data);
            await next();
        };
    }
}
