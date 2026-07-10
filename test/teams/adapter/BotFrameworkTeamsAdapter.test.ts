import {describe, expect, it, beforeEach, afterEach} from "vitest";
import {generateKeyPair, exportJWK, SignJWT, JWTPayload, JWK} from "jose";
import {BotFrameworkTeamsAdapter} from "../../../src/teams/adapter/BotFrameworkTeamsAdapter.js";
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
const appId="test-app-id";
const botFrameworkIssuer="https://api.botframework.com";
const jwksUrl="https://login.botframework.com/v1/.well-known/openkeys";
let originalFetch: typeof fetch;
async function setupFetchMock(jwks: {keys: JWK[]}): Promise<void>{
    originalFetch=globalThis.fetch;
    globalThis.fetch=async function(input: RequestInfo | URL):Promise<Response> {
        const url=typeof input==="string" ? input : input.toString();
        if(url===jwksUrl){
            return new Response(JSON.stringify(jwks), {
                headers: {"Content-Type": "application/json"},
            });
        }
        return originalFetch(input);
    };
}
function restoreFetchMock(): void{
    globalThis.fetch=originalFetch;
}
async function generateJwks(): Promise<{privateKey: CryptoKey; jwks: {keys: JWK[]}}>{
    const {privateKey, publicKey}=await generateKeyPair("RS256");
    const jwk=await exportJWK(publicKey);
    jwk.kid="test-key-id";
    jwk.use="sig";
    jwk.alg="RS256";
    return {privateKey, jwks: {keys: [jwk]}};
}
async function createToken(payload: JWTPayload, privateKey: CryptoKey): Promise<string>{
    return await new SignJWT(payload)
        .setProtectedHeader({alg: "RS256", kid: "test-key-id"})
        .setIssuedAt()
        .setExpirationTime("1h")
        .sign(privateKey);
}
function createRequest(body: unknown, token?: string): Request{
    const headers: Record<string, string>={"Content-Type": "application/json"};
    if(token!==undefined){
        headers.Authorization=`Bearer ${token}`;
    }
    return new Request("http://localhost/api/teams/botframework", {
        method: "POST",
        headers,
        body: JSON.stringify(body),
    });
}
describe("BotFrameworkTeamsAdapter", function() {
    beforeEach(function() {
        originalFetch=globalThis.fetch;
    });
    afterEach(function() {
        globalThis.fetch=originalFetch;
    });
    it("returns 401 when Authorization header is missing", async function() {
        const adapter=new BotFrameworkTeamsAdapter(new EchoTeamsActivityHandler(), appId);
        const response=await adapter.processActivity(createRequest({type: "message", text: "hi"}));
        expect(response.status).toBe(401);
        expect(await response.text()).toBe("Unauthorized: missing Authorization header");
    });
    it("returns 401 when Bearer token is missing", async function() {
        const adapter=new BotFrameworkTeamsAdapter(new EchoTeamsActivityHandler(), appId);
        const request=new Request("http://localhost/api/teams/botframework", {
            method: "POST",
            headers: {"Content-Type": "application/json", Authorization: "Basic secret"},
            body: JSON.stringify({type: "message", text: "hi"}),
        });
        const response=await adapter.processActivity(request);
        expect(response.status).toBe(401);
        expect(await response.text()).toBe("Unauthorized: missing Bearer token");
    });
    it("returns 403 for invalid issuer", async function() {
        const {privateKey, jwks}=await generateJwks();
        await setupFetchMock(jwks);
        const token=await createToken({iss: "https://invalid.com", aud: appId}, privateKey);
        const adapter=new BotFrameworkTeamsAdapter(new EchoTeamsActivityHandler(), appId);
        const response=await adapter.processActivity(createRequest({type: "message", text: "hi"}, token));
        expect(response.status).toBe(403);
        restoreFetchMock();
    });
    it("returns 403 for invalid audience", async function() {
        const {privateKey, jwks}=await generateJwks();
        await setupFetchMock(jwks);
        const token=await createToken({iss: botFrameworkIssuer, aud: "other-app-id"}, privateKey);
        const adapter=new BotFrameworkTeamsAdapter(new EchoTeamsActivityHandler(), appId);
        const response=await adapter.processActivity(createRequest({type: "message", text: "hi"}, token));
        expect(response.status).toBe(403);
        restoreFetchMock();
    });
    it("returns 401 for invalid token signature", async function() {
        const {jwks}=await generateJwks();
        const {privateKey: otherPrivateKey}=await generateJwks();
        await setupFetchMock(jwks);
        const token=await createToken({iss: botFrameworkIssuer, aud: appId}, otherPrivateKey);
        const adapter=new BotFrameworkTeamsAdapter(new EchoTeamsActivityHandler(), appId);
        const response=await adapter.processActivity(createRequest({type: "message", text: "hi"}, token));
        expect(response.status).toBe(401);
        restoreFetchMock();
    });
    it("returns 400 for invalid JSON body", async function() {
        const {privateKey, jwks}=await generateJwks();
        await setupFetchMock(jwks);
        const token=await createToken({iss: botFrameworkIssuer, aud: appId}, privateKey);
        const adapter=new BotFrameworkTeamsAdapter(new EchoTeamsActivityHandler(), appId);
        const request=new Request("http://localhost/api/teams/botframework", {
            method: "POST",
            headers: {"Content-Type": "application/json", Authorization: `Bearer ${token}`},
            body: "not-json",
        });
        const response=await adapter.processActivity(request);
        expect(response.status).toBe(400);
        restoreFetchMock();
    });
    it("returns 400 for invalid activity", async function() {
        const {privateKey, jwks}=await generateJwks();
        await setupFetchMock(jwks);
        const token=await createToken({iss: botFrameworkIssuer, aud: appId}, privateKey);
        const adapter=new BotFrameworkTeamsAdapter(new EchoTeamsActivityHandler(), appId);
        const response=await adapter.processActivity(createRequest({text: "hi"}, token));
        expect(response.status).toBe(400);
        restoreFetchMock();
    });
    it("dispatches valid activity and returns handler response", async function() {
        const {privateKey, jwks}=await generateJwks();
        await setupFetchMock(jwks);
        const token=await createToken({iss: botFrameworkIssuer, aud: appId}, privateKey);
        const adapter=new BotFrameworkTeamsAdapter(new EchoTeamsActivityHandler(), appId);
        const response=await adapter.processActivity(createRequest({type: "message", text: "hi"}, token));
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({type: "message", text: "echo:hi"});
        restoreFetchMock();
    });
    it("accepts issuer with trailing slash", async function() {
        const {privateKey, jwks}=await generateJwks();
        await setupFetchMock(jwks);
        const token=await createToken({iss: `${botFrameworkIssuer}/`, aud: appId}, privateKey);
        const adapter=new BotFrameworkTeamsAdapter(new EchoTeamsActivityHandler(), appId);
        const response=await adapter.processActivity(createRequest({type: "message", text: "hi"}, token));
        expect(response.status).toBe(200);
        restoreFetchMock();
    });
});
