import * as NethackChatbotModule from "../../dist/index.mjs";
if(typeof NethackChatbotModule.NethackChatbotBuilder==="undefined" || typeof NethackChatbotModule.HonoChatServer==="undefined"){
    throw new Error("Expected exports not found in dist/index.mjs");
}
console.log("Bun ESM smoke test passed");
