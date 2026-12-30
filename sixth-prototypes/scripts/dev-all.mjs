#!/usr/bin/env node
// Starts both prototype dev servers (Business :5181, Personal :5182) and stops both on Ctrl+C.
import { spawn } from 'node:child_process';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const apps = [
  ['business', 'dev:business'],
  ['personal', 'dev:personal'],
];

const children = apps.map(([name, script]) => {
  const child = spawn(npm, ['run', script], { stdio: ['ignore', 'pipe', 'pipe'] });
  const tag = `[${name}] `;
  child.stdout.on('data', (d) => process.stdout.write(tag + d.toString().replace(/\n(?!$)/g, `\n${tag}`)));
  child.stderr.on('data', (d) => process.stderr.write(tag + d.toString().replace(/\n(?!$)/g, `\n${tag}`)));
  child.on('exit', (code) => {
    if (code) console.error(`${tag}exited with ${code}`);
  });
  return child;
});

const stop = () => {
  for (const c of children) c.kill('SIGTERM');
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
