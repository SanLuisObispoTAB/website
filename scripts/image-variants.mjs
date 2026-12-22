#!/usr/bin/env node
/**
 * Writes the pre-sized WebP copies of every photo that `next/image` serves
 * (#304). Runs at the start of `npm run build`, here and on Vercel.
 *
 *   public/photos/x.jpg  ->  public/img/480/photos/x.jpg.webp  (and 828, 1600)
 *
 * The output is gitignored and rebuilt every time, so there is nothing to
 * remember: a photo added by hand, by photo-intake or by a board member at
 * /admin gets its copies on the next deploy. `src/lib/image-loader.ts` builds
 * the matching URLs; both read `src/lib/image-variants.json`.
 *
 * A failure here fails the build on purpose. The alternative is a deploy
 * whose photos 404, and a failed build leaves the last good site up.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");
const { widths, quality, outputDir, skipDirs } = JSON.parse(
  fs.readFileSync(path.join(ROOT, "src/lib/image-variants.json"), "utf8"),
);
const OUT = path.join(PUBLIC, outputDir);

// sharp is Next's own dependency, not ours, so resolve it from Next.
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");

const sources = fs
  .readdirSync(PUBLIC, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && /\.(jpe?g|png|webp)$/i.test(e.name))
  .map((e) => path.relative(PUBLIC, path.join(e.parentPath, e.name)))
  .filter((rel) => {
    const parts = rel.split(path.sep);
    // photos/originals holds local, gitignored photographer dumps.
    return !skipDirs.includes(parts[0]) && !rel.startsWith(path.join("photos", "originals"));
  });

// Only ever holds this script's output, so clearing it is safe, and it keeps
// copies of deleted photos from shipping.
fs.rmSync(OUT, { recursive: true, force: true });

const started = Date.now();
let bytes = 0;

async function convert(rel) {
  for (const width of widths) {
    const dest = path.join(OUT, String(width), `${rel}.webp`);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    try {
      const info = await sharp(path.join(PUBLIC, rel))
        .rotate() // apply EXIF orientation before the metadata is dropped
        .resize({ width, withoutEnlargement: true })
        .webp({ quality })
        .toFile(dest);
      bytes += info.size;
    } catch (err) {
      throw new Error(`${rel} at ${width}px: ${err.message}`, { cause: err });
    }
  }
}

const queue = [...sources];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let rel = queue.shift(); rel; rel = queue.shift()) await convert(rel);
  }),
);

console.log(
  `image-variants: ${sources.length} images x ${widths.length} widths, ` +
    `${(bytes / 1048576).toFixed(1)} MB in ${((Date.now() - started) / 1000).toFixed(1)}s`,
);
