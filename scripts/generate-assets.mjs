// node scripts/generate-assets.mjs
import { PNG } from 'pngjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(__dirname, '..', 'assets');

// ─── Helpers ──────────────────────────────────────────────────────────────────

const inCircle  = (x, y, cx, cy, r) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
const inEllipse = (x, y, cx, cy, rx, ry) => (x-cx)**2/rx**2 + (y-cy)**2/ry**2 <= 1;

const lerp = (a, b, t) => Math.round(a + (b - a) * t);

// Bilinear smoothing: return 0-1 based on distance from edge
const antialias = (dist, r, feather = 1.5) =>
  Math.max(0, Math.min(1, (r - dist) / feather));

// ─── Icon design (1024 × 1024) ───────────────────────────────────────────────

function generateIcon(size = 1024) {
  const png = new PNG({ width: size, height: size, filterType: -1 });
  const S = size;
  const sc = S / 1024; // scale factor

  // Design params (designed at 1024, scaled)
  const sunCX = Math.round(390 * sc), sunCY = Math.round(340 * sc), sunR = Math.round(170 * sc);

  const clouds = [
    { cx: Math.round(520 * sc), cy: Math.round(530 * sc), r: Math.round(170 * sc) },
    { cx: Math.round(375 * sc), cy: Math.round(555 * sc), r: Math.round(140 * sc) },
    { cx: Math.round(648 * sc), cy: Math.round(548 * sc), r: Math.round(132 * sc) },
  ];

  const drops = [
    { cx: Math.round(415 * sc), cy: Math.round(730 * sc) },
    { cx: Math.round(510 * sc), cy: Math.round(770 * sc) },
    { cx: Math.round(605 * sc), cy: Math.round(730 * sc) },
    { cx: Math.round(462 * sc), cy: Math.round(815 * sc) },
    { cx: Math.round(558 * sc), cy: Math.round(815 * sc) },
  ];
  const dropRX = Math.round(17 * sc), dropRY = Math.round(28 * sc);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const idx = (S * y + x) << 2;
      const t = y / S;

      // Background gradient: #1565C0 → #060B18
      let r = lerp(21, 6, t);
      let g = lerp(101, 11, t);
      let b = lerp(192, 24, t);
      let a = 255;

      const inCloud = clouds.some(c => inCircle(x, y, c.cx, c.cy, c.r));
      const inSun   = inCircle(x, y, sunCX, sunCY, sunR) && !inCloud;
      const inDrop  = drops.some(d => inEllipse(x, y, d.cx, d.cy, dropRX, dropRY));

      if (inSun) {
        r = 255; g = 200; b = 40;
      } else if (inCloud) {
        r = 245; g = 250; b = 255;
      } else if (inDrop) {
        r = 110; g = 180; b = 255;
      }

      png.data[idx]   = r;
      png.data[idx+1] = g;
      png.data[idx+2] = b;
      png.data[idx+3] = a;
    }
  }
  return png;
}

// ─── Android foreground (transparent bg, white icon centered) ────────────────

function generateAndroidForeground(size = 1024) {
  const png = new PNG({ width: size, height: size, filterType: -1 });
  const S = size;
  const sc = S / 1024;

  // Same layout but smaller, centered in the "safe zone" (66% of size)
  const offset = Math.round(170 * sc);
  const sunCX = Math.round(390 * sc - offset * 0.3), sunCY = Math.round(340 * sc);
  const sunR  = Math.round(130 * sc);

  const clouds = [
    { cx: Math.round(520 * sc), cy: Math.round(510 * sc), r: Math.round(130 * sc) },
    { cx: Math.round(400 * sc), cy: Math.round(535 * sc), r: Math.round(108 * sc) },
    { cx: Math.round(630 * sc), cy: Math.round(530 * sc), r: Math.round(102 * sc) },
  ];

  const drops = [
    { cx: Math.round(430 * sc), cy: Math.round(690 * sc) },
    { cx: Math.round(515 * sc), cy: Math.round(725 * sc) },
    { cx: Math.round(600 * sc), cy: Math.round(690 * sc) },
  ];
  const dropRX = Math.round(14 * sc), dropRY = Math.round(22 * sc);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const idx = (S * y + x) << 2;

      const inCloud = clouds.some(c => inCircle(x, y, c.cx, c.cy, c.r));
      const inSun   = inCircle(x, y, sunCX, sunCY, sunR) && !inCloud;
      const inDrop  = drops.some(d => inEllipse(x, y, d.cx, d.cy, dropRX, dropRY));

      if (inSun) {
        png.data[idx] = 255; png.data[idx+1] = 200; png.data[idx+2] = 40; png.data[idx+3] = 255;
      } else if (inCloud) {
        png.data[idx] = 245; png.data[idx+1] = 250; png.data[idx+2] = 255; png.data[idx+3] = 255;
      } else if (inDrop) {
        png.data[idx] = 130; png.data[idx+1] = 195; png.data[idx+2] = 255; png.data[idx+3] = 255;
      } else {
        png.data[idx] = 0; png.data[idx+1] = 0; png.data[idx+2] = 0; png.data[idx+3] = 0;
      }
    }
  }
  return png;
}

// ─── Splash icon (512 × 512 transparent) ─────────────────────────────────────

function generateSplashIcon(size = 512) {
  return generateAndroidForeground(size);
}

// ─── Write ────────────────────────────────────────────────────────────────────

function writePng(png, filePath) {
  return new Promise((resolve, reject) => {
    const buf = PNG.sync.write(png);
    fs.writeFile(filePath, buf, (err) => err ? reject(err) : resolve(filePath));
  });
}

(async () => {
  console.log('Generating assets…');

  await Promise.all([
    writePng(generateIcon(1024),              path.join(ASSETS, 'icon.png')),
    writePng(generateAndroidForeground(1024), path.join(ASSETS, 'android-icon-foreground.png')),
    writePng(generateIcon(1024),              path.join(ASSETS, 'android-icon-background.png')),
    writePng(generateSplashIcon(512),         path.join(ASSETS, 'splash-icon.png')),
    writePng(generateIcon(196),               path.join(ASSETS, 'favicon.png')),
  ]);

  console.log('✓ assets/icon.png (1024×1024)');
  console.log('✓ assets/android-icon-foreground.png');
  console.log('✓ assets/android-icon-background.png');
  console.log('✓ assets/splash-icon.png (512×512)');
  console.log('✓ assets/favicon.png (196×196)');
  console.log('Done.');
})();
