import {defineConfig} from "rolldown";
import {dts} from "rolldown-plugin-dts";
export default defineConfig([
    {
        input: "src/index.ts",
        external: ["hono", "zod"],
        output: {
            file: "dist/index.mjs",
            format: "esm"
        },
        plugins: [dts()]
    },
    {
        input: "src/index.ts",
        external: ["hono", "zod"],
        output: {
            file: "dist/index.cjs",
            format: "cjs"
        }
    }
]);
