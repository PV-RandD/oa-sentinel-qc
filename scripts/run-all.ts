import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

type Tier = { id: string; command: string; status: 'passed'|'failed'|'blocked'; exitCode: number; durationMs: number };
const root = process.cwd();
const authFile = path.resolve('e2e/.auth/google-storage-state.json');
const commands = [
  { id: 'public-smoke', command: 'npm run test:smoke', needsAuth: false },
  { id: 'authenticated', command: 'npm run test:authenticated', needsAuth: true },
  { id: 'recorded-demo', command: 'npm run demo:record', needsAuth: true }
];
const tiers: Tier[] = [];

for (const item of commands) {
  if (item.needsAuth && !fs.existsSync(authFile)) {
    tiers.push({ id: item.id, command: item.command, status: 'blocked', exitCode: 2, durationMs: 0 });
    continue;
  }
  const started = Date.now();
  const result = spawnSync(item.command, { cwd: root, shell: true, stdio: 'inherit', env: process.env });
  tiers.push({
    id: item.id,
    command: item.command,
    status: result.status === 0 ? 'passed' : 'failed',
    exitCode: result.status ?? 1,
    durationMs: Date.now() - started
  });
}
const summary = {
  passed: tiers.filter(t => t.status === 'passed').length,
  failed: tiers.filter(t => t.status === 'failed').length,
  blocked: tiers.filter(t => t.status === 'blocked').length,
  verdict: tiers.some(t => t.status === 'failed') ? 'red' :
    tiers.some(t => t.status === 'blocked') ? 'green-with-blocked' : 'green'
};
const run = { schema: 'qc-run/v1', generatedAt: new Date().toISOString(), project: 'oa-sentinel-qc', tiers, summary };
fs.mkdirSync('.qc', { recursive: true });
fs.writeFileSync('.qc/qc-run.json', JSON.stringify(run, null, 2) + '\n');
console.log(JSON.stringify(summary, null, 2));
process.exitCode = summary.failed ? 1 : 0;
