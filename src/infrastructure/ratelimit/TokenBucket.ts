export class TokenBucket{
    private readonly _capacity: number;
    private readonly _refillTokens: number;
    private readonly _refillPeriodMs: number;
    private _tokens: number;
    private _lastRefillMs: number;
    constructor(capacity: number, refillTokens: number, refillPeriodMs: number){
        this._capacity=capacity;
        this._refillTokens=refillTokens;
        this._refillPeriodMs=refillPeriodMs;
        this._tokens=capacity;
        this._lastRefillMs=Date.now();
    }
    tryConsume(): boolean{
        this.refillTokensIfNeeded();
        if(this._tokens>=1){
            this._tokens-=1;
            return true;
        }
        return false;
    }
    private refillTokensIfNeeded(): void{
        const nowMs=Date.now();
        const elapsedMs=nowMs-this._lastRefillMs;
        if(elapsedMs<this._refillPeriodMs){
            return;
        }
        const refillCycles=Math.floor(elapsedMs/this._refillPeriodMs);
        const tokensToAdd=refillCycles*this._refillTokens;
        this._tokens=Math.min(this._capacity, this._tokens+tokensToAdd);
        this._lastRefillMs+=refillCycles*this._refillPeriodMs;
    }
}
