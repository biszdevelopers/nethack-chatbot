(function(){
var DOM={
token:document.getElementById("token"),
promptType:document.getElementById("promptType"),
chatContainer:document.getElementById("chatContainer"),
messageInput:document.getElementById("messageInput"),
sendBtn:document.getElementById("sendBtn"),
statusBadge:document.getElementById("statusBadge"),
toast:document.getElementById("toast"),
};
var toastTimer=null;

function showToast(msg){
DOM.toast.textContent=msg;
DOM.toast.classList.add("show");
clearTimeout(toastTimer);
toastTimer=setTimeout(function(){DOM.toast.classList.remove("show");},3000);
}

function isConfigured(){
return DOM.token.value.trim().length>0&&DOM.promptType.value.length>0;
}

function setInputEnabled(enabled){
DOM.messageInput.disabled=!enabled;
DOM.sendBtn.disabled=!enabled;
if(enabled)DOM.messageInput.focus();
}

function addMessage(text,role){
var div=document.createElement("div");
div.className="message "+role;
var content=document.createElement("span");
content.textContent=text;
div.appendChild(content);
var ts=document.createElement("span");
ts.className="timestamp";
ts.textContent=new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
div.appendChild(ts);
DOM.chatContainer.appendChild(div);
DOM.chatContainer.scrollTop=DOM.chatContainer.scrollHeight;
return div;
}

function addLoadingBubble(){
var div=document.createElement("div");
div.className="message bot loading";
var pulse=document.createElement("div");
pulse.className="dot-pulse";
for(var i=0;i<3;i++){var dot=document.createElement("span");pulse.appendChild(dot);}
div.appendChild(pulse);
DOM.chatContainer.appendChild(div);
DOM.chatContainer.scrollTop=DOM.chatContainer.scrollHeight;
return div;
}

function removeLoadingBubble(bubble){
if(bubble&&bubble.parentNode)bubble.parentNode.removeChild(bubble);
}

async function fetchPrompts(){
var token=DOM.token.value.trim();
if(!token)return;
DOM.promptType.disabled=true;
try{
var res=await fetch("/api/prompts",{headers:{"X-API-Token":token}});
if(!res.ok){
if(res.status===401)showToast("Invalid API token. Check your CHAT_API_TOKEN.");
else showToast("Failed to load prompts: "+res.status);
DOM.promptType.innerHTML='<option value="">&mdash; error &mdash;</option>';
return;
}
var types=await res.json();
DOM.promptType.innerHTML='<option value="">&mdash; select prompt &mdash;</option>';
for(var i=0;i<types.length;i++){
var t=types[i];
var opt=document.createElement("option");
opt.value=t;
opt.textContent=t.charAt(0).toUpperCase()+t.slice(1);
DOM.promptType.appendChild(opt);
}
DOM.statusBadge.textContent="Connected";
DOM.statusBadge.className="status-badge online";
}catch(e){
DOM.promptType.innerHTML='<option value="">&mdash; error &mdash;</option>';
DOM.statusBadge.textContent="Offline";
DOM.statusBadge.className="status-badge offline";
if(e.name!=="AbortError")showToast("Server unreachable. Is the server running?");
}
DOM.promptType.disabled=false;
setInputEnabled(isConfigured());
}

async function sendMessage(){
var token=DOM.token.value.trim();
var promptType=DOM.promptType.value;
var message=DOM.messageInput.value.trim();
if(!token||!promptType||!message)return;

DOM.messageInput.value="";
setInputEnabled(false);

addMessage(message,"user");
var loadingBubble=addLoadingBubble();

try{
var res=await fetch("/api/chat/"+encodeURIComponent(promptType)+"/stream",{
method:"POST",
headers:{"Content-Type":"application/json","X-API-Token":token},
body:JSON.stringify({userId:"demo-user",message:message}),
});
if(res.ok&&res.body!==null){
// Try streaming
removeLoadingBubble(loadingBubble);
var botBubble=addMessage("","bot");
var reader=res.body.getReader();
var decoder=new TextDecoder();
var buf="";
var acc="";
var streamDone=false;
while(!streamDone){
var __r=await reader.read();
if(__r.done){streamDone=true;break;}
buf+=decoder.decode(__r.value,{stream:true});
var parts=buf.split("\n");
buf=parts.pop()||"";
for(var i=0;i<parts.length;i++){
var line=parts[i];
if(line.startsWith("data:")){
var tok=(line[5]===" "?line.slice(6):line.slice(5));
if(tok==="[DONE]"){streamDone=true;break;}
acc+=tok;
botBubble.firstChild.textContent=acc;
DOM.chatContainer.scrollTop=DOM.chatContainer.scrollHeight;
}
}
if(streamDone)break;
}
if(buf.startsWith("data:")){
var tok=(buf[5]===" "?buf.slice(6):buf.slice(5));
if(tok!=="[DONE]"){
acc+=tok;
botBubble.firstChild.textContent=acc;
DOM.chatContainer.scrollTop=DOM.chatContainer.scrollHeight;
}
}
if(acc.length>0){
setInputEnabled(isConfigured());
return;
}
// Stream returned 200 but no content — clean up and fall through
botBubble.parentNode.removeChild(botBubble);
}
// Non-streaming fallback (stream failed or returned empty)
removeLoadingBubble(loadingBubble);
var fallbackRes=await fetch("/api/chat/"+encodeURIComponent(promptType),{
method:"POST",
headers:{"Content-Type":"application/json","X-API-Token":token},
body:JSON.stringify({userId:"demo-user",message:message}),
});
if(fallbackRes.ok){
var data=await fallbackRes.json();
addMessage(data.reply,"bot");
}else{
var errText=await fallbackRes.text();
addMessage("Error: "+fallbackRes.status+" "+errText.slice(0,200),"bot");
if(fallbackRes.status===401)showToast("Invalid API token.");
if(fallbackRes.status===429)showToast("Rate limit exceeded.");
}
setInputEnabled(isConfigured());
}catch(e){
removeLoadingBubble(loadingBubble);
addMessage("Connection error. Is the server running?","bot");
setInputEnabled(isConfigured());
}
}

var promptTimeout=null;
DOM.token.addEventListener("input",function(){
clearTimeout(promptTimeout);
DOM.statusBadge.className="status-badge";
DOM.promptType.innerHTML='<option value="">loading...</option>';
promptTimeout=setTimeout(fetchPrompts,400);
});
DOM.promptType.addEventListener("change",function(){setInputEnabled(isConfigured());});
DOM.sendBtn.addEventListener("click",sendMessage);
DOM.messageInput.addEventListener("keydown",function(e){
if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}
});
var savedToken=sessionStorage.getItem("nethack_token");
if(savedToken){DOM.token.value=savedToken;fetchPrompts();}
DOM.token.addEventListener("change",function(){
sessionStorage.setItem("nethack_token",DOM.token.value.trim());
});
})();
