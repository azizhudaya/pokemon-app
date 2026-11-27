import type { GameItem } from "./types";

// SV-legal held-item-eligible items. Excludes Mega Stones (Champions-only).
// Covers competitive VGC items common in Scarlet/Violet regulation sets.

export const SV_ITEMS: ReadonlyArray<GameItem> = [
  // Choice items
  { id: "choice-band", displayName: "Choice Band", category: "hold" },
  { id: "choice-specs", displayName: "Choice Specs", category: "hold" },
  { id: "choice-scarf", displayName: "Choice Scarf", category: "hold" },

  // Survival / bulk
  { id: "leftovers", displayName: "Leftovers", category: "hold" },
  { id: "focus-sash", displayName: "Focus Sash", category: "hold" },
  { id: "assault-vest", displayName: "Assault Vest", category: "hold" },
  { id: "eviolite", displayName: "Eviolite", category: "hold" },
  { id: "rocky-helmet", displayName: "Rocky Helmet", category: "hold" },
  { id: "black-sludge", displayName: "Black Sludge", category: "hold" },
  { id: "leftovers", displayName: "Leftovers", category: "hold" },
  { id: "shed-shell", displayName: "Shed Shell", category: "hold" },

  // Offensive
  { id: "life-orb", displayName: "Life Orb", category: "hold" },
  { id: "expert-belt", displayName: "Expert Belt", category: "hold" },
  { id: "wide-lens", displayName: "Wide Lens", category: "hold" },
  { id: "scope-lens", displayName: "Scope Lens", category: "hold" },
  { id: "muscle-band", displayName: "Muscle Band", category: "hold" },
  { id: "wise-glasses", displayName: "Wise Glasses", category: "hold" },
  { id: "loaded-dice", displayName: "Loaded Dice", category: "hold" },

  // Terrain / weather / speed
  { id: "terrain-extender", displayName: "Terrain Extender", category: "hold" },
  { id: "heat-rock", displayName: "Heat Rock", category: "hold" },
  { id: "damp-rock", displayName: "Damp Rock", category: "hold" },
  { id: "icy-rock", displayName: "Icy Rock", category: "hold" },
  { id: "smooth-rock", displayName: "Smooth Rock", category: "hold" },

  // Status protection
  { id: "safety-goggles", displayName: "Safety Goggles", category: "hold" },
  { id: "covert-cloak", displayName: "Covert Cloak", category: "hold" },
  { id: "clear-amulet", displayName: "Clear Amulet", category: "hold" },
  { id: "mental-herb", displayName: "Mental Herb", category: "hold" },
  { id: "lum-berry", displayName: "Lum Berry", category: "berry" },
  { id: "white-herb", displayName: "White Herb", category: "hold" },

  // Redirection / support
  { id: "eject-button", displayName: "Eject Button", category: "hold" },
  { id: "eject-pack", displayName: "Eject Pack", category: "hold" },
  { id: "red-card", displayName: "Red Card", category: "hold" },
  { id: "mirror-herb", displayName: "Mirror Herb", category: "hold" },
  { id: "adrenaline-orb", displayName: "Adrenaline Orb", category: "hold" },

  // Paradox / Gen 9 specific
  { id: "booster-energy", displayName: "Booster Energy", category: "hold" },

  // Orbs / specialty
  { id: "flame-orb", displayName: "Flame Orb", category: "hold" },
  { id: "toxic-orb", displayName: "Toxic Orb", category: "hold" },
  { id: "iron-ball", displayName: "Iron Ball", category: "hold" },
  { id: "lagging-tail", displayName: "Lagging Tail", category: "hold" },

  // Type-boosting plates/items
  { id: "charcoal", displayName: "Charcoal", category: "hold" },
  { id: "mystic-water", displayName: "Mystic Water", category: "hold" },
  { id: "magnet", displayName: "Magnet", category: "hold" },
  { id: "miracle-seed", displayName: "Miracle Seed", category: "hold" },
  { id: "never-melt-ice", displayName: "Never-Melt Ice", category: "hold" },
  { id: "silk-scarf", displayName: "Silk Scarf", category: "hold" },
  { id: "sharp-beak", displayName: "Sharp Beak", category: "hold" },
  { id: "soft-sand", displayName: "Soft Sand", category: "hold" },
  { id: "hard-stone", displayName: "Hard Stone", category: "hold" },
  { id: "silver-powder", displayName: "Silver Powder", category: "hold" },
  { id: "spell-tag", displayName: "Spell Tag", category: "hold" },
  { id: "twisted-spoon", displayName: "Twisted Spoon", category: "hold" },
  { id: "black-belt", displayName: "Black Belt", category: "hold" },
  { id: "black-glasses", displayName: "Black Glasses", category: "hold" },
  { id: "poison-barb", displayName: "Poison Barb", category: "hold" },
  { id: "dragon-fang", displayName: "Dragon Fang", category: "hold" },
  { id: "fairy-feather", displayName: "Fairy Feather", category: "hold" },
  { id: "metal-coat", displayName: "Metal Coat", category: "hold" },

  // Misc utility
  { id: "light-clay", displayName: "Light Clay", category: "hold" },
  { id: "shell-bell", displayName: "Shell Bell", category: "hold" },
  { id: "kings-rock", displayName: "King's Rock", category: "hold" },
  { id: "quick-claw", displayName: "Quick Claw", category: "hold" },
  { id: "bright-powder", displayName: "Bright Powder", category: "hold" },
  { id: "heavy-duty-boots", displayName: "Heavy-Duty Boots", category: "hold" },
  { id: "light-ball", displayName: "Light Ball", category: "hold" },
  { id: "thick-club", displayName: "Thick Club", category: "hold" },
  { id: "deep-sea-tooth", displayName: "Deep Sea Tooth", category: "hold" },
  { id: "deep-sea-scale", displayName: "Deep Sea Scale", category: "hold" },
  { id: "weakness-policy", displayName: "Weakness Policy", category: "hold" },

  // Berries — status cure
  { id: "sitrus-berry", displayName: "Sitrus Berry", category: "berry" },
  { id: "oran-berry", displayName: "Oran Berry", category: "berry" },
  { id: "leppa-berry", displayName: "Leppa Berry", category: "berry" },
  { id: "cheri-berry", displayName: "Cheri Berry", category: "berry" },
  { id: "chesto-berry", displayName: "Chesto Berry", category: "berry" },
  { id: "pecha-berry", displayName: "Pecha Berry", category: "berry" },
  { id: "rawst-berry", displayName: "Rawst Berry", category: "berry" },
  { id: "aspear-berry", displayName: "Aspear Berry", category: "berry" },
  { id: "persim-berry", displayName: "Persim Berry", category: "berry" },
  { id: "lum-berry", displayName: "Lum Berry", category: "berry" },

  // Berries — type resist (pinch)
  { id: "occa-berry", displayName: "Occa Berry", category: "berry" },
  { id: "passho-berry", displayName: "Passho Berry", category: "berry" },
  { id: "wacan-berry", displayName: "Wacan Berry", category: "berry" },
  { id: "rindo-berry", displayName: "Rindo Berry", category: "berry" },
  { id: "yache-berry", displayName: "Yache Berry", category: "berry" },
  { id: "chople-berry", displayName: "Chople Berry", category: "berry" },
  { id: "kebia-berry", displayName: "Kebia Berry", category: "berry" },
  { id: "shuca-berry", displayName: "Shuca Berry", category: "berry" },
  { id: "coba-berry", displayName: "Coba Berry", category: "berry" },
  { id: "payapa-berry", displayName: "Payapa Berry", category: "berry" },
  { id: "tanga-berry", displayName: "Tanga Berry", category: "berry" },
  { id: "charti-berry", displayName: "Charti Berry", category: "berry" },
  { id: "kasib-berry", displayName: "Kasib Berry", category: "berry" },
  { id: "haban-berry", displayName: "Haban Berry", category: "berry" },
  { id: "colbur-berry", displayName: "Colbur Berry", category: "berry" },
  { id: "babiri-berry", displayName: "Babiri Berry", category: "berry" },
  { id: "chilan-berry", displayName: "Chilan Berry", category: "berry" },
  { id: "roseli-berry", displayName: "Roseli Berry", category: "berry" },

  // Berries — stat boost
  { id: "liechi-berry", displayName: "Liechi Berry", category: "berry" },
  { id: "ganlon-berry", displayName: "Ganlon Berry", category: "berry" },
  { id: "salac-berry", displayName: "Salac Berry", category: "berry" },
  { id: "petaya-berry", displayName: "Petaya Berry", category: "berry" },
  { id: "apicot-berry", displayName: "Apicot Berry", category: "berry" },
  { id: "lansat-berry", displayName: "Lansat Berry", category: "berry" },
  { id: "starf-berry", displayName: "Starf Berry", category: "berry" },
  { id: "enigma-berry", displayName: "Enigma Berry", category: "berry" },
  { id: "micle-berry", displayName: "Micle Berry", category: "berry" },
  { id: "custap-berry", displayName: "Custap Berry", category: "berry" },
  { id: "jaboca-berry", displayName: "Jaboca Berry", category: "berry" },
  { id: "rowap-berry", displayName: "Rowap Berry", category: "berry" },
  { id: "kee-berry", displayName: "Kee Berry", category: "berry" },
  { id: "maranga-berry", displayName: "Maranga Berry", category: "berry" },
];
