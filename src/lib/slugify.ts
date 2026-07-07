/** Lowercases, strips non-alphanumerics to hyphens, and trims stray hyphens. Falls back to "room" if empty. */
export function slugify(input: string): string {
  const slug = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || "room";
}
