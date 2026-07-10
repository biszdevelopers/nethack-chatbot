import {defineConfig} from "rolldown";
const external=["hono", "zod", "fs/promises", "path"];
export default defineConfig([
    {
        input: "src/index.ts",
        external:external,
        output: {
            dir: "dist",
            entryFileNames: "index.mjs",
            format: "esm"
        },
    },
    {
        input: "src/index.ts",
        external:external,
        output: {
            dir: "dist",
            entryFileNames: "index.cjs",
            format: "cjs"
        },
    }
]);
