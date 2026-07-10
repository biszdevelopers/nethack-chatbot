import {readdir, readFile} from "fs/promises";
import {join} from "path";
import {PromptRepository} from "../../domain/port/PromptRepository.js";
import {PromptType, createPromptType} from "../../domain/model/PromptType.js";
import {PromptNotFoundException} from "../../domain/exception/PromptNotFoundException.js";
export class FileSystemPromptRepository implements PromptRepository{
    private readonly _directoryPath: string;
    private readonly _promptsByType: Map<PromptType, string>;
    private readonly _promptTypes: PromptType[];
    constructor(directoryPath: string){
        this._directoryPath=directoryPath;
        this._promptsByType=new Map();
        this._promptTypes=[];
    }
    static async loadFromDirectory(directoryPath: string): Promise<FileSystemPromptRepository>{
        const repository=new FileSystemPromptRepository(directoryPath);
        const entries=await readdir(directoryPath, {withFileTypes: true});
        for(const entry of entries){
            if(!entry.isFile()){
                continue;
            }
            if(!entry.name.endsWith(".md")){
                continue;
            }
            const filePath=join(directoryPath, entry.name);
            const content=await readFile(filePath, "utf-8");
            const type=createPromptType(entry.name.slice(0, -3));
            repository._promptsByType.set(type, content.trim());
            repository._promptTypes.push(type);
        }
        return repository;
    }
    findByType(type: PromptType): string{
        const prompt=this._promptsByType.get(type);
        if(prompt===undefined){
            throw new PromptNotFoundException(`Prompt not found for type: ${type}`);
        }
        return prompt;
    }
    findAllTypes(): readonly PromptType[]{
        return this._promptTypes;
    }
}
