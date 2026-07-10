import {PromptRepository} from "../../domain/port/PromptRepository.js";
import {PromptType, createPromptType} from "../../domain/model/PromptType.js";
import {PromptNotFoundException} from "../../domain/exception/PromptNotFoundException.js";
export class StaticPromptRepository implements PromptRepository{
    private readonly _prompt: string;
    private readonly _type: PromptType;
    constructor(prompt: string, type?: string){
        this._prompt=prompt;
        this._type=createPromptType(type!==undefined?type:"default");
    }
    findByType(type: PromptType): string{
        if(type!==this._type){
            throw new PromptNotFoundException("Prompt not found for type: "+type);
        }
        return this._prompt;
    }
    findAllTypes(): readonly PromptType[]{
        return [this._type];
    }
}
