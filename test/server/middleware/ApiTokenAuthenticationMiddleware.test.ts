import {describe, expect, it} from "vitest";
import {Hono} from "hono";
import {ApiTokenAuthenticationMiddleware} from "../../../src/server/middleware/ApiTokenAuthenticationMiddleware.js";
import {AuthenticationException} from "../../../src/domain/exception/AuthenticationException.js";
function createTestApp(expectedToken: string): Hono{
    const app=new Hono();
    const middleware=new ApiTokenAuthenticationMiddleware();
    app.use(middleware.createMiddleware(expectedToken));
    app.get("/test", function(c) { return c.json({ok: true}); });
    app.onError(function(err, c) {
        if(err instanceof AuthenticationException){
            return c.json({message: err.message}, 401);
        }
        return c.json({message: "internal server error"}, 500);
    });
    return app;
}
describe("ApiTokenAuthenticationMiddleware", function() {
    it("allows requests with a valid X-API-Token header", async function() {
        const app=createTestApp("secret-token");
        const response=await app.request("/test", {
            headers: {"X-API-Token": "secret-token"},
        });
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ok: true});
    });
    it("rejects requests with a missing X-API-Token header", async function() {
        const app=createTestApp("secret-token");
        const response=await app.request("/test");
        expect(response.status).toBe(401);
        expect(await response.json()).toEqual({message: "Missing or invalid X-API-Token header."});
    });
    it("rejects requests with an invalid X-API-Token header", async function() {
        const app=createTestApp("secret-token");
        const response=await app.request("/test", {
            headers: {"X-API-Token": "wrong-token"},
        });
        expect(response.status).toBe(401);
        expect(await response.json()).toEqual({message: "Missing or invalid X-API-Token header."});
    });
});
