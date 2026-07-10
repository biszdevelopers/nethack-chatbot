import {describe, expect, it} from "vitest";
import {TeamsActivityHandler} from "../../../src/teams/handler/TeamsActivityHandler.js";
import {TeamsActivity} from "../../../src/teams/model/TeamsActivity.js";
import {TeamsActivityResponse} from "../../../src/teams/model/TeamsActivityResponse.js";
import {TeamsActivityTypes} from "../../../src/teams/model/TeamsActivityTypes.js";
class RecordingTeamsActivityHandler extends TeamsActivityHandler{
    private readonly _handled: string[];
    constructor(){
        super();
        this._handled=[];
    }
    onMessage(activity: TeamsActivity): TeamsActivityResponse{
        this._handled.push(`message:${activity.text}`);
        return TeamsActivityResponse.ok();
    }
    onInvoke(activity: TeamsActivity): TeamsActivityResponse{
        this._handled.push(`invoke:${activity.type}`);
        return TeamsActivityResponse.noContent();
    }
    onConversationUpdate(activity: TeamsActivity): TeamsActivityResponse{
        this._handled.push(`conversationUpdate:${activity.type}`);
        return TeamsActivityResponse.noContent();
    }
    onTyping(activity: TeamsActivity): TeamsActivityResponse{
        this._handled.push(`typing:${activity.type}`);
        return TeamsActivityResponse.noContent();
    }
    get handled(): readonly string[]{
        return this._handled;
    }
}
function createActivity(type: string): TeamsActivity{
    return new TeamsActivity({type:type, text: type});
}
describe("TeamsActivityHandler", function() {
    it("dispatches message activities to onMessage", async function() {
        const handler=new RecordingTeamsActivityHandler();
        const response=await handler.dispatch(createActivity(TeamsActivityTypes.message));
        expect(response.status).toBe(200);
        expect(handler.handled).toEqual(["message:message"]);
    });
    it("dispatches invoke activities to onInvoke", async function() {
        const handler=new RecordingTeamsActivityHandler();
        const response=await handler.dispatch(createActivity(TeamsActivityTypes.invoke));
        expect(response.status).toBe(204);
        expect(handler.handled).toEqual(["invoke:invoke"]);
    });
    it("dispatches conversationUpdate activities to onConversationUpdate", async function() {
        const handler=new RecordingTeamsActivityHandler();
        const response=await handler.dispatch(createActivity(TeamsActivityTypes.conversationUpdate));
        expect(response.status).toBe(204);
        expect(handler.handled).toEqual(["conversationUpdate:conversationUpdate"]);
    });
    it("dispatches typing activities to onTyping", async function() {
        const handler=new RecordingTeamsActivityHandler();
        const response=await handler.dispatch(createActivity(TeamsActivityTypes.typing));
        expect(response.status).toBe(204);
        expect(handler.handled).toEqual(["typing:typing"]);
    });
    it("returns noContent for unknown activity types", async function() {
        const handler=new RecordingTeamsActivityHandler();
        const response=await handler.dispatch(createActivity("unknown"));
        expect(response.status).toBe(204);
        expect(handler.handled).toEqual([]);
    });
    it("default handlers return noContent", function() {
        const handler=new RecordingTeamsActivityHandler();
        const activity=createActivity(TeamsActivityTypes.message);
        expect(handler.onInvoke(activity).status).toBe(204);
        expect(handler.onConversationUpdate(activity).status).toBe(204);
        expect(handler.onTyping(activity).status).toBe(204);
    });
});
