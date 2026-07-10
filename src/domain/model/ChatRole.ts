export const ChatRoleValues={
    system: 'system',
    user: 'user',
    assistant: 'assistant',
} as const;
export type ChatRole=(typeof ChatRoleValues)[keyof typeof ChatRoleValues];
