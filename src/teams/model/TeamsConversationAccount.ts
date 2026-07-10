export class TeamsConversationAccount{
    private readonly _id: string;
    private readonly _name: string;
    private readonly _isGroup: boolean;
    constructor(input: {id: string; name: string; isGroup: boolean}){
        this._id=input.id;
        this._name=input.name;
        this._isGroup=input.isGroup;
    }
    get id(): string{
        return this._id;
    }
    get name(): string{
        return this._name;
    }
    get isGroup(): boolean{
        return this._isGroup;
    }
    toJSON(): {id: string; name: string; isGroup: boolean}{
        return {
            id: this._id,
            name: this._name,
            isGroup: this._isGroup,
        };
    }
}
