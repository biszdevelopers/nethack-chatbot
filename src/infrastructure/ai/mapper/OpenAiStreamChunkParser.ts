export function parseStreamChunk(line: string): string | null{
    const trimmed=line.trim();
    if(!trimmed.startsWith("data: ")){
        return null;
    }
    const data=trimmed.slice(6);
    if(data==="[DONE]"){
        return null;
    }
    try{
        const parsed=JSON.parse(data) as {choices?: [{delta?: {content?: string}}]};
        const delta=(function(__o){return __o!==undefined&&__o!==null?(function(__o){return __o!==undefined&&__o!==null?__o.delta:undefined;})(__o[0]):undefined;})(parsed.choices);
        if(delta===undefined){
            return null;
        }
        return (delta.content!==undefined&&delta.content!==null?delta.content:null);
    } catch{
        return null;
    }
}
