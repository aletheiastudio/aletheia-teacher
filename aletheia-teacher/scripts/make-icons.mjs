// Generates icon.png / icon.ico / favicon assets from the existing logo in resources/.
// The artwork is only cropped to the app tile and the white page outside the rounded corners made transparent.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'resources', 'AletheiaTeacher Logo.jpeg');

const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const lum = (i) => 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];

// 1. Bounding box of the dark tile
let minX = W, minY = H, maxX = 0, maxY = 0;
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (lum((y * W + x) * 3) < 90) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
}
const side = Math.max(maxX - minX + 1, maxY - minY + 1);
const cx = Math.round((minX + maxX) / 2);
const cy = Math.round((minY + maxY) / 2);
const left = Math.max(0, cx - Math.floor(side / 2));
const top = Math.max(0, cy - Math.floor(side / 2));
console.log(`Tile bbox ${minX},${minY} -> ${maxX},${maxY} (side ${side})`);

// 2. Crop to RGBA and flood-fill the light outside background from the corners to transparent
const cropped = await sharp(src)
  .extract({ left, top, width: side, height: side })
  .ensureAlpha()
  .raw()
  .toBuffer();
const px = cropped;
const S = side;
const seen = new Uint8Array(S * S);
const stack = [];
for (const [x, y] of [[0, 0], [S - 1, 0], [0, S - 1], [S - 1, S - 1]]) stack.push(y * S + x);
while (stack.length) {
  const p = stack.pop();
  if (seen[p]) continue;
  const i = p * 4;
  const l = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
  if (l < 150) continue;
  seen[p] = 1;
  px[i + 3] = 0;
  const x = p % S;
  const y = (p - x) / S;
  if (x > 0) stack.push(p - 1);
  if (x < S - 1) stack.push(p + 1);
  if (y > 0) stack.push(p - S);
  if (y < S - 1) stack.push(p + S);
}

const base = sharp(px, { raw: { width: S, height: S, channels: 4 } });
const out = (name) => join(root, name);
mkdirSync(out('resources'), { recursive: true });
mkdirSync(out('public'), { recursive: true });

const png1024 = await base.clone().resize(1024, 1024).png().toBuffer();
writeFileSync(out('resources/icon.png'), png1024);
writeFileSync(out('public/logo.png'), await base.clone().resize(512, 512).png().toBuffer());
writeFileSync(out('public/favicon.png'), await base.clone().resize(64, 64).png().toBuffer());

const sizes = [16, 24, 32, 48, 64, 128, 256];
const icoPngs = await Promise.all(
  sizes.map((s) => base.clone().resize(s, s).png().toBuffer()),
);
writeFileSync(out('resources/icon.ico'), await pngToIco(icoPngs));
console.log('Wrote resources/icon.png, resources/icon.ico, public/logo.png, public/favicon.png');
