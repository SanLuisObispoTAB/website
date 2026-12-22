import variants from "./image-variants.json";

/**
 * Points every `next/image` at a pre-sized static WebP instead of Vercel's
 * image optimizer (#304). `scripts/image-variants.mjs` writes those files
 * during `npm run build`; both sides read `image-variants.json`, so the URL
 * built here always names a file the script made.
 *
 * WHY: the optimizer's free tier has a "Cache Reads" meter that counts 8 KB
 * units, so one 80 KB photo costs about ten. Static files have no such meter.
 *
 * The top width is a ceiling, not a promise: the script never enlarges, so
 * the 1600 file of a 1200px photo is 1200px wide.
 */
export default function imageLoader({
  src,
  width,
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  // `next dev` doesn't run the script, so show the original. The query only
  // satisfies Next's check that a loader uses `width`.
  if (process.env.NODE_ENV !== "production") return `${src}?w=${width}`;

  const [, topDir] = src.split("/");
  const hasVariant =
    /^\/[^/].*\.(jpe?g|png|webp)$/i.test(src) &&
    !variants.skipDirs.includes(topDir);
  return hasVariant
    ? `/${variants.outputDir}/${width}${encodeURI(src)}.webp`
    : src;
}
