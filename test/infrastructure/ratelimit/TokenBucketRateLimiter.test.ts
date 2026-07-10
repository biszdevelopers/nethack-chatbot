import {describe, expect, it, vi} from "vitest";
import {TokenBucketRateLimiter} from "../../../src/infrastructure/ratelimit/TokenBucketRateLimiter.js";
import {RateLimitConfiguration} from "../../../src/config/RateLimitConfiguration.js";
describe("TokenBucketRateLimiter", function() {
    it("allows requests until capacity is exhausted", function() {
        const configuration=new RateLimitConfiguration({capacity: 3, refillTokens: 3, refillSeconds: 60});
        const limiter=new TokenBucketRateLimiter(configuration);
        expect(limiter.tryConsume("user-1")).toBe(true);
        expect(limiter.tryConsume("user-1")).toBe(true);
        expect(limiter.tryConsume("user-1")).toBe(true);
        expect(limiter.tryConsume("user-1")).toBe(false);
    });
    it("isolates buckets per user", function() {
        const configuration=new RateLimitConfiguration({capacity: 2, refillTokens: 2, refillSeconds: 60});
        const limiter=new TokenBucketRateLimiter(configuration);
        expect(limiter.tryConsume("user-a")).toBe(true);
        expect(limiter.tryConsume("user-a")).toBe(true);
        expect(limiter.tryConsume("user-b")).toBe(true);
        expect(limiter.tryConsume("user-a")).toBe(false);
        expect(limiter.tryConsume("user-b")).toBe(true);
        expect(limiter.tryConsume("user-b")).toBe(false);
    });
    it("refills tokens after refill period", function() {
        vi.useFakeTimers();
        const configuration=new RateLimitConfiguration({capacity: 1, refillTokens: 1, refillSeconds: 10});
        const limiter=new TokenBucketRateLimiter(configuration);
        expect(limiter.tryConsume("user-1")).toBe(true);
        expect(limiter.tryConsume("user-1")).toBe(false);
        vi.advanceTimersByTime(10000);
        expect(limiter.tryConsume("user-1")).toBe(true);
        vi.useRealTimers();
    });
});
