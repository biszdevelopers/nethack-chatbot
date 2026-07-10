export class AiConfiguration{
    readonly apiKey: string;
    readonly model: string;
    readonly baseUrl: string;
    constructor(configuration: {apiKey: string; model: string; baseUrl: string}){
        this.apiKey=configuration.apiKey;
        this.model=configuration.model;
        this.baseUrl=configuration.baseUrl;
    }
    static createDefault(): AiConfiguration{
        // Legacy defaults preserved for backward compatibility with the Spring Boot configuration.
        return new AiConfiguration({
            apiKey: (process.env.OPENAI_API_KEY!==undefined&&process.env.OPENAI_API_KEY!==null?process.env.OPENAI_API_KEY:""),
            model: "deepseek-v4-flash",
            baseUrl: "https://api.deepseek.com",
        });
    }
}
