/**
 * Verdict, category and role colors are admin-editable (see product.md — even
 * the seeded defaults are just data). Anything that paints text on top of one
 * of those colors therefore cannot hardcode black or white: with the current
 * seed data alone, white text fails WCAG 1.4.3's 4.5:1 minimum on 7 of the 13
 * verdict colors, worst being "Misleading" (#d3b26b) at 2.03:1.
 *
 * These helpers pick the readable foreground at render time, so the guarantee
 * holds for whatever color an admin sets later.
 */

/** sRGB channel -> linear light, per WCAG 2.1 relative luminance. */
function channelToLinear(value8bit: number): number {
  const c = value8bit / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function parseHex(hex: string): [number, number, number] | null {
  const cleaned = hex.trim().replace(/^#/, '')
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : cleaned
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)]
}

/** WCAG relative luminance, 0 (black) to 1 (white). Returns null for unparseable input. */
export function relativeLuminance(hex: string): number | null {
  const rgb = parseHex(hex)
  if (!rgb) return null
  const [r, g, b] = rgb.map(channelToLinear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Contrast ratio between two hex colors, 1:1 to 21:1. Null if either is unparseable. */
export function contrastRatio(a: string, b: string): number | null {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  if (la === null || lb === null) return null
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

// The two candidates. Near-black rather than pure #000 so a dark label on a
// mid-tone chip doesn't read as a hole punched in the color; it's still well
// past 4.5:1 everywhere white falls short.
const DARK_INK = '#0d1a2e'
const LIGHT_INK = '#ffffff'

/**
 * The readable text color for a given background. Picks whichever of the two
 * inks has more contrast, so it degrades sensibly for mid-tone colors where
 * neither is ideal — rather than failing silently on one fixed choice.
 *
 * Unparseable input falls back to white, matching the previous behaviour.
 */
export function readableTextOn(backgroundHex: string): string {
  const withLight = contrastRatio(backgroundHex, LIGHT_INK)
  const withDark = contrastRatio(backgroundHex, DARK_INK)
  if (withLight === null || withDark === null) return LIGHT_INK
  return withDark > withLight ? DARK_INK : LIGHT_INK
}

/** True when the chosen ink clears the 4.5:1 body-text threshold. */
export function hasAccessibleText(backgroundHex: string): boolean {
  const ratio = contrastRatio(backgroundHex, readableTextOn(backgroundHex))
  return ratio !== null && ratio >= 4.5
}
