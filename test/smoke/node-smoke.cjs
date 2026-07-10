const {NethackChatbotBuilder, HonoChatServer}=require('../../dist/index.cjs');
if(typeof NethackChatbotBuilder==='undefined' || typeof HonoChatServer==='undefined'){
    throw new Error('Expected exports not found in dist/index.cjs');
}
console.log('Node.js CJS smoke test passed');
