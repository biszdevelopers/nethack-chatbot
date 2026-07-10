import {describe, expect, it} from "vitest";
import {Hono} from "hono";
import {GlobalErrorHandlingMiddleware} from "../../../src/server/middleware/GlobalErrorHandlingMiddleware.js";
import {AuthenticationException} from "../../../src/domain/exception/AuthenticationException.js";
import {ValidationException} from "../../../src/domain/exception/ValidationException.js";
import {PromptNotFoundException} from "../../../src/domain/exception/PromptNotFoundException.js";
import {RateLimitExceededException} from "../../../src/domain/exception/RateLimitExceededException.js";
function createTestApp(): Hono{
    const app=new Hono();
    app.onError(new GlobalErrorHandlingMiddleware().createMiddleware());
    app.get("/authentication", function() {
        throw new AuthenticationException("Invalid token");
    });
    app.get("/validation", function() {
        throw new ValidationException("Invalid input");
    });
    app.get("/not-found", function() {
        throw new PromptNotFoundException("Missing prompt");
    });
    app.get("/rate-limit", function() {
        throw new RateLimitExceededException("Too many requests");
    });
    app.get("/generic", function() {
        throw new Error("Unexpected failure");
    });
    return app;
}
function assertErrorBody(body: Record<string, unknown>, status: number, error: string, message: string): void{
    expect(body.status).toBe(status);
    expect(body.error).toBe(error);
    expect(body.message).toBe(message);
    expect(typeof body.timestamp).toBe("string");
}
describe("GlobalErrorHandlingMiddleware", function() {
    it("returns 401 for AuthenticationException", async function() {
        const response=await createTestApp().request("/authentication");
        expect(response.status).toBe(401);
        assertErrorBody(await response.json(), 401, "Unauthorized", "Invalid token");
    });
    it("returns 400 for ValidationException", async function() {
        const response=await createTestApp().request("/validation");
        expect(response.status).toBe(400);
        assertErrorBody(await response.json(), 400, "Bad Request", "Invalid input");
    });
    it("returns 404 for PromptNotFoundException", async function() {
        const response=await createTestApp().request("/not-found");
        expect(response.status).toBe(404);
        assertErrorBody(await response.json(), 404, "Not Found", "Missing prompt");
    });
    it("returns 429 for RateLimitExceededException", async function() {
        const response=await createTestApp().request("/rate-limit");
        expect(response.status).toBe(429);
        assertErrorBody(await response.json(), 429, "Too Many Requests", "Too many requests");
    });
    it("returns 500 for generic Error", async function() {
        const response=await createTestApp().request("/generic");
        expect(response.status).toBe(500);
        assertErrorBody(await response.json(), 500, "Internal Server Error", "Unexpected failure");
    });
});
