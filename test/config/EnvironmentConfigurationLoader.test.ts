import {describe, expect, it} from "vitest";
import {EnvironmentConfigurationLoader} from "../../src/config/EnvironmentConfigurationLoader.js";
describe("EnvironmentConfigurationLoader", function() {
    it("loads default values when environment is empty", function() {
        const configuration=EnvironmentConfigurationLoader.load({});
        expect(configuration.aiConfiguration.apiKey).toBe("");
        expect(configuration.aiConfiguration.model).toBe("deepseek-v4-flash");
        expect(configuration.aiConfiguration.baseUrl).toBe("https://api.deepseek.com");
        expect(configuration.rateLimitConfiguration.capacity).toBe(10);
        expect(configuration.rateLimitConfiguration.refillTokens).toBe(10);
        expect(configuration.rateLimitConfiguration.refillSeconds).toBe(60);
        expect(configuration.apiTokens).toEqual([]);
    });
    it("loads values from environment", function() {
        const configuration=EnvironmentConfigurationLoader.load({
            OPENAI_API_KEY: "key",
            OPENAI_MODEL: "model",
            OPENAI_URL: "url",
            CHAT_API_TOKEN: "token",
            RATE_LIMIT_CAPACITY: "20",
            RATE_LIMIT_REFILL_TOKENS: "5",
            RATE_LIMIT_REFILL_SECONDS: "30",
        });
        expect(configuration.aiConfiguration.apiKey).toBe("key");
        expect(configuration.aiConfiguration.model).toBe("model");
        expect(configuration.aiConfiguration.baseUrl).toBe("url");
        expect(configuration.rateLimitConfiguration.capacity).toBe(20);
        expect(configuration.rateLimitConfiguration.refillTokens).toBe(5);
        expect(configuration.rateLimitConfiguration.refillSeconds).toBe(30);
        expect(configuration.apiTokens).toEqual(["token"]);
    });
    it("falls back to defaults for invalid numeric values", function() {
        const configuration=EnvironmentConfigurationLoader.load({
            RATE_LIMIT_CAPACITY: "not-a-number",
        });
        expect(configuration.rateLimitConfiguration.capacity).toBe(10);
    });
});
