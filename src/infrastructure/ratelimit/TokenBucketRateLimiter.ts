import {RateLimiter} from '../../domain/port/RateLimiter.js';
import {RateLimitConfiguration} from '../../config/RateLimitConfiguration.js';
import {TokenBucket} from './TokenBucket.js';
export class TokenBucketRateLimiter implements RateLimiter{
    private readonly _configuration: RateLimitConfiguration;
    private readonly _buckets: Map<string, TokenBucket>;
    constructor(configuration: RateLimitConfiguration){
        this._configuration=configuration;
        this._buckets=new Map();
    }
    tryConsume(userId: string): boolean{
        return this.getOrCreateBucket(userId).tryConsume();
    }
    private getOrCreateBucket(userId: string): TokenBucket{
        let bucket=this._buckets.get(userId);
        if(bucket===undefined){
            bucket=new TokenBucket(
                this._configuration.capacity,
                this._configuration.refillTokens,
                this._configuration.refillSeconds*1000,
            );
            this._buckets.set(userId, bucket);
        }
        return bucket;
    }
}
