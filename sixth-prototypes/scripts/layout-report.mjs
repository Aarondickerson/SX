#!/usr/bin/env node
// Summarises layout-report/results.jsonl (written by `npm run test:layout`) into
// layout-report/summary.md: per app, per check, each distinct issue with where it occurs.
import { readFileSync, writeFileSync } from 'node:fs';

// Argument: a density variant ("compact") or a .jsonl report path (business-routes.jsonl).
const arg = process.argv[2];
const file = arg?.endsWith('.jsonl') ? arg : null;
const variant = file ? null : arg;
const src = file ?? (variant ? `layout-report/results-${variant}.jsonl` : 'layout-report/results.jsonl');
const rows = readFileSync(src, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const norm = (d) => d.replace(/\d+px content in \d+px/, 'N px content').replace(/is \d+×(\d+)px/, 'is W×$1px').replace(/runs \d+px/, 'runs N px').replace(/\(\d+px in \d+px/, '(N px in M px');

let md = `# SX-DS-01 layout matrix results${variant ? ` (projected: data-density="${variant}" on the page)` : ''}\n\n${rows.length} runs (${file ? `${new Set(rows.map((r) => r.route)).size} routes` : '2 apps × 5 routes'} × 5 widths × Sixth panel closed/open).\n\n`;
md += '| App | Runs | Clean runs | Overflow | Clipped | Control height | Focus visible |\n|---|---|---|---|---|---|---|\n';
const apps = [...new Set(rows.map((r) => r.app))];
for (const app of apps) {
  const rs = rows.filter((r) => r.app === app);
  const n = (c) => rs.filter((r) => r.violations.some((v) => v.check === c)).length;
  md += `| ${app} | ${rs.length} | ${rs.filter((r) => r.violations.length === 0).length} | ${n('overflow')} | ${n('clipped')} | ${n('control-height')} | ${n('focus-visible')} |\n`;
}
for (const app of apps) {
  md += `\n## ${app}\n`;
  const rs = rows.filter((r) => r.app === app);
  const unreachable = rs.filter((r) => /unreachable/.test(r.panel));
  if (unreachable.length) md += `\nSixth panel state could not be reached in ${unreachable.length} runs: ${[...new Set(unreachable.map((r) => `${r.width}px ${r.panel}`))].join(', ')}.\n`;
  md += `\nNav state observed: ${[...new Set(rs.map((r) => `${r.width}px ${r.nav}`))].join(', ')}.\n`;
  for (const check of ['overflow', 'clipped', 'control-height', 'focus-visible']) {
    const map = new Map();
    for (const r of rs) for (const v of r.violations.filter((x) => x.check === check)) {
      const k = norm(v.detail);
      if (!map.has(k)) map.set(k, new Set());
      map.get(k).add(`${r.route} @${r.width}${r.panel === 'open' ? '+panel' : ''}`);
    }
    if (!map.size) continue;
    md += `\n### ${check} (${map.size} distinct)\n\n`;
    for (const [k, where] of [...map.entries()].sort((a, b) => b[1].size - a[1].size)) {
      const w = [...where];
      md += `- ${k} — ${w.length} runs: ${w.slice(0, 6).join(', ')}${w.length > 6 ? ', …' : ''}\n`;
    }
  }
}
writeFileSync(file ? file.replace(/\.jsonl$/, '.summary.md') : variant ? `layout-report/summary-${variant}.md` : 'layout-report/summary.md', md);
console.log(md.split('\n').slice(0, 8).join('\n'));
