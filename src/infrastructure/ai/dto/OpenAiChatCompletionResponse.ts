export interface OpenAiChatCompletionChoice{
    message: {content: string};
    delta?: {content?: string};
}
export interface OpenAiChatCompletionResponse{
    choices: OpenAiChatCompletionChoice[];
}
