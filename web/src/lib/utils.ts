import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getInitials(name: string | null | undefined) {
  return name?.slice(0, 2)?.toUpperCase() ?? "?"
}

// Static (non-live-updating) relative time label, e.g. "3h ago" / "منذ 3 س".
// Used in compact staff-facing lists — not a ticking clock.
export function formatRelativeTime(iso: string, locale: "ar" | "en") {
  const diffMs = new Date(iso).getTime() - Date.now()
  const diffMinutes = Math.round(diffMs / 60000)
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" })

  const divisions: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, "minute"],
    [24, "hour"],
    [30, "day"],
    [12, "month"],
    [Number.POSITIVE_INFINITY, "year"],
  ]

  let value = diffMinutes
  for (const [amount, unit] of divisions) {
    if (Math.abs(value) < amount) {
      return rtf.format(Math.round(value), unit)
    }
    value = Math.trunc(value / amount)
  }
  return rtf.format(Math.round(value), "year")
}
