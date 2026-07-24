import fs from 'node:fs';
import path from 'node:path';

export type DemoMark = { label: string; atMs: number };

// Timestamps narration marks relative to when recording started, so a
// post-processing step can turn them into subtitle cues synced to the video.
export function newDemoClock() {
  const startedAt = Date.now();
  const marks: DemoMark[] = [];
  return {
    mark(label: string): void {
      marks.push({ label, atMs: Date.now() - startedAt });
    },
    marks,
  };
}

export function writeDemoManifest(manifestPath: string, data: Record<string, unknown>): void {
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(manifestPath, JSON.stringify(data, null, 2));
}
