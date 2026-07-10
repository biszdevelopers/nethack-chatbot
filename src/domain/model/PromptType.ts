export type PromptType=string & {readonly __brand: 'PromptType'};
export function createPromptType(value: string): PromptType{
    return value as PromptType;
}
