import {ChatRequestDto} from "../dto/ChatRequestDto.js";
import {ChatResponseDto} from "../dto/ChatResponseDto.js";
import {PromptListResponseDto} from "../dto/PromptListResponseDto.js";
import {PromptRepository} from "../../domain/port/PromptRepository.js";
import {ConversationRepository} from "../../domain/port/ConversationRepository.js";
import {ChatModelClient} from "../../domain/port/ChatModelClient.js";
import {RateLimiter} from "../../domain/port/RateLimiter.js";
import {PromptType} from "../../domain/model/PromptType.js";
import {ChatMessage} from "../../domain/model/ChatMessage.js";
import {ChatRoleValues} from "../../domain/model/ChatRole.js";
import {RateLimitExceededException} from "../../domain/exception/RateLimitExceededException.js";
const NOOP_CONVERSATION_REPOSITORY: ConversationRepository={
    append: function(){},
    getHistory: function(){return [];},
    clear: function(){},
};
const KEY_PHRASES: readonly string[]=[
    "my name is","i am","i like","i want","i need","can you",
    "help me","question","problem","issue","decided","choose",
    "prefer","think","believe","remember","tell me about",
];
export class ChatUseCase{
    private readonly _promptRepository: PromptRepository;
    private readonly _chatModelClient: ChatModelClient;
    private readonly _rateLimiter: RateLimiter | undefined;
    private readonly _conversationRepository: ConversationRepository;
    private readonly _maxContextTokens: number;
    constructor(promptRepository: PromptRepository, chatModelClient: ChatModelClient, rateLimiter?: RateLimiter | undefined, conversationRepository?: ConversationRepository | undefined, maxContextTokens?: number){
        this._promptRepository=promptRepository;
        this._chatModelClient=chatModelClient;
        this._rateLimiter=rateLimiter;
        this._conversationRepository=conversationRepository!==undefined?conversationRepository:NOOP_CONVERSATION_REPOSITORY;
        this._maxContextTokens=maxContextTokens!==undefined&&maxContextTokens!==null?maxContextTokens:32000;
    }
    private static estimateTokens(text: string): number{
        return Math.ceil(text.length/3.5);
    }
    private static isGreetingOrFiller(text: string): boolean{
        const t=text.toLowerCase().trim();
        return t===""||t==="hi"||t==="hello"||t==="hey"||t==="ok"||t==="okay"||t==="sure"||t==="thanks"||t==="thank you"||t==="ty"||t==="lol"||t==="nice"||t==="cool"||t==="got it"||t==="ok thanks"||t==="bye"||t==="goodbye"||t==="no"||t==="yes";
    }
    private static hasKeyInformation(text: string): boolean{
        const t=text.toLowerCase();
        for(const phrase of KEY_PHRASES){
            if(t.includes(phrase)){
                return true;
            }
        }
        return false;
    }
    private static computeExchangeScore(
        userContent: string,
        assistantContent: string,
        position: number,
        totalExchanges: number
    ): number{
        const recencyNorm=totalExchanges>0?position/totalExchanges:1;
        const userScore=ChatUseCase.hasKeyInformation(userContent)?0.6:ChatUseCase.isGreetingOrFiller(userContent)?0.0:0.3;
        const asstHasKey=ChatUseCase.hasKeyInformation(assistantContent);
        const asstLengthScore=assistantContent.length>80?0.4:assistantContent.length>30?0.2:0.05;
        const asstScore=asstHasKey?0.5:asstLengthScore;
        const densityPenalty=Math.min(1,60/Math.max(1,userContent.length+assistantContent.length));
        return recencyNorm*(userScore+asstScore)*(0.6+0.4*densityPenalty);
    }
    private trimToBudget(
        history: readonly ChatMessage[],
        systemTokens: number,
        currentTokens: number
    ): ChatMessage[]{
        const budget=this._maxContextTokens-systemTokens-currentTokens-1024;
        if(budget<=64){
            return [];
        }
        if(history.length<=4){
            return history.slice();
        }
        const ALWAYS_KEEP=4;
        const selected: ChatMessage[]=[];
        let remaining=budget;
        const addMessage=function(msg: ChatMessage): void{
            const t=ChatUseCase.estimateTokens(msg.content);
            if(t<=remaining){
                selected.push(msg);
                remaining-=t;
            }
        };
        const addExchange=function(user: ChatMessage, asst: ChatMessage): boolean{
            const ut=ChatUseCase.estimateTokens(user.content);
            const at=ChatUseCase.estimateTokens(asst.content);
            const total=ut+at;
            if(total<=remaining){
                selected.push(user, asst);
                remaining-=total;
                return true;
            }
            if(at<=remaining){
                selected.push(asst);
                remaining-=at;
                return true;
            }
            if(ut<=remaining&&ChatUseCase.hasKeyInformation(user.content)){
                selected.push(user);
                remaining-=ut;
                return true;
            }
            return false;
        };
        for(let i=history.length-ALWAYS_KEEP;i<history.length;i++){
            const msg=history[i];
            if(msg===undefined){break;}
            addMessage(msg);
        }
        const exchangeCount=Math.floor((history.length-ALWAYS_KEEP)/2);
        for(let i=exchangeCount*2-2;i>=0;i-=2){
            const userMsg=history[i];
            const asstMsg=history[i+1];
            if(userMsg===undefined){
                if(asstMsg!==undefined){addMessage(asstMsg);}
                continue;
            }
            if(asstMsg===undefined){
                addMessage(userMsg);
                continue;
            }
            if(ChatUseCase.isGreetingOrFiller(userMsg.content)&&!ChatUseCase.hasKeyInformation(asstMsg.content)){
                const t=ChatUseCase.estimateTokens(asstMsg.content);
                if(t<=remaining){
                    selected.unshift(asstMsg);
                    remaining-=t;
                }
                continue;
            }
            const exchangeIndex=i/2;
            const totalExchanges=exchangeCount;
            const score=ChatUseCase.computeExchangeScore(
                userMsg.content, asstMsg.content,
                exchangeIndex, totalExchanges
            );
            if(score>=0.4){
                addExchange(userMsg, asstMsg);
            }else if(score>=0.15&&ChatUseCase.hasKeyInformation(asstMsg.content)){
                const at=ChatUseCase.estimateTokens(asstMsg.content);
                if(at<=remaining){
                    selected.unshift(asstMsg);
                    remaining-=at;
                }
            }
        }
        if(remaining<budget*0.5&&selected.length>ALWAYS_KEEP+2){
            const removed=selected.splice(0, Math.min(selected.length-ALWAYS_KEEP-2, Math.floor((selected.length-ALWAYS_KEEP)/2)));
            for(const msg of removed){
                remaining+=ChatUseCase.estimateTokens(msg.content);
            }
        }
        return selected;
    }
    async processMessage(dto: ChatRequestDto, promptType: PromptType): Promise<ChatResponseDto>{
        if(this._rateLimiter!==undefined&&!this._rateLimiter.tryConsume(dto.userId)){
            throw new RateLimitExceededException("Rate limit exceeded. Please wait before sending more messages.");
        }
        const systemPrompt=this._promptRepository.findByType(promptType);
        const history=this._conversationRepository.getHistory(dto.userId);
        const userMessage=new ChatMessage(ChatRoleValues.user, dto.message);
        const historyTrimmed=this.trimToBudget(
            history,
            ChatUseCase.estimateTokens(systemPrompt),
            ChatUseCase.estimateTokens(dto.message),
        );
        const messages=[
            new ChatMessage(ChatRoleValues.system, systemPrompt),
            ...historyTrimmed,
            userMessage,
        ];
        const reply=await this._chatModelClient.complete(messages);
        this._conversationRepository.append(dto.userId, userMessage);
        this._conversationRepository.append(dto.userId, new ChatMessage(ChatRoleValues.assistant, reply));
        return new ChatResponseDto(reply);
    }
    processMessageStream(dto: ChatRequestDto, promptType: PromptType): AsyncIterable<string>{
        if(this._rateLimiter!==undefined&&!this._rateLimiter.tryConsume(dto.userId)){
            throw new RateLimitExceededException("Rate limit exceeded. Please wait before sending more messages.");
        }
        const systemPrompt=this._promptRepository.findByType(promptType);
        const history=this._conversationRepository.getHistory(dto.userId);
        const userMessage=new ChatMessage(ChatRoleValues.user, dto.message);
        const historyTrimmed=this.trimToBudget(
            history,
            ChatUseCase.estimateTokens(systemPrompt),
            ChatUseCase.estimateTokens(dto.message),
        );
        const messages=[
            new ChatMessage(ChatRoleValues.system, systemPrompt),
            ...historyTrimmed,
            userMessage,
        ];
        const stream=this._chatModelClient.completeStream(messages);
        const repository=this._conversationRepository;
        const userId=dto.userId;
        return {
            async *[Symbol.asyncIterator](): AsyncIterator<string>{
                let acc="";
                try{
                    for await(const token of stream){
                        acc+=token;
                        yield token;
                    }
                }finally{
                    repository.append(userId, userMessage);
                    if(acc.length>0){
                        repository.append(userId, new ChatMessage(ChatRoleValues.assistant, acc));
                    }
                }
            },
        };
    }
    async completeDirect(messages: readonly ChatMessage[]): Promise<string>{
        return this._chatModelClient.complete(messages);
    }
    listPromptTypes(): PromptListResponseDto{
        return new PromptListResponseDto(this._promptRepository.findAllTypes());
    }
}
