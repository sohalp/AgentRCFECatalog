import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mcpRoot = path.resolve(__dirname, "..");
const repoRoot = path.resolve(mcpRoot, "../..");
const entry = path.join(mcpRoot, "src/ui/rcfe-app-client.ts");
const outFile = path.join(mcpRoot, "src/ui/generated-app-html.ts");
const esbuildBin = path.join(repoRoot, "node_modules/.bin/esbuild");

const bundledJs = execFileSync(
  esbuildBin,
  [entry, "--bundle", "--minify", "--format=iife", "--platform=browser", "--target=es2020"],
  { encoding: "utf8", maxBuffer: 4 * 1024 * 1024 },
).replace(/<\/script>/gi, "<\\/script>");

const css = `:root{
  --ca-blue:#046B99;--ca-blue-hover:#035275;--ca-gold:#FDB81E;--ca-slate:#323A45;
  --ca-tint:#EEF8FB;--ca-mid:#87B8CE;
  --bg:var(--color-background-primary,#FAFAFA);
  --surface:var(--color-background-secondary,#FFFFFF);
  --subtle:var(--color-background-tertiary,#F4F7F9);
  --ink:var(--color-text-primary,#1F2229);
  --muted:var(--color-text-secondary,#55606B);
  --bd:var(--color-border-primary,#D4D9DE);
  --ok-bg:#E6F4EA;--ok-ink:#116638;--ok-bd:#A5D6B7;
  --warn-bg:#FEF6E0;--warn-ink:#7A4B00;--warn-bd:#E8B949;
  --err-bg:#FDECEC;--err-ink:#9E1B1B;--err-bd:#E5A0A0;
  --font:var(--font-sans,"Public Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif);
  --mono:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;
}
[data-theme="dark"]{
  --ca-tint:rgba(4,107,153,0.18);--ca-mid:rgba(135,184,206,0.45);
  --ok-bg:rgba(17,102,56,0.22);--ok-ink:#8EE0AF;--ok-bd:rgba(142,224,175,0.35);
  --warn-bg:rgba(180,83,9,0.22);--warn-ink:#FCD34D;--warn-bd:rgba(252,211,77,0.35);
  --err-bg:rgba(158,27,27,0.26);--err-ink:#FCA5A5;--err-bd:rgba(252,165,165,0.4);
}
*{box-sizing:border-box}
body{margin:0;padding:10px;background:var(--bg);color:var(--ink);font:14px/1.45 var(--font);-webkit-font-smoothing:antialiased}
.tabular{font-variant-numeric:tabular-nums}.mono{font-family:var(--mono);font-variant-numeric:tabular-nums}
.hdr{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;background:var(--ca-slate);color:#FFF;border-radius:6px;border-bottom:3px solid var(--ca-gold);margin-bottom:10px}
.hdr-left{display:flex;align-items:center;gap:10px}
.seal{width:30px;height:30px;border-radius:5px;background:var(--ca-blue);border:1.5px solid var(--ca-gold);display:grid;place-items:center;font-weight:800;font-size:12px;color:#FFF}
.title{font-weight:800;font-size:14.5px;line-height:1.2}
.sub{font-size:12px;color:#D0DAE3}
.hdr-actions{display:flex;align-items:center;gap:8px}
.prov-tag{font:600 11px var(--mono);color:var(--ca-gold)}
.toolbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{appearance:none;border:1px solid var(--bd);background:var(--surface);color:var(--ink);border-radius:4px;padding:4px 9px;font:600 12px var(--font);cursor:pointer}
.chip.is-on{background:var(--ca-blue);border-color:var(--ca-blue);color:#FFF}
.hint{font-size:12px;color:var(--muted)}
.list{display:flex;flex-direction:column;gap:8px}
.card,.panel{background:var(--surface);border:1px solid var(--bd);border-radius:6px;overflow:hidden}
.panel{padding:12px;margin-bottom:10px}
.card-alert{border-color:var(--err-bd)}
.card-top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:8px;padding:10px 12px 8px}
.panel .card-top{padding:0}
.card-main{min-width:0;flex:1 1 240px}
.name-link{appearance:none;background:none;border:none;padding:0;margin:0;text-align:left;font:800 15px/1.25 var(--font);color:var(--ca-blue);cursor:pointer}
.name-link:hover{text-decoration:underline;color:var(--ca-blue-hover)}
.name-link-sm{font-size:13px}
.addr{font-size:12px;color:var(--muted);margin-top:2px}
.badges{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.badge{display:inline-flex;align-items:center;padding:2px 7px;border-radius:4px;font-size:11.5px;font-weight:700;border:1px solid transparent;white-space:nowrap}
.badge-ok{background:var(--ok-bg);color:var(--ok-ink);border-color:var(--ok-bd)}
.badge-warn{background:var(--warn-bg);color:var(--warn-ink);border-color:var(--warn-bd)}
.badge-danger{background:var(--err-bg);color:var(--err-ink);border-color:var(--err-bd)}
.badge-alw{background:var(--ca-tint);color:var(--ca-blue);border-color:var(--ca-mid)}
.badge-neutral{background:var(--subtle);color:var(--muted);border-color:var(--bd)}
.badge-dist{background:var(--ca-slate);color:#FFF;font-family:var(--mono)}
.card-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;background:var(--subtle);border-top:1px solid var(--bd);padding:8px 12px}
.metrics{display:grid;grid-template-columns:repeat(5,minmax(58px,auto));gap:6px 12px}
.mk{display:block;font-size:10.5px;font-weight:600;color:var(--muted)}
.mv{font-size:12.5px;font-weight:700}
.good{color:var(--ok-ink)}.bad{color:var(--err-ink)}
.row-acts{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.btn{appearance:none;border-radius:4px;font:700 12.5px var(--font);padding:6px 11px;cursor:pointer;border:1.5px solid transparent}
.btn-xs{padding:4px 9px;font-size:12px}
.btn-pri{background:var(--ca-blue);border-color:var(--ca-blue);color:#FFF}
.btn-pri:hover{background:var(--ca-blue-hover);border-color:var(--ca-blue-hover)}
.btn-sec{background:var(--surface);border-color:var(--bd);color:var(--ink)}
.btn-sec:hover{border-color:var(--ca-blue);color:var(--ca-blue)}
.link-btn{appearance:none;background:none;border:none;padding:2px 4px;font:700 12px var(--font);color:var(--ca-blue);cursor:pointer}
.link-btn:hover{text-decoration:underline}
.inline-warn,.banner-alert{background:var(--err-bg);color:var(--err-ink);border-top:1px solid var(--err-bd);padding:6px 12px;font-size:12px;font-weight:600}
.banner-alert{border:1.5px solid var(--err-bd);border-radius:6px;margin-bottom:10px;padding:9px 12px}
.dossier-h{margin:0;font-size:17px;font-weight:800;line-height:1.2}
.kpi-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:12px;padding-top:10px;border-top:1px solid var(--bd)}
.kpi-v{display:block;font-size:17px;font-weight:800;margin-top:2px}
.sec-h{margin:0 0 6px;font-size:14px;font-weight:800}
.notes{margin:4px 0 0;padding-left:18px;font-size:12.5px}.notes li{margin-bottom:4px}
.visits-line{margin-top:10px;padding-top:8px;border-top:1px solid var(--bd);font-size:12px;color:var(--muted)}
.muted,.empty{color:var(--muted);font-size:13px}
.empty{background:var(--surface);border:1px solid var(--bd);border-radius:6px;padding:14px;text-align:center}
.table-wrap{overflow-x:auto;border:1px solid var(--bd);border-radius:6px;background:var(--surface)}
.cmp-table{width:100%;border-collapse:collapse;font-size:12.5px}
.cmp-table th,.cmp-table td{padding:7px 10px;border-bottom:1px solid var(--bd);text-align:left;vertical-align:top}
.cmp-table thead th{background:var(--ca-tint);border-bottom:2px solid var(--ca-mid)}
.cmp-table tbody th{background:var(--subtle);font-weight:700;white-space:nowrap;width:150px}
.th-sub{font-size:11px;font-weight:500;color:var(--muted);margin-top:2px}
@media(max-width:540px){.metrics{grid-template-columns:repeat(3,minmax(0,1fr))}.kpi-strip{grid-template-columns:repeat(2,minmax(0,1fr))}}`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>California RCFE Catalog — Interactive Compliance App</title>
<style>${css}</style>
</head>
<body>
<div id="app"></div>
<script>${bundledJs}</script>
</body>
</html>`;

const tsModule = `// Auto-generated by apps/mcp/scripts/build-mcp-app.mjs — do not edit by hand.
export const RCFE_MCP_APP_URI = "ui://rcfe/catalog-app.html";
export const RCFE_MCP_APP_MIME_TYPE = "text/html;profile=mcp-app";
export const RCFE_MCP_APP_HTML = ${JSON.stringify(html)};
`;

fs.writeFileSync(outFile, tsModule, "utf8");
console.log(`Built ${path.relative(repoRoot, outFile)} (${html.length} bytes HTML, ${bundledJs.length} bytes JS)`);
