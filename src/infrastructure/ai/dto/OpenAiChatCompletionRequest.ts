export interface OpenAiChatMessage{
    role: string;
    content: string;
}
export interface OpenAiChatCompletionRequest{
    model: string;
    messages: OpenAiChatMessage[];
    temperature: number;
    stream: boolean;
    thinking?: {type: string};
}
