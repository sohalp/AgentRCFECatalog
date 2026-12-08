import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export interface FetchedResource {
  content: string;
  sha256: string;
  filename: string | null;
  fromCache: boolean;
  sourceUrl: string;
}

export function sha256Hex(input: string | Buffer): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function parseFilenameFromDisposition(disposition: string | null): string | null {
  if (!disposition) return null;
  const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";\r\n]+)"?/i);
  return match?.[1]?.trim() ?? null;
}

export async function fetchWithLocalCache(params: {
  url: string;
  cacheKey: string;
  cacheDir: string;
  useLocalCache: boolean;
  ttlHours: number;
  timeoutMs?: number;
}): Promise<FetchedResource> {
  const dataPath = path.join(params.cacheDir, `${params.cacheKey}.csv`);
  const metaPath = path.join(params.cacheDir, `${params.cacheKey}.meta.json`);

  if (params.useLocalCache) {
    try {
      const stat = await fs.stat(dataPath);
      const ageMs = Date.now() - stat.mtimeMs;
      const maxAgeMs = params.ttlHours * 60 * 60 * 1000;
      if (ageMs <= maxAgeMs) {
        const content = await fs.readFile(dataPath, "utf8");
        let filename: string | null = null;
        try {
          const metaRaw = await fs.readFile(metaPath, "utf8");
          const meta = JSON.parse(metaRaw) as { filename?: string | null };
          filename = meta.filename ?? null;
        } catch {
          // Optional metadata sidecar
        }
        return {
          content,
          sha256: sha256Hex(content),
          filename,
          fromCache: true,
          sourceUrl: params.url,
        };
      }
    } catch {
      // Cache miss; proceed to live download
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 120_000);

  try {
    const res = await fetch(params.url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "AgentRCFECatalog/0.1 (California RCFE Public Data Sync)",
        Accept: "text/csv,application/octet-stream,*/*",
      },
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText} fetching ${params.url}`);
    }

    const content = await res.text();
    const filename = parseFilenameFromDisposition(res.headers.get("content-disposition"));
    const sha256 = sha256Hex(content);

    if (params.useLocalCache) {
      await fs.mkdir(params.cacheDir, { recursive: true });
      await fs.writeFile(dataPath, content, "utf8");
      await fs.writeFile(
        metaPath,
        JSON.stringify(
          {
            sourceUrl: params.url,
            filename,
            sha256,
            fetchedAt: new Date().toISOString(),
          },
          null,
          2,
        ),
        "utf8",
      );
    }

    return {
      content,
      sha256,
      filename,
      fromCache: false,
      sourceUrl: params.url,
    };
  } finally {
    clearTimeout(timer);
  }
}
