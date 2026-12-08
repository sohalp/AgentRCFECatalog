# Data Architecture & Pipeline

Progressive-disclosure index for canonical JSON contracts, PostgreSQL/PostGIS schemas, and daily ingestion pipelines.

## Documents

- [Canonical Facility Schema](./canonical-facility-schema.md) (`reference`) — Agent-ready JSON representation, compliance rollups, and provenance guarantees.
- [Database Schema (Phase 1)](./database-schema.md) (`reference`) — All 7 PostgreSQL + PostGIS tables, spatial GIST index, and migration strategy.
- [Ingestion Pipeline & Upstream Quirks](./ingestion-pipeline.md) (`reference`) — CDSS Transparency API, DHCS ALW matcher, free US Census Batch Geocoder, and verified real-world CSV edge cases.
- [California RCFE MCP Server](./mcp-server.md) (`reference`) — Phase 2A Model Context Protocol server (`apps/mcp`) with 4 read-only tools, 2 resources, and stdio + Streamable HTTP transports.
- [California RCFE Web Directory & REST API](./web-and-api.md) (`reference`) — Phase 2B Hono SSR directory (`apps/web`), Schema.org JSON-LD, Markdown mirrors, `/llms.txt`, OpenAPI 3.1, WebMCP contracts, and 6-dimension eval suite.

## Related Sections

- [California RCFE Domain & Compliance](../domain/index.md)
- [Operations & Runbooks](../operations/index.md)
