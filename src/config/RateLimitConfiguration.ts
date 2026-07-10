export class RateLimitConfiguration{
    readonly capacity: number;
    readonly refillTokens: number;
    readonly refillSeconds: number;
    constructor(configuration: {capacity: number; refillTokens: number; refillSeconds: number}){
        this.capacity=configuration.capacity;
        this.refillTokens=configuration.refillTokens;
        this.refillSeconds=configuration.refillSeconds;
    }
    static createDefault(): RateLimitConfiguration{
        return new RateLimitConfiguration({
            capacity: 10,
            refillTokens: 10,
            refillSeconds: 60,
        });
    }
    static fromEnvironment(env: NodeJS.ProcessEnv): RateLimitConfiguration{
        const capacity=this.parseInt(env.RATE_LIMIT_CAPACITY, 10);
        const refillTokens=this.parseInt(env.RATE_LIMIT_REFILL_TOKENS, 10);
        const refillSeconds=this.parseInt(env.RATE_LIMIT_REFILL_SECONDS, 60);
        return new RateLimitConfiguration({
            capacity:capacity,
            refillTokens:refillTokens,
            refillSeconds:refillSeconds,
        });
    }
    private static parseInt(value: string | undefined, defaultValue: number): number{
        if(value===undefined || value===""){
            return defaultValue;
        }
        const parsed=Number(value);
        if(Number.isNaN(parsed) || !Number.isInteger(parsed)){
            return defaultValue;
        }
        return parsed;
    }
}
