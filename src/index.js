/**
 * a11y-palette-fixer
 * WCAG 2.x contrast checker + minimal-change color fixer.
 * Zero dependencies. MIT License.
 *
 * Colors are accepted as:
 *   - hex strings: "#rgb", "#rrggbb", "#rrggbbaa" (alpha ignored), with or without "#"
 *   - rgb strings: "rgb(255, 0, 0)", "rgba(255, 0, 0, 0.5)" (alpha ignored)
 *   - hsl strings: "hsl(0, 100%, 50%)", "hsla(0, 100%, 50%, 0.5)" (alpha ignored)
 *   - objects: { r, g, b } with 0-255 channels, or { h, s, l } with h in degrees
 *     and s/l as fractions 0-1 (values > 1 are treated as percentages 0-100)
 */

/** Clamp a number into [min, max]. */
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Parse a color into { r, g, b } with integer channels 0-255.
 * @param {string|{r:number,g:number,b:number}|{h:number,s:number,l:number}} input
 * @returns {{r:number,g:number,b:number}}
 */
export function parseColor(input) {
  if (input == null) {
    throw new TypeError('parseColor: color is required');
  }

  if (typeof input === 'object') {
    if ('r' in input && 'g' in input && 'b' in input) {
      return {
        r: clamp(Math.round(Number(input.r)), 0, 255),
        g: clamp(Math.round(Number(input.g)), 0, 255),
        b: clamp(Math.round(Number(input.b)), 0, 255),
      };
    }
    if ('h' in input && 's' in input && 'l' in input) {
      const s = Number(input.s) > 1 ? Number(input.s) / 100 : Number(input.s);
      const l = Number(input.l) > 1 ? Number(input.l) / 100 : Number(input.l);
      return hslToRgb(Number(input.h), s, l);
    }
    throw new TypeError('parseColor: object must have {r,g,b} or {h,s,l}');
  }

  if (typeof input !== 'string') {
    throw new TypeError(`parseColor: unsupported color type: ${typeof input}`);
  }

  const str = input.trim().toLowerCase();

  // rgb() / rgba()
  let m = str.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*[\d.]+%?)?\s*\)$/);
  if (m) {
    return {
      r: clamp(Math.round(parseFloat(m[1])), 0, 255),
      g: clamp(Math.round(parseFloat(m[2])), 0, 255),
      b: clamp(Math.round(parseFloat(m[3])), 0, 255),
    };
  }

  // hsl() / hsla()
  m = str.match(/^hsla?\(\s*([\d.+-]+)(?:deg)?\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%(?:\s*,\s*[\d.]+%?)?\s*\)$/);
  if (m) {
    return hslToRgb(parseFloat(m[1]), parseFloat(m[2]) / 100, parseFloat(m[3]) / 100);
  }

  // hex
  const hex = str.replace(/^#/, '');
  if (/^[0-9a-f]{3}$/.test(hex)) {
    return {
      r: parseInt(hex[0] + hex[0], 16),
      g: parseInt(hex[1] + hex[1], 16),
      b: parseInt(hex[2] + hex[2], 16),
    };
  }
  if (/^[0-9a-f]{6}$/.test(hex) || /^[0-9a-f]{8}$/.test(hex)) {
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
    };
  }

  throw new TypeError(`parseColor: unrecognized color: "${input}"`);
}

/**
 * Convert HSL to RGB.
 * @param {number} h hue in degrees (any value, wrapped to 0-360)
 * @param {number} s saturation 0-1
 * @param {number} l lightness 0-1
 * @returns {{r:number,g:number,b:number}}
 */
export function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = clamp(s, 0, 1);
  l = clamp(l, 0, 1);
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r, g, b;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return {
    r: clamp(Math.round((r + m) * 255), 0, 255),
    g: clamp(Math.round((g + m) * 255), 0, 255),
    b: clamp(Math.round((b + m) * 255), 0, 255),
  };
}

/**
 * Convert RGB to HSL.
 * @param {{r:number,g:number,b:number}} rgb
 * @returns {{h:number,s:number,l:number}} h in degrees 0-360, s/l fractions 0-1
 */
export function rgbToHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h, s, l };
}

/** Format {r,g,b} as "#rrggbb". */
export function toHex({ r, g, b }) {
  const part = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`;
}

/**
 * WCAG 2.x relative luminance of a color, 0 (black) to 1 (white).
 * https://www.w3.org/TR/WCAG21/#dfn-relative-luminance
 */
export function relativeLuminance(color) {
  const { r, g, b } = parseColor(color);
  const channel = (v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/**
 * WCAG 2.x contrast ratio between two colors, 1 to 21.
 * Order does not matter.
 */
export function contrastRatio(colorA, colorB) {
  const lumA = relativeLuminance(colorA);
  const lumB = relativeLuminance(colorB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/** WCAG thresholds. Large text = >= 18pt, or >= 14pt bold. */
export const WCAG_THRESHOLDS = Object.freeze({
  AA: Object.freeze({ normal: 4.5, large: 3 }),
  AAA: Object.freeze({ normal: 7, large: 4.5 }),
});

/**
 * Check a foreground/background pair against WCAG AA and AAA.
 * @returns {{
 *   foreground: string, background: string, ratio: number,
 *   AA: {normal: boolean, large: boolean},
 *   AAA: {normal: boolean, large: boolean}
 * }}
 */
export function checkContrast(foreground, background) {
  const ratio = contrastRatio(foreground, background);
  return {
    foreground: toHex(parseColor(foreground)),
    background: toHex(parseColor(background)),
    ratio,
    AA: {
      normal: ratio >= WCAG_THRESHOLDS.AA.normal,
      large: ratio >= WCAG_THRESHOLDS.AA.large,
    },
    AAA: {
      normal: ratio >= WCAG_THRESHOLDS.AAA.normal,
      large: ratio >= WCAG_THRESHOLDS.AAA.large,
    },
  };
}

/**
 * Find the closest color to `foreground` (same hue and saturation, only
 * lightness adjusted) that reaches `target` contrast against `background`.
 *
 * Uses binary search on lightness in both directions (darker and lighter)
 * and returns whichever candidate changes lightness the least, so the fix
 * is minimal. If the foreground already meets the target it is returned
 * unchanged. If the target is impossible against this background (even pure
 * black/white at the same hue/saturation cannot reach it), the best
 * achievable color is returned with `achievable: false`.
 *
 * @param {string|object} foreground color to adjust
 * @param {string|object} background fixed background color
 * @param {number} [target=4.5] desired contrast ratio (e.g. 4.5 for AA normal)
 * @returns {{
 *   color: string, rgb: {r:number,g:number,b:number},
 *   ratio: number, target: number, achievable: boolean,
 *   changed: boolean, deltaLightness: number,
 *   original: string, background: string
 * }}
 */
export function fixColor(foreground, background, target = 4.5) {
  if (!(target > 1)) {
    throw new RangeError(`fixColor: target must be greater than 1, got ${target}`);
  }
  const fg = parseColor(foreground);
  const bg = parseColor(background);
  const original = toHex(fg);
  const backgroundHex = toHex(bg);
  const currentRatio = contrastRatio(fg, bg);

  if (currentRatio >= target) {
    return {
      color: original,
      rgb: fg,
      ratio: currentRatio,
      target,
      achievable: true,
      changed: false,
      deltaLightness: 0,
      original,
      background: backgroundHex,
    };
  }

  const { h, s, l } = rgbToHsl(fg);

  // Binary-search one direction. `bound` is the extreme lightness (0 or 1).
  // Contrast is monotonic as lightness moves away from the background's
  // lightness region toward either extreme, so bisection on the segment
  // [l, bound] finds the lightness closest to `l` that meets the target,
  // provided the extreme itself meets it.
  function searchDirection(bound) {
    const extreme = hslToRgb(h, s, bound);
    if (contrastRatio(extreme, bg) < target) return null;
    let lo = l; // known failing (or original)
    let hi = bound; // known passing
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (contrastRatio(hslToRgb(h, s, mid), bg) >= target) hi = mid;
      else lo = mid;
    }
    // Rounding to 8-bit channels can drop the ratio a hair below target;
    // nudge toward the extreme until the rounded color truly passes.
    let lightness = hi;
    let rgb = hslToRgb(h, s, lightness);
    const step = bound === 0 ? -0.001 : 0.001;
    while (contrastRatio(rgb, bg) < target && lightness > 0 && lightness < 1) {
      lightness = clamp(lightness + step, 0, 1);
      rgb = hslToRgb(h, s, lightness);
    }
    return { lightness, rgb, ratio: contrastRatio(rgb, bg) };
  }

  const darker = searchDirection(0);
  const lighter = searchDirection(1);
  const candidates = [darker, lighter].filter(Boolean);

  if (candidates.length === 0) {
    // Impossible target: return the extreme with the best achievable ratio.
    const black = hslToRgb(h, s, 0);
    const white = hslToRgb(h, s, 1);
    const blackRatio = contrastRatio(black, bg);
    const whiteRatio = contrastRatio(white, bg);
    const best = blackRatio >= whiteRatio
      ? { rgb: black, ratio: blackRatio, lightness: 0 }
      : { rgb: white, ratio: whiteRatio, lightness: 1 };
    return {
      color: toHex(best.rgb),
      rgb: best.rgb,
      ratio: best.ratio,
      target,
      achievable: false,
      changed: toHex(best.rgb) !== original,
      deltaLightness: Math.abs(best.lightness - l),
      original,
      background: backgroundHex,
    };
  }

  // Minimal change wins.
  candidates.sort(
    (a, b) => Math.abs(a.lightness - l) - Math.abs(b.lightness - l),
  );
  const best = candidates[0];
  return {
    color: toHex(best.rgb),
    rgb: best.rgb,
    ratio: best.ratio,
    target,
    achievable: true,
    changed: toHex(best.rgb) !== original,
    deltaLightness: Math.abs(best.lightness - l),
    original,
    background: backgroundHex,
  };
}

/**
 * Audit a palette: an array of foreground/background pairs.
 *
 * Each pair may be { foreground, background, name?, target? } or
 * { fg, bg, name?, target? }. `options.target` sets the default target
 * ratio for fixes (default 4.5, WCAG AA normal text).
 *
 * @param {Array<object>} pairs
 * @param {{target?: number}} [options]
 * @returns {{
 *   results: Array<object>, total: number, passing: number, failing: number
 * }} Each result: { name, foreground, background, ratio, target, pass,
 *    AA, AAA, fix } where `fix` is null when passing, otherwise the
 *    fixColor() result.
 */
export function auditPalette(pairs, options = {}) {
  if (!Array.isArray(pairs)) {
    throw new TypeError('auditPalette: pairs must be an array');
  }
  const defaultTarget = options.target ?? 4.5;

  const results = pairs.map((pair, index) => {
    const foreground = pair.foreground ?? pair.fg;
    const background = pair.background ?? pair.bg;
    if (foreground == null || background == null) {
      throw new TypeError(
        `auditPalette: pair at index ${index} needs foreground/fg and background/bg`,
      );
    }
    const target = pair.target ?? defaultTarget;
    const check = checkContrast(foreground, background);
    const pass = check.ratio >= target;
    return {
      name: pair.name ?? `pair-${index + 1}`,
      foreground: check.foreground,
      background: check.background,
      ratio: check.ratio,
      target,
      pass,
      AA: check.AA,
      AAA: check.AAA,
      fix: pass ? null : fixColor(foreground, background, target),
    };
  });

  const passing = results.filter((r) => r.pass).length;
  return {
    results,
    total: results.length,
    passing,
    failing: results.length - passing,
  };
}

export default {
  parseColor,
  hslToRgb,
  rgbToHsl,
  toHex,
  relativeLuminance,
  contrastRatio,
  checkContrast,
  fixColor,
  auditPalette,
  WCAG_THRESHOLDS,
};
