import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const BRAND = path.join(process.cwd(), 'public', 'brand');
const SOURCE = path.join(BRAND, 'logo-original.jpg');

async function whiteMark(): Promise<Buffer> {
  const { data, info } = await sharp(SOURCE).flatten({ background: '#000000' }).greyscale().raw().toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < info.width * info.height; i += 1) {
    const value = data[i] ?? 0;
    rgba[i * 4] = 255;
    rgba[i * 4 + 1] = 255;
    rgba[i * 4 + 2] = 255;
    rgba[i * 4 + 3] = value;
  }
  return sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

async function main() {
  await fs.mkdir(BRAND, { recursive: true });

  const trimmed = await sharp(SOURCE).trim({ threshold: 12 }).toBuffer();
  await sharp(trimmed).png().toFile(path.join(BRAND, 'logo.png'));

  const mark = await whiteMark();
  await sharp(mark).trim({ threshold: 4 }).png().toFile(path.join(BRAND, 'logo-mark-light.png'));

  const markTrimmed = await sharp(mark).trim({ threshold: 4 }).toBuffer();
  const markMeta = await sharp(markTrimmed).metadata();

  for (const size of [192, 512]) {
    const inner = Math.round(size * 0.78);
    const resized = await sharp(markTrimmed).resize(inner, inner, { fit: 'contain' }).toBuffer();
    await sharp({ create: { width: size, height: size, channels: 4, background: '#0B0F0D' } })
      .composite([{ input: resized, gravity: 'center' }])
      .png()
      .toFile(path.join(BRAND, `icon-${size}.png`));
  }

  await fs.copyFile(path.join(BRAND, 'icon-512.png'), path.join(process.cwd(), 'app', 'icon.png')).catch(async () => {
    await fs.mkdir(path.join(process.cwd(), 'app'), { recursive: true });
    await fs.copyFile(path.join(BRAND, 'icon-512.png'), path.join(process.cwd(), 'app', 'icon.png'));
  });
  await fs.copyFile(path.join(BRAND, 'icon-192.png'), path.join(process.cwd(), 'app', 'apple-icon.png'));

  const ogMark = await sharp(markTrimmed).resize({ height: 330, fit: 'inside' }).toBuffer();
  const ogSvg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0F5132"/>
        <stop offset="55%" stop-color="#0B0F0D"/>
        <stop offset="100%" stop-color="#062718"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#g)"/>
    <circle cx="1050" cy="90" r="260" fill="#C8A24A" opacity="0.10"/>
    <circle cx="120" cy="600" r="220" fill="#3D8F68" opacity="0.18"/>
  </svg>`);
  await sharp(ogSvg)
    .composite([
      { input: ogMark, left: 820, top: 150 },
      {
        input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="760" height="400">
          <text x="700" y="135" font-family="Cairo" font-size="44" font-weight="700" fill="#F8F6F0" text-anchor="end">حركة التحرير</text>
          <text x="700" y="190" font-family="Cairo" font-size="44" font-weight="700" fill="#F8F6F0" text-anchor="end">وحماية السيادة</text>
          <text x="700" y="250" font-family="Cairo" font-size="34" fill="#C8A24A" text-anchor="end">ولاية الجزيرة</text>
          <text x="700" y="320" font-family="Cairo" font-size="30" fill="#E4E8E4" text-anchor="end">الجزيرة… أرض وكرامة</text>
        </svg>`),
        left: 60,
        top: 120,
      },
    ])
    .png()
    .toFile(path.join(BRAND, 'og-image.png'));

  console.log('Brand assets generated:', { logoWidth: markMeta.width, logoHeight: markMeta.height });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
