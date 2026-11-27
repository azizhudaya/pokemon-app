export interface GameItem {
  id: string;
  displayName: string;
  category: "hold" | "mega-stone" | "berry";
}

export function itemSpriteUrl(id: string): string {
  const slug = id.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${slug}.png`;
}
