import {PromptType} from "../model/PromptType.js";
export interface PromptRepository{
    findByType(type: PromptType): string;
    findAllTypes(): readonly PromptType[];
}
