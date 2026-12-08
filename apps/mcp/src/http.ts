#!/usr/bin/env node
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createDb } from "@rcfe/db";
import dotenv from "dotenv";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPostgresRcfeRepository, type RcfeRepository } from "./repository.js";
import { createRcfeMcpServer, MCP_SERVER_NAME, MCP_SERVER_VERSION } from "./server.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config();

async function readJsonBody(req: http.IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return undefined;
  return JSON.parse(raw);
}

export function createMcpHttpServer(repo: RcfeRepository): http.Server {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);

    // Basic CORS headers for local MCP inspector / remote browser-based MCP clients
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Mcp-Session-Id");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    if (url.pathname === "/health" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          status: "ok",
          service: MCP_SERVER_NAME,
          version: MCP_SERVER_VERSION,
          transport: "streamable-http",
          endpoint: "/mcp",
        }),
      );
      return;
    }

    if (url.pathname === "/mcp") {
      if (req.method === "POST") {
        let parsedBody: unknown;
        try {
          parsedBody = await readJsonBody(req);
        } catch {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              jsonrpc: "2.0",
              error: { code: -32700, message: "Parse error: invalid JSON body" },
              id: null,
            }),
          );
          return;
        }

        // Stateless per-request MCP server + StreamableHTTP transport (scales cleanly, zero session leaks)
        const server = createRcfeMcpServer(repo);
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: undefined,
        });

        res.on("close", () => {
          transport.close().catch(() => undefined);
          server.close().catch(() => undefined);
        });

        try {
          await server.connect(transport);
          await transport.handleRequest(req, res, parsedBody);
        } catch (err) {
          console.error("MCP HTTP request error:", err);
          if (!res.headersSent) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(
              JSON.stringify({
                jsonrpc: "2.0",
                error: { code: -32603, message: "Internal server error" },
                id: null,
              }),
            );
          }
        }
        return;
      }

      if (req.method === "GET" || req.method === "DELETE") {
        res.writeHead(405, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            jsonrpc: "2.0",
            error: {
              code: -32000,
              message: "Method not allowed: stateless Streamable HTTP MCP accepts POST /mcp.",
            },
            id: null,
          }),
        );
        return;
      }
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found", endpoints: ["/mcp", "/health"] }));
  });
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const host = process.env.MCP_HOST ?? "127.0.0.1";
  const port = Number.parseInt(process.env.MCP_PORT ?? "3100", 10);
  const conn = createDb(process.env.DATABASE_URL);
  const repo = createPostgresRcfeRepository(conn.db);
  const httpServer = createMcpHttpServer(repo);

  const shutdown = async () => {
    httpServer.close();
    await conn.close().catch(() => undefined);
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  httpServer.listen(port, host, () => {
    console.log(
      `${MCP_SERVER_NAME} v${MCP_SERVER_VERSION} listening on http://${host}:${port}/mcp (health: /health)`,
    );
  });
}
