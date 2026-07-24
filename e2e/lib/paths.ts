import os from 'node:os';
import path from 'node:path';

// Under WSL, this project lives on the Windows drive (/mnt/c); writing large
// Playwright artifacts (trace.zip, video) there through the 9p bridge has
// been observed to hang/corrupt output. Both playwright.config.ts and the
// video-render script need this same location, hence the shared constant.
export const NATIVE_CACHE_DIR = path.join(os.homedir(), '.wsl-node-modules', 'oa-sentinel-qc-output');
