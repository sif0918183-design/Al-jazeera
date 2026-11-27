import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

let configured = false;

/**
 * sharp/librsvg render Arabic text through fontconfig/pango. On serverless hosts
 * the bundled fonts are not indexed, so we point fontconfig at the fonts we ship.
 */
export async function ensureFontConfig(): Promise<void> {
  if (configured || process.env.FONTCONFIG_FILE) {
    configured = true;
    return;
  }
  const fontDir = path.join(process.cwd(), 'assets', 'fonts');
  const cacheDir = path.join(os.tmpdir(), 'tj-fontcache');
  const configPath = path.join(os.tmpdir(), 'tj-fonts.conf');
  try {
    await fs.access(fontDir);
    await fs.mkdir(cacheDir, { recursive: true });
    await fs.writeFile(
      configPath,
      `<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig>
  <dir>${fontDir}</dir>
  <dir>/usr/share/fonts</dir>
  <cachedir>${cacheDir}</cachedir>
</fontconfig>`,
    );
    process.env.FONTCONFIG_FILE = configPath;
  } catch {
    // Fall back to the system font configuration.
  }
  configured = true;
}
