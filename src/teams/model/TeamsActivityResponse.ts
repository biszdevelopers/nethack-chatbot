import {TeamsActivity} from "./TeamsActivity.js";
export class TeamsActivityResponse{
    private readonly _status: number;
    private readonly _activity: TeamsActivity | undefined;
    constructor(status: number, activity?: TeamsActivity | undefined){
        this._status=status;
        this._activity=activity;
    }
    get status(): number{
        return this._status;
    }
    get activity(): TeamsActivity | undefined{
        return this._activity;
    }
    static ok(activity?: TeamsActivity | undefined): TeamsActivityResponse{
        return new TeamsActivityResponse(200, activity);
    }
    static noContent(): TeamsActivityResponse{
        return new TeamsActivityResponse(204);
    }
    toJSON(): {status: number; activity: Record<string, unknown> | undefined}{
        return {
            status: this._status,
            activity: (function(__o){return __o!==undefined&&__o!==null?__o.toJSON():undefined;})(this._activity),
        };
    }
}
