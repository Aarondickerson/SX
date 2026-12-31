#!/usr/bin/env node
// SX-DS-01 spacing audit. Lists, per file, classes that leave the token system:
//   arbitrary   — bracket values such as p-[14px], text-[13px], w-[340px]
//   off-scale   — Tailwind spacing steps off the 4/8 scale (0.5 1.5 2.5 3.5 7 9 11 13 …)
//   fixed-ctl   — hard-coded control heights (h-8 h-9 h-10 h-11 min-h-9 …) that bypass --control-h
//   type        — text sizes off the type scale (11 13 15 20 28 40 60 px): text-[17px], text-[10.5px],
//                 and Tailwind's own sizes (text-xs text-sm text-base text-lg …) instead of
//                 text-micro / caption / body / h3 / h2 / h1 / display / card-title / title
// Usage: node scripts/check-spacing.mjs [dir ...] [--json] [--fail-on=type,fixed-ctl]
//   (default dirs: apps/business/src apps/personal/src packages/design-system/src)
// Exits 0 (it reports) unless --fail-on names categories that have hits.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const args = process.argv.slice(2);
const json = args.includes('--json');
const dirs = args.filter((a) => !a.startsWith('--'));
const roots = dirs.length ? dirs : ['apps/business/src', 'apps/personal/src', 'packages/design-system/src'];
const failOn = (args.find((a) => a.startsWith('--fail-on=')) ?? '').slice('--fail-on='.length).split(',').filter(Boolean);

const SCALE = new Set(['0', 'px', '1', '2', '3', '4', '5', '6', '8', '10', '12', '16', '20', '24']);
const SPACING_PREFIX = '(?:-?m[trblxy]?|p[trblxy]?|gap(?:-[xy])?|space-[xy]|inset(?:-[xy])?|top|right|bottom|left|scroll-[mp][trblxy]?)';
const offScaleRe = new RegExp(`(?<![\\w-])${SPACING_PREFIX}-(\\d+(?:\\.\\d+)?)(?![\\w.])`, 'g');
const arbitraryRe = /(?<![\w-])[a-z][\w-]*-\[(-?\d+(?:\.\d+)?)(px|rem)\]/g;
const fixedCtlRe = /(?<![\w-])(?:min-)?h-(8|9|10|11|12)(?![\w.])/g;
const TYPE_PX = new Set([11, 13, 15, 20, 28, 40, 60]);
const arbitraryTextRe = /(?<![\w-])(?:[a-z-]+:)*text-\[(\d+(?:\.\d+)?)(px|rem)\]/g;
const twTextRe = /(?<![\w-])(?:[a-z-]+:)*text-(xs|sm|base|lg|xl|[2-9]xl)(?![\w-])/g;

function* walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(tsx|ts)$/.test(f) && !/\.test\./.test(f)) yield p;
  }
}

const report = [];
for (const root of roots) {
  for (const file of walk(root)) {
    const src = readFileSync(file, 'utf8');
    const hits = { arbitrary: [], 'off-scale': [], 'fixed-ctl': [], type: [] };
    for (const m of src.matchAll(arbitraryRe)) if (!/^text-\[/.test(m[0])) hits.arbitrary.push(m[0]);
    for (const m of src.matchAll(arbitraryTextRe)) {
      const px = m[2] === 'rem' ? Number(m[1]) * 16 : Number(m[1]);
      if (!TYPE_PX.has(px)) hits.type.push(m[0]);
    }
    for (const m of src.matchAll(twTextRe)) hits.type.push(m[0]);
    for (const m of src.matchAll(offScaleRe)) if (!SCALE.has(m[1])) hits['off-scale'].push(m[0]);
    for (const m of src.matchAll(fixedCtlRe)) hits['fixed-ctl'].push(m[0]);
    const total = Object.values(hits).reduce((n, a) => n + a.length, 0);
    if (total) report.push({ file: relative(process.cwd(), file), total, ...Object.fromEntries(Object.entries(hits).map(([k, v]) => [k, v.length])), examples: [...new Set(Object.values(hits).flat())].slice(0, 8) });
  }
}
report.sort((a, b) => b.total - a.total);

if (json) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const sum = (k) => report.reduce((n, r) => n + r[k], 0);
  console.log(`Spacing and type audit: ${report.length} files, ${sum('arbitrary')} arbitrary, ${sum('off-scale')} off-scale, ${sum('fixed-ctl')} fixed control heights, ${sum('type')} off-scale text sizes\n`);
  for (const r of report) console.log(`${String(r.total).padStart(4)}  ${r.file}  (arb ${r.arbitrary}, off ${r['off-scale']}, ctl ${r['fixed-ctl']}, type ${r.type})  ${r.examples.join(' ')}`);
}
const failing = failOn.filter((k) => report.some((r) => r[k] > 0));
if (failing.length) {
  console.error(`\nFailing on: ${failing.join(', ')}`);
  process.exit(1);
}
