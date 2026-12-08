---
type: reference
title: California RCFE MCP Server (@rcfe/mcp)
description: Tool contracts, resources, dual transports (stdio + Streamable HTTP), and client setup for the Phase 2A Model Context Protocol server.
status: active
updated: 2026-12-07
tags:
  - mcp
  - agent-interface
  - tools
  - streamable-http
  - stdio
provenance:
  source: apps/mcp/src/server.ts, apps/mcp/src/stdio.ts, apps/mcp/src/http.ts
  verified_by: live-5-golden-scenarios-both-transports
trust:
  level: authoritative
  stale_after: 2027-03-07
---

# California RCFE MCP Server (`@rcfe/mcp`)

`apps/mcp` exposes the California RCFE PostgreSQL + PostGIS database directly to AI assistants (Claude Desktop, Cursor, ChatGPT / remote MCP connectors, and custom care-navigation agents) via the official `@modelcontextprotocol/sdk`.

## Transports

| Transport | Command | Endpoint / Mode | Use Case |
| --- | --- | --- | --- |
| **stdio** | `npm run mcp:stdio` | JSON-RPC over stdin/stdout (logs to stderr) | Local AI clients (Claude Desktop, Cursor, local CLI agents) |
| **Streamable HTTP** | `npm run mcp:http` | `POST http://127.0.0.1:3100/mcp` (`GET /health`) | Remote AI connectors, MCP Inspector, multi-client HTTP deployments |

## Read-Only MCP Tools

All Phase 2A tools are annotated `readOnlyHint: true`, `idempotentHint: true`, `openWorldHint: false`.

1. **`search_rcfes`** — Multi-constraint search across all `13,362` California RCFEs:
   - Location filters: `lat` + `lng` + `radius_miles`, **or** `city` / `zip` + `radius_miles` (auto-resolved to a PostGIS centroid at \$0), **or** strict `county` / `city` / `zip`.
   - Regulatory & care filters: `license_status` (defaults to `Licensed`), `facility_type`, `min_capacity`, `max_capacity`, `alw_only`, `zero_type_a`, `max_type_b`, `query` (name/licensee/address substring).
   - Sorting & pagination: `sort_by` (`distance`, `cleanest_compliance`, `capacity_asc`, `capacity_desc`, `name`), `limit` (1–50), `offset`.
2. **`get_facility_profile`** — Complete canonical profile for a 9-digit CDSS Facility Number, plus up to 25 recent dated inspections, 25 complaint records, deterministic Title 22 plain-English citation notes, and explicit `status_warning` banners on `Probation`, `Pending`, or `Closed` facilities.
3. **`compare_rcfes`** — Deterministic side-by-side comparison matrix + full canonical profiles for 2 to 5 facilities (`missing_ids` reported cleanly).
4. **`get_california_rcfe_stats`** — Statewide or county-level totals (license statuses, 6-bed small board-and-care vs. assisted living vs. CCRC, Medi-Cal ALW participants, geocoded coverage, and last successful CDSS sync timestamp).

## MCP Resources

- `rcfe://guides/california-regulations` (`text/markdown`) — Concise California RCFE licensing, Title 22 Type A/B citation, Medi-Cal ALW, and H&S Code § 1569.47 guide.
- `rcfe://facility/{cdss_facility_number}` (`application/json`) — Canonical facility JSON record by 9-digit CDSS ID.

## Local Claude Desktop / MCP Client Config (\$0)

```json
{
  "mcpServers": {
    "california-rcfe-catalog": {
      "command": "node",
      "args": ["/Users/luna/Dev/AgentRCFECatalog/apps/mcp/dist/stdio.js"],
      "env": {
        "DATABASE_URL": "postgres://rcfe:rcfe_local_dev@localhost:5432/rcfe_catalog"
      }
    }
  }
}
```

*(Run `npm run build` first so `apps/mcp/dist/stdio.js` is compiled.)*

## Verification

- Protocol unit tests (`InMemoryTransport`): `npm test`
- Live 5 Golden Scenarios across both Streamable HTTP and stdio against PostGIS:
  `npm --workspace @rcfe/mcp run verify:live`

## Related Documents

- [Canonical Facility Schema](./canonical-facility-schema.md)
- [Compliance Guardrails](../domain/compliance-guardrails.md)
- [Local Zero-Cost Runbook](../operations/local-zero-cost-runbook.md)
