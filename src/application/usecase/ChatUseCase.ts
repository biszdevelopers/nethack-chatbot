import {ChatRequestDto} from '../dto/ChatRequestDto.js';
import {ChatResponseDto} from '../dto/ChatResponseDto.js';
import {PromptListResponseDto} from '../dto/PromptListResponseDto.js';
import {PromptRepository} from '../../domain/port/PromptRepository.js';
import {ChatModelClient} from '../../domain/port/ChatModelClient.js';
import {RateLimiter} from '../../domain/port/RateLimiter.js';
import {PromptType} from '../../domain/model/PromptType.js';
import {ChatMessage} from '../../domain/model/ChatMessage.js';
import {ChatRoleValues} from '../../domain/model/ChatRole.js';
import {RateLimitExceededException} from '../../domain/exception/RateLimitExceededException.js';
export class ChatUseCase{
    private readonly _promptRepository: PromptRepository;
    private readonly _chatModelClient: ChatModelClient;
    private readonly _rateLimiter: RateLimiter;
    constructor(promptRepository: PromptRepository, chatModelClient: ChatModelClient, rateLimiter: RateLimiter){
        this._promptRepository=promptRepository;
        this._chatModelClient=chatModelClient;
        this._rateLimiter=rateLimiter;
    }
    async processMessage(dto: ChatRequestDto, promptType: PromptType): Promise<ChatResponseDto>{
        if(!this._rateLimiter.tryConsume(dto.userId)){
            throw new RateLimitExceededException('Rate limit exceeded. Please wait before sending more messages.');
        }
        const systemPrompt=this._promptRepository.findByType(promptType);
        const messages=[
            new ChatMessage(ChatRoleValues.system, systemPrompt),
            new ChatMessage(ChatRoleValues.user, dto.message),
        ];
        const reply=await this._chatModelClient.complete(messages);
        return new ChatResponseDto(reply);
    }
    processMessageStream(dto: ChatRequestDto, promptType: PromptType): AsyncIterable<string>{
        if(!this._rateLimiter.tryConsume(dto.userId)){
            throw new RateLimitExceededException('Rate limit exceeded. Please wait before sending more messages.');
        }
        const systemPrompt=this._promptRepository.findByType(promptType);
        const messages=[
            new ChatMessage(ChatRoleValues.system, systemPrompt),
            new ChatMessage(ChatRoleValues.user, dto.message),
        ];
        return this._chatModelClient.completeStream(messages);
    }
    listPromptTypes(): PromptListResponseDto{
        return new PromptListResponseDto(this._promptRepository.findAllTypes());
    }
}
