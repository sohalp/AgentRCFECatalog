#!/usr/bin/env node
import { serve } from "@hono/node-server";
import { createDb } from "@rcfe/db";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createWebApp } from "./app.js";
import { createPostgresWebRepository } from "./repository.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config();

const host = process.env.WEB_HOST ?? "127.0.0.1";
const port = Number.parseInt(process.env.WEB_PORT ?? "3000", 10);
const conn = createDb(process.env.DATABASE_URL);
const repo = createPostgresWebRepository(conn.db);
const app = createWebApp(repo, {
  baseUrl: process.env.PUBLIC_BASE_URL,
  posthogApiKey: process.env.POSTHOG_API_KEY,
  posthogHost: process.env.POSTHOG_HOST,
  openaiAppsChallenge: process.env.OPENAI_APPS_CHALLENGE,
});

const server = serve({
  fetch: app.fetch,
  hostname: host,
  port,
});

console.log(`California RCFE Unified Web + MCP Server listening on http://${host}:${port} (MCP: /mcp)`);

const shutdown = async () => {
  server.close();
  await conn.close().catch(() => undefined);
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
