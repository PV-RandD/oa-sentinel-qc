import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { NATIVE_CACHE_DIR } from '../e2e/lib/paths.js';

type DemoMark = { label: string; atMs: number };
type Manifest = { videoPath: string; runId: string; courseTitle: string; marks: DemoMark[] };

const MANIFEST_PATH = path.resolve('.qc/quiz-demo-manifest.json');
const OUTPUT_DIR = path.resolve('qc-demo-videos');
const TAIL_MS = 5000;

// The Playwright-bundled ffmpeg is a minimal build (webm/vp8 capture only —
// no libx264, no subtitles/libass filter). This machine's toolchain runs
// inside WSL, but a full ffmpeg build only exists on the Windows side, so we
// resolve and invoke it through WSL's binfmt interop instead of installing
// anything new.
function resolveFfmpegExe(): string {
  let winPath: string;
  try {
    winPath = execFileSync('where.exe', ['ffmpeg.exe'], { encoding: 'utf8' }).split(/\r?\n/)[0].trim();
  } catch {
    throw new Error('Could not find ffmpeg.exe on the Windows PATH (where.exe found nothing). Install a full ffmpeg build on Windows, e.g. "winget install ffmpeg".');
  }
  if (!winPath) throw new Error('where.exe returned no match for ffmpeg.exe.');
  return execFileSync('wslpath', ['-u', winPath], { encoding: 'utf8' }).trim();
}

function toWindowsPath(posixPath: string): string {
  return execFileSync('wslpath', ['-w', posixPath], { encoding: 'utf8' }).trim();
}

function srtTimestamp(ms: number): string {
  const clamped = Math.max(0, Math.round(ms));
  const h = Math.floor(clamped / 3600000);
  const m = Math.floor((clamped % 3600000) / 60000);
  const s = Math.floor((clamped % 60000) / 1000);
  const msPart = clamped % 1000;
  const pad = (n: number, len = 2) => String(n).padStart(len, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(msPart, 3)}`;
}

function buildSrt(marks: DemoMark[]): string {
  return marks
    .map((mark, i) => {
      const start = mark.atMs;
      const end = i < marks.length - 1 ? marks[i + 1].atMs : mark.atMs + TAIL_MS;
      return `${i + 1}\n${srtTimestamp(start)} --> ${srtTimestamp(end)}\n${mark.label}\n`;
    })
    .join('\n');
}

// ffmpeg's `subtitles` filter treats ':' as an option separator and '\' as an
// escape char even inside quotes when the path is a Windows drive path — the
// standard workaround is forward slashes plus an escaped drive colon.
function ffmpegEscapePath(winPath: string): string {
  return winPath.replace(/\\/g, '/').replace(/:/g, '\\:');
}

// The spec records page.video().path() mid-test, which is the temporary
// staging path — Playwright's fixture teardown (after the test returns)
// finalizes and moves the file into the standard per-test output folder.
// Fall back to searching for it there if the manifest's path is stale.
function findFinalizedVideo(runId: string): string {
  const testResultsDir = path.join(NATIVE_CACHE_DIR, 'test-results');
  const matches: Array<{ file: string; mtime: number }> = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.toLowerCase().endsWith('.webm')) {
        matches.push({ file: full, mtime: fs.statSync(full).mtimeMs });
      }
    }
  };
  if (fs.existsSync(testResultsDir)) walk(testResultsDir);
  if (!matches.length) {
    throw new Error(`No .webm video found under ${testResultsDir} for run ${runId}.`);
  }
  matches.sort((a, b) => b.mtime - a.mtime);
  return matches[0].file;
}

function main(): void {
  if (!fs.existsSync(MANIFEST_PATH)) {
    throw new Error(`No demo manifest at ${MANIFEST_PATH}. Run "npm run demo:quiz" first.`);
  }
  const manifest: Manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  let videoPath = path.resolve(manifest.videoPath);
  if (!fs.existsSync(videoPath)) {
    console.log(`Manifest video path is stale (${videoPath}) — searching test-results for the finalized file...`);
    videoPath = findFinalizedVideo(manifest.runId);
  }

  const ffmpeg = resolveFfmpegExe();
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const srtPath = path.join(OUTPUT_DIR, `.tmp-${manifest.runId}.srt`);
  fs.writeFileSync(srtPath, buildSrt(manifest.marks), 'utf8');

  const outputName = `sentinel-quiz-demo-${manifest.runId}.mp4`;
  const outputPath = path.join(OUTPUT_DIR, outputName);

  const winVideo = toWindowsPath(videoPath);
  const winSrt = toWindowsPath(path.resolve(srtPath));
  const winOutput = toWindowsPath(outputPath);

  // Without PlayResX/PlayResY, libass guesses a small default canvas (e.g.
  // 384x288) and scales FontSize against THAT instead of the real 1440x900
  // video, rendering it roughly 4x too large. Pinning PlayRes to the actual
  // video size makes FontSize mean what it says.
  const subtitleFilter = `subtitles='${ffmpegEscapePath(winSrt)}':force_style='PlayResX=1440,PlayResY=900,FontSize=26,PrimaryColour=&H00FFFFFF,OutlineColour=&H99000000,BorderStyle=3,Outline=1,Shadow=0,MarginV=36,Alignment=2'`;

  console.log(`Rendering ${outputName} with burned-in subtitles...`);
  execFileSync(
    ffmpeg,
    [
      '-y',
      '-i', winVideo,
      '-vf', subtitleFilter,
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '20',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      '-an',
      winOutput,
    ],
    { stdio: 'inherit' },
  );

  fs.rmSync(srtPath, { force: true });
  console.log(`\nDone: ${outputPath}`);
}

main();
