#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createDb } from "@rcfe/db";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPostgresRcfeRepository } from "./repository.js";
import { createRcfeMcpServer, MCP_SERVER_NAME, MCP_SERVER_VERSION } from "./server.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config();

async function main(): Promise<void> {
  const conn = createDb(process.env.DATABASE_URL);
  const repo = createPostgresRcfeRepository(conn.db);
  const server = createRcfeMcpServer(repo);
  const transport = new StdioServerTransport();

  const shutdown = async () => {
    await server.close().catch(() => undefined);
    await conn.close().catch(() => undefined);
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  await server.connect(transport);
  // Always log strictly to stderr in stdio mode so stdout stays pure JSON-RPC
  console.error(`${MCP_SERVER_NAME} v${MCP_SERVER_VERSION} running on stdio`);
}

main().catch((err) => {
  console.error("Fatal MCP stdio error:", err);
  process.exit(1);
});
