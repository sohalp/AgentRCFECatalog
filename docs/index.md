# AgentRCFECatalog — Open Knowledge Format (OKF) Bundle

Welcome to the product, domain, data, and operations knowledge bundle for **AgentRCFECatalog** — California's agent-friendly Residential Care Facility for the Elderly (RCFE) directory and structured compliance engine.

This bundle follows the **Open Knowledge Format (OKF)** specification (`okf.md`): discrete Markdown concept files with structured YAML frontmatter (`type`, `provenance`, `trust`, `stale_after`) linked together into a human- and AI-agent-traversable knowledge graph.

## Knowledge Map

- [Product Strategy & Roadmap](./product/index.md) — Agent-first product vision, 4-phase roadmap, and monetization architecture.
- [California RCFE Domain & Compliance](./domain/index.md) — CDSS licensing rules, Title 22 citations, DHCS Medi-Cal ALW, and mandatory statutory guardrails.
- [Data Architecture & Pipeline](./data/index.md) — Canonical agent JSON schema, PostGIS tables, ingestion pipelines, and verified upstream data quirks.
- [Operations & Runbooks](./operations/index.md) — \$0 local-first deployment, CLI usage, daily scheduling (`launchd` & GitHub Actions), and alerting.
- [Bundle Changelog](./log.md) — Chronological record of documentation additions and revisions.

## Quick Orientation for AI Agents

1. Start with [Vision & Architecture](./product/vision-and-architecture.md) for product purpose and system boundaries.
2. Read [Compliance Guardrails](./domain/compliance-guardrails.md) before designing or invoking any referral, lead-routing, or monetization workflow.
3. Reference [Canonical Facility Schema](./data/canonical-facility-schema.md) for exact field semantics and deterministic provenance contracts.
