/**
 * Deterministic generative cover art.
 *
 * Every content record in the dataset has `coverImageUrl: null`, which meant
 * ContentCard's whole text-over-image treatment never rendered — every card on
 * every listing fell back to the same flat navy tile with "VAR" on it. Until
 * real photography exists (Phase 2+, DigitalOcean Spaces), this stands in:
 * a layered geometric composition in the brand palette, seeded from the
 * record's own slug so each item gets a distinct but consistent image, and the
 * same item looks the same on every visit and in both languages.
 *
 * Deliberately abstract rather than photographic — a fact-checking archive
 * shouldn't imply a photo it doesn't have. No network, no assets, no layout
 * shift, works offline and over a tunnel.
 */

// FNV-1a. Small, fast, and well-distributed for short strings — we only need
// stable pseudo-randomness per slug, not cryptographic quality.
function hashSeed(seed: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** Deterministic 0..1 sequence from one seed. */
function makeRandom(seed: number) {
  let state = seed || 1
  return function next(): number {
    // xorshift32
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    state >>>= 0
    return state / 0xffffffff
  }
}

interface CoverArtProps {
  /** Stable per-record string — slug or id. Same seed always yields the same art. */
  seed: string
  className?: string
}

export function CoverArt({ seed, className }: CoverArtProps) {
  const rand = makeRandom(hashSeed(seed))

  // Composition constants, chosen so every generated variant stays on-brand:
  // navy ground, gold as the single accent, one orange note at most.
  const navy = '#112445'
  const navyDeep = '#0b1526'
  const gold = '#d3b26b'
  const orange = '#fd5001'

  const gradientAngle = Math.round(rand() * 360)
  const ringCount = 2 + Math.floor(rand() * 3) // 2–4
  const barCount = 3 + Math.floor(rand() * 4) // 3–6
  const useOrange = rand() > 0.68
  const focusX = 22 + rand() * 56
  const focusY = 22 + rand() * 56
  const rotation = -18 + rand() * 36

  const uid = `cv${hashSeed(seed).toString(36)}`

  // Concentric rings — the recurring motif; reads as a target/verification mark.
  const rings = Array.from({ length: ringCount }, (_, i) => ({
    r: 12 + i * (7 + rand() * 9),
    opacity: 0.5 - i * 0.09,
    width: i === 0 ? 1.6 : 0.7,
  }))

  // Diagonal bars — the "record/document" layer behind the rings.
  const bars = Array.from({ length: barCount }, () => ({
    x: rand() * 100,
    w: 1.5 + rand() * 5,
    h: 40 + rand() * 70,
    opacity: 0.06 + rand() * 0.12,
  }))

  return (
    <svg
      className={className}
      viewBox="0 0 100 75"
      preserveAspectRatio="xMidYMid slice"
      role="presentation"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-ground`} gradientTransform={`rotate(${gradientAngle} 0.5 0.5)`}>
          <stop offset="0%" stopColor={navy} />
          <stop offset="100%" stopColor={navyDeep} />
        </linearGradient>
        <radialGradient id={`${uid}-bloom`} cx={`${focusX}%`} cy={`${focusY}%`} r="62%">
          <stop offset="0%" stopColor={gold} stopOpacity="0.42" />
          <stop offset="100%" stopColor={gold} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${uid}-clip`}>
          <rect width="100" height="75" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${uid}-clip)`}>
        <rect width="100" height="75" fill={`url(#${uid}-ground)`} />

        {/* Diagonal document bars */}
        <g transform={`rotate(${rotation} 50 37.5)`}>
          {bars.map((bar, i) => (
            <rect
              key={i}
              x={bar.x}
              y={37.5 - bar.h / 2}
              width={bar.w}
              height={bar.h}
              fill={gold}
              opacity={bar.opacity}
              rx={bar.w / 2}
            />
          ))}
        </g>

        {/* Gold bloom */}
        <rect width="100" height="75" fill={`url(#${uid}-bloom)`} />

        {/* Verification rings */}
        <g transform={`translate(${focusX} ${focusY})`}>
          {rings.map((ring, i) => (
            <circle
              key={i}
              r={ring.r}
              fill="none"
              stroke={gold}
              strokeWidth={ring.width}
              opacity={ring.opacity}
            />
          ))}
          <circle r="2.4" fill={gold} opacity="0.9" />
          {useOrange && <circle r="5.2" fill="none" stroke={orange} strokeWidth="1.1" opacity="0.75" />}
        </g>

        {/* Dot-grid texture, matching the brand surface treatment used site-wide */}
        <pattern id={`${uid}-dots`} width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="0.6" cy="0.6" r="0.35" fill="#ffffff" opacity="0.16" />
        </pattern>
        <rect width="100" height="75" fill={`url(#${uid}-dots)`} />
      </g>
    </svg>
  )
}
