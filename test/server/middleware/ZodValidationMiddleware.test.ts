import {describe, expect, it} from "vitest";
import {Hono} from "hono";
import {z} from "zod";
import {ZodValidationMiddleware} from "../../../src/server/middleware/ZodValidationMiddleware.js";
import {ValidationException} from "../../../src/domain/exception/ValidationException.js";
const testSchema=z.object({
    userId: z.string().min(1, "userId is required"),
    message: z.string().min(1, "message is required"),
});
function createTestApp(): Hono{
    const app=new Hono();
    const middleware=new ZodValidationMiddleware();
    app.post("/test", middleware.createMiddleware(testSchema), function(c) {
        const body=c.get("validatedBody");
        return c.json(body);
    });
    app.onError(function(err, c) {
        if(err instanceof ValidationException){
            return c.json({message: err.message}, 400);
        }
        return c.json({message: "internal server error"}, 500);
    });
    return app;
}
describe("ZodValidationMiddleware", function() {
    it("sets validatedBody and continues for valid input", async function() {
        const app=createTestApp();
        const response=await app.request("/test", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({userId: "user-1", message: "hello"}),
        });
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({userId: "user-1", message: "hello"});
    });
    it("throws ValidationException with the first Zod error message for invalid input", async function() {
        const app=createTestApp();
        const response=await app.request("/test", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({userId: "", message: ""}),
        });
        expect(response.status).toBe(400);
        const json=await response.json();
        expect(json.message).toBe("userId is required");
    });
    it("throws ValidationException for malformed JSON", async function() {
        const app=createTestApp();
        const response=await app.request("/test", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: "not-json",
        });
        expect(response.status).toBe(400);
    });
});
