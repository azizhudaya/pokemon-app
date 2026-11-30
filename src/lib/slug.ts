/**
 * A display name in the saved kebab-case form ("King's Rock" → "kings-rock",
 * "Will-O-Wisp" → "will-o-wisp"). Matches PokeAPI slugs for moves, abilities
 * and items; scripts/gen-champions-data.mjs applies the same rule.
 */
export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’.:%]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
