import {describe, expect, it, beforeEach, afterEach} from "vitest";
import {IncomingWebhookTeamsAdapter} from "../../../src/teams/adapter/IncomingWebhookTeamsAdapter.js";
import {TeamsActivityHandler} from "../../../src/teams/handler/TeamsActivityHandler.js";
import {TeamsActivity} from "../../../src/teams/model/TeamsActivity.js";
import {TeamsActivityResponse} from "../../../src/teams/model/TeamsActivityResponse.js";
class EchoTeamsActivityHandler extends TeamsActivityHandler{
    async onMessage(activity: TeamsActivity): Promise<TeamsActivityResponse>{
        return TeamsActivityResponse.ok(new TeamsActivity({
            type: "message",
            text: `echo:${activity.text}`,
        }));
    }
}
let originalFetch: typeof fetch;
function setupFetchMock(responseStatus: number): void{
    originalFetch=globalThis.fetch;
    globalThis.fetch=async function():Promise<Response> {
        return new Response(null, {status: responseStatus});
    };
}
function restoreFetchMock(): void{
    globalThis.fetch=originalFetch;
}
describe("IncomingWebhookTeamsAdapter", function() {
    beforeEach(function() {
        originalFetch=globalThis.fetch;
    });
    afterEach(function() {
        globalThis.fetch=originalFetch;
    });
    it("wraps non-message payload into a message activity", async function() {
        const adapter=new IncomingWebhookTeamsAdapter(new EchoTeamsActivityHandler());
        const response=await adapter.handleWebhook("hello");
        expect(response.status).toBe(200);
        expect((function(__o){return __o!==undefined&&__o!==null?__o.text:undefined;})(response.activity)).toBe("echo:hello");
    });
    it("uses valid message payload directly", async function() {
        const adapter=new IncomingWebhookTeamsAdapter(new EchoTeamsActivityHandler());
        const response=await adapter.handleWebhook({
            type: "message",
            text: "hi",
            from: {id: "user-1", name: "User One"},
        });
        expect(response.status).toBe(200);
        expect((function(__o){return __o!==undefined&&__o!==null?__o.text:undefined;})(response.activity)).toBe("echo:hi");
    });
    it("posts reply activity to webhook url when configured", async function() {
        setupFetchMock(200);
        let capturedUrl: string | undefined;
        let capturedBody: string | undefined;
        globalThis.fetch=async function(input: RequestInfo | URL, init?: RequestInit):Promise<Response> {
            capturedUrl=typeof input==="string" ? input : input.toString();
            capturedBody=(function(__o){return __o!==undefined&&__o!==null?__o.body:undefined;})(init) as string | undefined;
            return new Response(null, {status: 200});
        };
        const adapter=new IncomingWebhookTeamsAdapter(new EchoTeamsActivityHandler(), "https://example.com/webhook");
        await adapter.handleWebhook("hello");
        expect(capturedUrl).toBe("https://example.com/webhook");
        expect(JSON.parse((capturedBody!==undefined&&capturedBody!==null?capturedBody:"{}"))).toEqual({type: "message", text: "echo:hello"});
        restoreFetchMock();
    });
    it("does not throw when reply webhook fails", async function() {
        setupFetchMock(500);
        globalThis.fetch=async function():Promise<Response> {
            throw new Error("network error");
        };
        const adapter=new IncomingWebhookTeamsAdapter(new EchoTeamsActivityHandler(), "https://example.com/webhook");
        const response=await adapter.handleWebhook("hello");
        expect(response.status).toBe(200);
        restoreFetchMock();
    });
    it("does not post when response has no activity", async function() {
        class NoContentHandler extends TeamsActivityHandler{
            onMessage(): TeamsActivityResponse{
                return TeamsActivityResponse.noContent();
            }
        }
        let fetchCalled=false;
        globalThis.fetch=async function():Promise<Response> {
            fetchCalled=true;
            return new Response(null, {status: 200});
        };
        const adapter=new IncomingWebhookTeamsAdapter(new NoContentHandler(), "https://example.com/webhook");
        const response=await adapter.handleWebhook("hello");
        expect(response.status).toBe(204);
        expect(fetchCalled).toBe(false);
        restoreFetchMock();
    });
});
