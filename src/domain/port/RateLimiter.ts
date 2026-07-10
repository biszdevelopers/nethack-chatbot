export interface RateLimiter{
    tryConsume(userId: string): boolean;
}
