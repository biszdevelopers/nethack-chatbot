export class PromptListResponseDto{
    private readonly _promptTypes: readonly string[];
    constructor(promptTypes: readonly string[]){
        this._promptTypes=promptTypes;
    }
    get promptTypes(): readonly string[]{
        return this._promptTypes;
    }
}
