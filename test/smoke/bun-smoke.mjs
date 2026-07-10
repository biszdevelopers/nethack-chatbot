import {NethackChatbotBuilder, HonoChatServer} from '../../dist/index.mjs';
if(typeof NethackChatbotBuilder==='undefined' || typeof HonoChatServer==='undefined'){
    throw new Error('Expected exports not found in dist/index.mjs');
}
console.log('Bun ESM smoke test passed');
