export class TeamsChannelAccount{
    private readonly _id: string;
    private readonly _name: string;
    constructor(input: {id: string; name: string}){
        this._id=input.id;
        this._name=input.name;
    }
    get id(): string{
        return this._id;
    }
    get name(): string{
        return this._name;
    }
    toJSON(): {id: string; name: string}{
        return {
            id: this._id,
            name: this._name,
        };
    }
}
