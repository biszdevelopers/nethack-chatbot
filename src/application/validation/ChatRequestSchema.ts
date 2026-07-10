import {z} from 'zod';
export const chatRequestSchema=z.object({
    userId: z.string().min(1, 'userId is required'),
    message: z.string().min(1, 'message is required'),
});
export type ChatRequestSchemaType=z.infer<typeof chatRequestSchema>;
