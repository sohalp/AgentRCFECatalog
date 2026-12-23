import { createNeonHttpDb } from "@rcfe/db/neon";
import type { ExecutionContext } from "@cloudflare/workers-types";
import type { Hono } from "hono";
import { createWebApp } from "./app.js";
import { withEdgeCache, type EdgeCacheStore } from "./edge-cache.js";
import { createPostgresWebRepository } from "./repository.js";

interface SendEmailBinding {
  send(message: {
    to: string | { email: string; name: string };
    from: string | { email: string; name: string };
    subject: string;
    text?: string;
    html?: string;
    replyTo?: string | { email: string; name: string };
  }): Promise<unknown>;
}

export interface WorkerEnv {
  DATABASE_URL: string;
  PUBLIC_BASE_URL?: string;
  POSTHOG_API_KEY?: string;
  POSTHOG_HOST?: string;
  MCP_REGISTRY_AUTH_PUBLIC_KEY?: string;
  OPENAI_APPS_CHALLENGE?: string;
  INDEXNOW_KEY?: string;
  CLAIM_WEBHOOK_URL?: string;
  CLAIM_NOTIFY_EMAIL?: string;
  EMAIL?: SendEmailBinding;
}

function getDefaultEdgeCache(): EdgeCacheStore | null {
  try {
    const cfCaches = (globalThis as unknown as { caches?: { default?: EdgeCacheStore } }).caches;
    return cfCaches?.default ?? null;
  } catch {
    return null;
  }
}

// Hoist compiled Hono router + stateless Neon HTTP client once per isolate so we never
// re-register 25+ routes on every request (critical for Workers Free 10ms CPU budget).
let cachedIsolateApp: { envKey: string; app: Hono } | null = null;

function getOrCreateWorkerApp(env: WorkerEnv): Hono {
  const envKey = [
    env.DATABASE_URL,
    env.PUBLIC_BASE_URL ?? "",
    env.POSTHOG_API_KEY ?? "",
    env.POSTHOG_HOST ?? "",
    env.MCP_REGISTRY_AUTH_PUBLIC_KEY ?? "",
    env.OPENAI_APPS_CHALLENGE ?? "",
    env.INDEXNOW_KEY ?? "",
    env.CLAIM_WEBHOOK_URL ?? "",
    env.CLAIM_NOTIFY_EMAIL ?? "",
    env.EMAIL ? "email:1" : "email:0",
  ].join("\0");

  if (cachedIsolateApp && cachedIsolateApp.envKey === envKey) {
    return cachedIsolateApp.app;
  }

  const db = createNeonHttpDb(env.DATABASE_URL);
  const repo = createPostgresWebRepository(db);
  const notifyEmail = env.CLAIM_NOTIFY_EMAIL?.trim();
  const emailBinding = env.EMAIL;
  const app = createWebApp(repo, {
    baseUrl: env.PUBLIC_BASE_URL,
    posthogApiKey: env.POSTHOG_API_KEY,
    posthogHost: env.POSTHOG_HOST,
    mcpRegistryAuth: env.MCP_REGISTRY_AUTH_PUBLIC_KEY,
    openaiAppsChallenge: env.OPENAI_APPS_CHALLENGE,
    indexNowKey: env.INDEXNOW_KEY,
    claimWebhookUrl: env.CLAIM_WEBHOOK_URL,
    sendClaimEmail:
      emailBinding && notifyEmail
        ? async (notification) => {
            await emailBinding.send({
              to: notifyEmail,
              from: {
                email: "claims@californiaresidentialcarefacility.com",
                name: "California RCFE Catalog",
              },
              replyTo: notification.replyTo,
              subject: notification.subject,
              text: notification.text,
              html: notification.html,
            });
          }
        : undefined,
  });

  cachedIsolateApp = { envKey, app };
  return app;
}

/**
 * Cloudflare Workers entrypoint ($0 free tier: 100k req/day, 10ms CPU/req).
 * Checks Cloudflare's edge cache (`caches.default`) first for public GET pages so repeat
 * crawler & visitor hits skip Neon Postgres entirely, reuses a hoisted Hono router +
 * stateless Neon HTTP Drizzle client (zero TCP sockets), and attaches PostHog calls to ctx.waitUntil().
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

    const waitUntil = (p: Promise<unknown>) => ctx.waitUntil(p);
    return withEdgeCache(request, getDefaultEdgeCache(), waitUntil, async () => {
      const app = getOrCreateWorkerApp(env);
      return app.fetch(request, env, ctx);
    });
  },
};
