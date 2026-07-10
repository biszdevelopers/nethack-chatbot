import {describe, expect, it} from "vitest";
import {mkdtemp, writeFile, rm} from "fs/promises";
import {join} from "path";
import {tmpdir} from "os";
import {FileSystemPromptRepository} from "../../../src/infrastructure/persistence/FileSystemPromptRepository.js";
import {createPromptType} from "../../../src/domain/model/PromptType.js";
import {PromptNotFoundException} from "../../../src/domain/exception/PromptNotFoundException.js";
describe("FileSystemPromptRepository", function() {
    it("loads prompts from .md files and returns them by type", async function() {
        const directoryPath=await mkdtemp(join(tmpdir(), "prompts-"));
        await writeFile(join(directoryPath, "nethack.md"), "  Nethack prompt  ");
        await writeFile(join(directoryPath, "spoilers.md"), "Spoiler prompt");
        const repository=await FileSystemPromptRepository.loadFromDirectory(directoryPath);
        expect(repository.findByType(createPromptType("nethack"))).toBe("Nethack prompt");
        expect(repository.findByType(createPromptType("spoilers"))).toBe("Spoiler prompt");
        expect(repository.findAllTypes()).toEqual([createPromptType("nethack"), createPromptType("spoilers")]);
        await rm(directoryPath, {recursive: true, force: true});
    });
    it("throws PromptNotFoundException for missing prompt", async function() {
        const directoryPath=await mkdtemp(join(tmpdir(), "prompts-"));
        const repository=await FileSystemPromptRepository.loadFromDirectory(directoryPath);
        expect(function() { return repository.findByType(createPromptType("missing")); }).toThrow(PromptNotFoundException);
        await rm(directoryPath, {recursive: true, force: true});
    });
    it("ignores non-markdown files", async function() {
        const directoryPath=await mkdtemp(join(tmpdir(), "prompts-"));
        await writeFile(join(directoryPath, "readme.txt"), "ignored");
        await writeFile(join(directoryPath, "valid.md"), "valid");
        const repository=await FileSystemPromptRepository.loadFromDirectory(directoryPath);
        expect(repository.findAllTypes()).toEqual([createPromptType("valid")]);
        await rm(directoryPath, {recursive: true, force: true});
    });
});
