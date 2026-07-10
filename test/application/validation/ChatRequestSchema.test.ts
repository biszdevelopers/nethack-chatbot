import {describe, expect, it} from "vitest";
import {chatRequestSchema} from "../../../src/application/validation/ChatRequestSchema.js";
describe("ChatRequestSchema", function() {
    it("accepts a valid request", function() {
        const result=chatRequestSchema.safeParse({userId: "user-1", message: "hello"});
        expect(result.success).toBe(true);
    });
    it("rejects a missing userId", function() {
        const result=chatRequestSchema.safeParse({message: "hello"});
        expect(result.success).toBe(false);
    });
    it("rejects an empty userId", function() {
        const result=chatRequestSchema.safeParse({userId: "", message: "hello"});
        expect(result.success).toBe(false);
    });
    it("rejects a missing message", function() {
        const result=chatRequestSchema.safeParse({userId: "user-1"});
        expect(result.success).toBe(false);
    });
    it("rejects an empty message", function() {
        const result=chatRequestSchema.safeParse({userId: "user-1", message: ""});
        expect(result.success).toBe(false);
    });
});
