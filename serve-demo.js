/// <reference types="bun" />
var BACKEND = process.env.BACKEND_URL || "http://localhost:3000";
var PORT = parseInt(process.env.DEMO_PORT || "8080");

Bun.serve({
    port: PORT,
    async fetch(req) {
        var url = new URL(req.url);

        if (url.pathname.startsWith("/api/")) {
            var backendUrl = BACKEND + url.pathname + url.search;
            try {
                var proxyHeaders = new Headers(req.headers);
                proxyHeaders.delete("host");
                proxyHeaders.delete("connection");
                proxyHeaders.delete("keep-alive");
                proxyHeaders.delete("transfer-encoding");
                var proxyInit = { method: req.method, headers: proxyHeaders };
                if (req.method !== "GET" && req.method !== "HEAD" && req.body !== null) {
                    proxyInit.body = req.body;
                }
                return await fetch(backendUrl, proxyInit);
            } catch (e) {
                return new Response(
                    "Backend unreachable. Start the API server with 'bun run dev' first.",
                    { status: 502, headers: { "Content-Type": "text/plain" } }
                );
            }
        }

        var filePath = url.pathname === "/" ? "/index.html" : url.pathname;
        var file = Bun.file("./public" + filePath);
        if (await file.exists()) return new Response(file);
        return new Response("Not Found", { status: 404 });
    },
});

console.log("Demo server: http://localhost:" + PORT);
console.log("Proxying /api/* -> " + BACKEND);
