/**
 * 2026-12-04, option B « Courbes »: the wallpaper of a hero without a photo, in both versions. Fine contour lines spreading
 * from the top right (where there is no text), white at 10 % over the brand gradient. Drawn once as SVG: wobbly rings around
 * one point, one drawing for desktop and a smaller one for phones.
 */
function contours(width: number, height: number, cx: number, cy: number, step: number, rings: number) {
  let paths = "";
  for (let i = 1; i <= rings; i++) {
    const r = i * step;
    let d = "";
    for (let angle = 0; angle <= 360; angle += 6) {
      const rad = (angle * Math.PI) / 180;
      const k = r * (1 + 0.08 * Math.sin(3 * rad + i * 0.7) + 0.05 * Math.cos(5 * rad - i * 0.4));
      d += `${angle ? "L" : "M"}${(cx + k * Math.cos(rad)).toFixed(1)} ${(cy + k * Math.sin(rad) * 0.8).toFixed(1)}`;
    }
    paths += `<path d='${d}Z'/>`;
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}'><g fill='none' stroke='white' stroke-opacity='0.1' stroke-width='1.3'>${paths}</g></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg).replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29")}")`;
}

const desktop = contours(1180, 460, 960, 90, 34, 16);
const phone = contours(375, 640, 300, 60, 26, 14);
/** Beside a photo (desktop): the rings spread from above the name, on the left, where the band stays blue. */
const besidePhoto = contours(1180, 460, 420, 40, 34, 16);

/** The wallpaper layer: put it first inside a positioned hero (with `isolation: isolate`), it sits behind the content. */
export const contourWallpaperSx = {
  position: "absolute",
  inset: 0,
  zIndex: -1,
  pointerEvents: "none",
  background: { xs: `${phone} no-repeat right top`, md: `${desktop} no-repeat right top` },
} as const;

/**
 * 2026-12-04: the same lines in the blue part of Version Hero’s banner when it has a photo (desktop only: the photo takes the
 * right side and dissolves into them; on phones the photo fills the top).
 */
export const contourBesidePhotoSx = {
  ...contourWallpaperSx,
  display: { xs: "none", md: "block" },
  background: `${besidePhoto} no-repeat left top`,
} as const;
