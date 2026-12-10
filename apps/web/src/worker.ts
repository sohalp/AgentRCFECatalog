import { createNeonHttpDb } from "@rcfe/db/neon";
import type { ExecutionContext } from "@cloudflare/workers-types";
import { createWebApp } from "./app.js";
import { createPostgresWebRepository } from "./repository.js";

export interface WorkerEnv {
  DATABASE_URL: string;
  PUBLIC_BASE_URL?: string;
  POSTHOG_API_KEY?: string;
  POSTHOG_HOST?: string;
  MCP_REGISTRY_AUTH_PUBLIC_KEY?: string;
  INDEXNOW_KEY?: string;
}

/**
 * Cloudflare Workers entrypoint ($0 free tier: 100k req/day).
 * Constructs a stateless Neon HTTP Drizzle client per request so zero TCP/I/O
 * handles ever leak across Worker isolates, and attaches PostHog calls to ctx.waitUntil().
 */
export default {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionContext): Promise<Response> {
    if (!env.DATABASE_URL) {
      return new Response(
        JSON.stringify({
          error: "SERVER_MISCONFIGURED",
          message: "Missing DATABASE_URL secret. Run `wrangler secret put DATABASE_URL`.",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }

    const db = createNeonHttpDb(env.DATABASE_URL);
    const repo = createPostgresWebRepository(db);
    const app = createWebApp(repo, {
      baseUrl: env.PUBLIC_BASE_URL,
      posthogApiKey: env.POSTHOG_API_KEY,
      posthogHost: env.POSTHOG_HOST,
      mcpRegistryAuth: env.MCP_REGISTRY_AUTH_PUBLIC_KEY,
      indexNowKey: env.INDEXNOW_KEY,
    });

    return app.fetch(request, env, ctx);
  },
};
