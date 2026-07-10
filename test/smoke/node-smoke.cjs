const NethackChatbotModule=require("../../dist/index.cjs");
if(typeof NethackChatbotModule.NethackChatbotBuilder==="undefined" || typeof NethackChatbotModule.HonoChatServer==="undefined"){
    throw new Error("Expected exports not found in dist/index.cjs");
}
console.log("Node.js CJS smoke test passed");
