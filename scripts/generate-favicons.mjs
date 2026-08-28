import sharp from "sharp";
import toIco from "to-ico";
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";

const SRC = join(import.meta.dirname, "..", "src", "app");

const svgDfp = readFileSync(join(SRC, "favicon-dfp.svg"));
const svgD = readFileSync(join(SRC, "favicon-d.svg"));

async function generate() {
  // 16x16 — use "D" for legibility at tiny size
  await sharp(svgD)
    .resize(16, 16)
    .png()
    .toFile(join(SRC, "icon.png"));

  // 32x32 — use "DFP", still readable
  await sharp(svgDfp)
    .resize(32, 32)
    .png()
    .toFile(join(SRC, "icon@2x.png"));

  // 180x180 — apple-touch-icon
  await sharp(svgDfp)
    .resize(180, 180)
    .png()
    .toFile(join(SRC, "apple-touch-icon.png"));

  // 512x512 — PWA
  await sharp(svgDfp)
    .resize(512, 512)
    .png()
    .toFile(join(SRC, "icon-512.png"));

  // favicon.ico — multi-size (16, 32, 48)
  const icoSource = await sharp(svgDfp).resize(256, 256).png().toBuffer();
  const icoBuffer = await toIco(
    [icoSource],
    { resize: true, sizes: [16, 32, 48] }
  );
  writeFileSync(join(SRC, "favicon.ico"), icoBuffer);

  console.log("✓ favicon.ico (16+32+48)");
  console.log("✓ icon.png (16x16)");
  console.log("✓ icon@2x.png (32x32)");
  console.log("✓ apple-touch-icon.png (180x180)");
  console.log("✓ icon-512.png (512x512)");
}

generate().catch((err) => {
  console.error(err);
  process.exit(1);
});
