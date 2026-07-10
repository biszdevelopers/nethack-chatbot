export function parseStreamChunk(line: string): string | null{
    const trimmed=line.trim();
    if(!trimmed.startsWith('data: ')){
        return null;
    }
    const data=trimmed.slice(6);
    if(data==='[DONE]'){
        return null;
    }
    try{
        const parsed=JSON.parse(data) as {choices?: [{delta?: {content?: string}}]};
        const delta=parsed.choices?.[0]?.delta;
        if(delta===undefined){
            return null;
        }
        return delta.content ?? null;
    } catch{
        return null;
    }
}
