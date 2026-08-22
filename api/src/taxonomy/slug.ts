/**
 * Slugify supporting Arabic as a first-class case.
 *
 * `\p{L}` with the unicode flag keeps Arabic letters intact rather than
 * stripping them to an empty string — a naive /[^a-z0-9]/ slugifier turns
 * "سياسة" into "" and then every Arabic-named record collides on the same
 * empty slug. Falls back to a stable placeholder when a name is pure
 * punctuation.
 */
export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'untitled'
  );
}
