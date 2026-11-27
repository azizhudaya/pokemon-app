import type { PokemonType } from "@/types/pokemon";
import type { BaseStats } from "@/types/pokemon";

// Mega Sol, Dragonize, Piercing Drill, Spicy Spray are new abilities
// introduced for Champions-exclusive Mega Evolutions (Serebii 2026-04-30).
export interface MegaForm {
  speciesId: number;
  megaStoneId: string;
  types: [PokemonType, PokemonType?];
  ability: string;
  baseStats: BaseStats;
}

export const MEGA_FORMS: ReadonlyArray<MegaForm> = [
  // ─── Classic Megas (from Gen 6/7) ─────────────────────────────────────────
  {
    speciesId: 460, megaStoneId: "abomasite",
    types: ["grass", "ice"], ability: "snow-warning",
    baseStats: { hp: 90, attack: 132, defense: 105, specialAttack: 132, specialDefense: 105, speed: 30 },
  },
  {
    speciesId: 359, megaStoneId: "absolite",
    types: ["dark"], ability: "magic-bounce",
    baseStats: { hp: 65, attack: 150, defense: 60, specialAttack: 115, specialDefense: 60, speed: 115 },
  },
  {
    speciesId: 142, megaStoneId: "aerodactylite",
    types: ["rock", "flying"], ability: "tough-claws",
    baseStats: { hp: 80, attack: 135, defense: 85, specialAttack: 70, specialDefense: 95, speed: 150 },
  },
  {
    speciesId: 306, megaStoneId: "aggronite",
    types: ["steel"], ability: "filter",
    baseStats: { hp: 70, attack: 140, defense: 230, specialAttack: 60, specialDefense: 80, speed: 50 },
  },
  {
    speciesId: 65, megaStoneId: "alakazite",
    types: ["psychic"], ability: "trace",
    baseStats: { hp: 55, attack: 50, defense: 65, specialAttack: 175, specialDefense: 95, speed: 150 },
  },
  {
    speciesId: 334, megaStoneId: "altarianite",
    types: ["dragon", "fairy"], ability: "pixilate",
    baseStats: { hp: 75, attack: 110, defense: 110, specialAttack: 110, specialDefense: 105, speed: 80 },
  },
  {
    speciesId: 181, megaStoneId: "ampharosite",
    types: ["electric", "dragon"], ability: "mold-breaker",
    baseStats: { hp: 90, attack: 95, defense: 105, specialAttack: 165, specialDefense: 110, speed: 45 },
  },
  {
    speciesId: 531, megaStoneId: "audinite",
    types: ["normal", "fairy"], ability: "healer",
    baseStats: { hp: 103, attack: 60, defense: 119, specialAttack: 80, specialDefense: 119, speed: 50 },
  },
  {
    speciesId: 354, megaStoneId: "banettite",
    types: ["ghost"], ability: "prankster",
    baseStats: { hp: 64, attack: 165, defense: 75, specialAttack: 93, specialDefense: 83, speed: 75 },
  },
  {
    speciesId: 15, megaStoneId: "beedrillite",
    types: ["bug", "poison"], ability: "adaptability",
    baseStats: { hp: 65, attack: 150, defense: 40, specialAttack: 15, specialDefense: 80, speed: 145 },
  },
  {
    speciesId: 9, megaStoneId: "blastoisinite",
    types: ["water"], ability: "mega-launcher",
    baseStats: { hp: 79, attack: 103, defense: 120, specialAttack: 135, specialDefense: 115, speed: 78 },
  },
  {
    speciesId: 323, megaStoneId: "cameruptite",
    types: ["fire", "ground"], ability: "sheer-force",
    baseStats: { hp: 70, attack: 120, defense: 100, specialAttack: 145, specialDefense: 105, speed: 20 },
  },
  {
    speciesId: 6, megaStoneId: "charizardite-x",
    types: ["fire", "dragon"], ability: "tough-claws",
    baseStats: { hp: 78, attack: 130, defense: 111, specialAttack: 130, specialDefense: 85, speed: 100 },
  },
  {
    speciesId: 6, megaStoneId: "charizardite-y",
    types: ["fire", "flying"], ability: "drought",
    baseStats: { hp: 78, attack: 104, defense: 78, specialAttack: 159, specialDefense: 115, speed: 100 },
  },
  {
    speciesId: 475, megaStoneId: "galladite",
    types: ["psychic", "fighting"], ability: "inner-focus",
    baseStats: { hp: 68, attack: 165, defense: 95, specialAttack: 65, specialDefense: 115, speed: 110 },
  },
  {
    speciesId: 445, megaStoneId: "garchompite",
    types: ["dragon", "ground"], ability: "sand-force",
    baseStats: { hp: 108, attack: 170, defense: 115, specialAttack: 120, specialDefense: 95, speed: 92 },
  },
  {
    speciesId: 282, megaStoneId: "gardevoirite",
    types: ["psychic", "fairy"], ability: "pixilate",
    baseStats: { hp: 68, attack: 85, defense: 65, specialAttack: 165, specialDefense: 135, speed: 100 },
  },
  {
    speciesId: 94, megaStoneId: "gengarite",
    types: ["ghost", "poison"], ability: "shadow-tag",
    baseStats: { hp: 60, attack: 65, defense: 80, specialAttack: 170, specialDefense: 95, speed: 130 },
  },
  {
    speciesId: 362, megaStoneId: "glalitite",
    types: ["ice"], ability: "refrigerate",
    baseStats: { hp: 80, attack: 120, defense: 80, specialAttack: 120, specialDefense: 80, speed: 100 },
  },
  {
    speciesId: 130, megaStoneId: "gyaradosite",
    types: ["water", "dark"], ability: "mold-breaker",
    baseStats: { hp: 95, attack: 155, defense: 109, specialAttack: 70, specialDefense: 130, speed: 81 },
  },
  {
    speciesId: 214, megaStoneId: "heracronite",
    types: ["bug", "fighting"], ability: "skill-link",
    baseStats: { hp: 80, attack: 185, defense: 115, specialAttack: 40, specialDefense: 105, speed: 75 },
  },
  {
    speciesId: 229, megaStoneId: "houndoominite",
    types: ["fire", "dark"], ability: "solar-power",
    baseStats: { hp: 75, attack: 90, defense: 90, specialAttack: 140, specialDefense: 90, speed: 115 },
  },
  {
    speciesId: 115, megaStoneId: "kangaskhanite",
    types: ["normal"], ability: "parental-bond",
    baseStats: { hp: 105, attack: 125, defense: 100, specialAttack: 60, specialDefense: 100, speed: 100 },
  },
  {
    speciesId: 428, megaStoneId: "lopunnite",
    types: ["normal", "fighting"], ability: "scrappy",
    baseStats: { hp: 65, attack: 136, defense: 94, specialAttack: 54, specialDefense: 96, speed: 135 },
  },
  {
    speciesId: 448, megaStoneId: "lucarionite",
    types: ["fighting", "steel"], ability: "adaptability",
    baseStats: { hp: 70, attack: 145, defense: 88, specialAttack: 140, specialDefense: 70, speed: 112 },
  },
  {
    speciesId: 310, megaStoneId: "manectite",
    types: ["electric"], ability: "intimidate",
    baseStats: { hp: 70, attack: 75, defense: 80, specialAttack: 135, specialDefense: 80, speed: 135 },
  },
  {
    speciesId: 308, megaStoneId: "medichamite",
    types: ["psychic", "fighting"], ability: "pure-power",
    baseStats: { hp: 60, attack: 100, defense: 85, specialAttack: 80, specialDefense: 85, speed: 100 },
  },
  {
    speciesId: 18, megaStoneId: "pidgeotite",
    types: ["normal", "flying"], ability: "no-guard",
    baseStats: { hp: 83, attack: 80, defense: 80, specialAttack: 135, specialDefense: 80, speed: 121 },
  },
  {
    speciesId: 127, megaStoneId: "pinsirite",
    types: ["bug", "flying"], ability: "aerilate",
    baseStats: { hp: 65, attack: 155, defense: 120, specialAttack: 65, specialDefense: 90, speed: 105 },
  },
  {
    speciesId: 302, megaStoneId: "sablenite",
    types: ["dark", "ghost"], ability: "magic-bounce",
    baseStats: { hp: 50, attack: 85, defense: 125, specialAttack: 85, specialDefense: 115, speed: 20 },
  },
  {
    speciesId: 212, megaStoneId: "scizorite",
    types: ["bug", "steel"], ability: "technician",
    baseStats: { hp: 70, attack: 150, defense: 140, specialAttack: 65, specialDefense: 100, speed: 75 },
  },
  {
    speciesId: 319, megaStoneId: "sharpedonite",
    types: ["water", "dark"], ability: "strong-jaw",
    baseStats: { hp: 70, attack: 140, defense: 70, specialAttack: 110, specialDefense: 65, speed: 105 },
  },
  {
    speciesId: 80, megaStoneId: "slowbronite",
    types: ["water", "psychic"], ability: "shell-armor",
    baseStats: { hp: 95, attack: 75, defense: 180, specialAttack: 130, specialDefense: 80, speed: 30 },
  },
  {
    speciesId: 208, megaStoneId: "steelixite",
    types: ["steel", "ground"], ability: "sand-force",
    baseStats: { hp: 75, attack: 125, defense: 230, specialAttack: 55, specialDefense: 95, speed: 30 },
  },
  {
    speciesId: 248, megaStoneId: "tyranitarite",
    types: ["rock", "dark"], ability: "sand-stream",
    baseStats: { hp: 100, attack: 164, defense: 150, specialAttack: 95, specialDefense: 120, speed: 71 },
  },
  {
    speciesId: 3, megaStoneId: "venusaurite",
    types: ["grass", "poison"], ability: "thick-fat",
    baseStats: { hp: 80, attack: 100, defense: 123, specialAttack: 122, specialDefense: 120, speed: 80 },
  },

  // ─── Champions-exclusive Megas (best-effort data, verify against official) ─
  {
    speciesId: 609, megaStoneId: "chandelurite",
    types: ["fire", "ghost"], ability: "flash-fire",
    baseStats: { hp: 60, attack: 55, defense: 90, specialAttack: 175, specialDefense: 90, speed: 90 },
  },
  {
    speciesId: 652, megaStoneId: "chesnaughtite",
    types: ["grass", "fighting"], ability: "overgrow",
    baseStats: { hp: 88, attack: 127, defense: 122, specialAttack: 74, specialDefense: 112, speed: 72 },
  },
  {
    speciesId: 358, megaStoneId: "chimechite",
    types: ["psychic"], ability: "levitate",
    baseStats: { hp: 75, attack: 50, defense: 80, specialAttack: 115, specialDefense: 90, speed: 65 },
  },
  {
    speciesId: 36, megaStoneId: "clefablite",
    types: ["fairy"], ability: "magic-guard",
    baseStats: { hp: 95, attack: 80, defense: 83, specialAttack: 135, specialDefense: 95, speed: 60 },
  },
  {
    speciesId: 760, megaStoneId: "crabominite",
    types: ["ice", "fighting"], ability: "iron-fist",
    baseStats: { hp: 80, attack: 142, defense: 115, specialAttack: 60, specialDefense: 95, speed: 43 },
  },
  {
    speciesId: 655, megaStoneId: "delphoxite",
    types: ["fire", "psychic"], ability: "magician",
    baseStats: { hp: 75, attack: 69, defense: 82, specialAttack: 155, specialDefense: 110, speed: 114 },
  },
  {
    speciesId: 149, megaStoneId: "dragoninite",
    types: ["dragon", "flying"], ability: "multiscale",
    baseStats: { hp: 91, attack: 154, defense: 95, specialAttack: 134, specialDefense: 100, speed: 100 },
  },
  {
    speciesId: 780, megaStoneId: "drampanite",
    types: ["normal", "dragon"], ability: "sap-sipper",
    baseStats: { hp: 90, attack: 115, defense: 80, specialAttack: 115, specialDefense: 90, speed: 65 },
  },
  {
    speciesId: 500, megaStoneId: "emboarite",
    types: ["fire", "fighting"], ability: "reckless",
    baseStats: { hp: 110, attack: 143, defense: 75, specialAttack: 100, specialDefense: 75, speed: 72 },
  },
  {
    speciesId: 530, megaStoneId: "excadrite",
    types: ["ground", "steel"], ability: "piercing-drill",
    baseStats: { hp: 110, attack: 155, defense: 95, specialAttack: 65, specialDefense: 75, speed: 88 },
  },
  {
    speciesId: 160, megaStoneId: "feraligite",
    types: ["water", "dragon"], ability: "dragonize",
    baseStats: { hp: 85, attack: 155, defense: 100, specialAttack: 79, specialDefense: 83, speed: 78 },
  },
  {
    speciesId: 670, megaStoneId: "floettite",
    types: ["fairy"], ability: "flower-veil",
    baseStats: { hp: 74, attack: 65, defense: 67, specialAttack: 125, specialDefense: 128, speed: 92 },
  },
  {
    speciesId: 478, megaStoneId: "froslassite",
    types: ["ice", "ghost"], ability: "cursed-body",
    baseStats: { hp: 70, attack: 90, defense: 80, specialAttack: 120, specialDefense: 80, speed: 130 },
  },
  {
    speciesId: 970, megaStoneId: "glimmoranite",
    types: ["rock", "poison"], ability: "corrosion",
    baseStats: { hp: 83, attack: 55, defense: 120, specialAttack: 145, specialDefense: 120, speed: 82 },
  },
  {
    speciesId: 623, megaStoneId: "golurkite",
    types: ["ghost", "ground"], ability: "no-guard",
    baseStats: { hp: 89, attack: 154, defense: 85, specialAttack: 65, specialDefense: 85, speed: 55 },
  },
  {
    speciesId: 658, megaStoneId: "greninjite",
    types: ["water", "dark"], ability: "protean",
    baseStats: { hp: 72, attack: 115, defense: 67, specialAttack: 153, specialDefense: 71, speed: 142 },
  },
  {
    speciesId: 701, megaStoneId: "hawluchanite",
    types: ["fighting", "flying"], ability: "unburden",
    baseStats: { hp: 78, attack: 132, defense: 75, specialAttack: 74, specialDefense: 75, speed: 118 },
  },
  {
    speciesId: 154, megaStoneId: "meganiumite",
    types: ["grass"], ability: "mega-sol",
    baseStats: { hp: 80, attack: 82, defense: 120, specialAttack: 83, specialDefense: 120, speed: 80 },
  },
  {
    speciesId: 678, megaStoneId: "meowsticite",
    types: ["psychic"], ability: "prankster",
    baseStats: { hp: 74, attack: 48, defense: 76, specialAttack: 130, specialDefense: 95, speed: 114 },
  },
  {
    speciesId: 952, megaStoneId: "scovillainite",
    types: ["grass", "fire"], ability: "contrary",
    baseStats: { hp: 65, attack: 130, defense: 75, specialAttack: 130, specialDefense: 75, speed: 95 },
  },
  {
    speciesId: 227, megaStoneId: "skarmorite",
    types: ["steel", "flying"], ability: "sturdy",
    baseStats: { hp: 65, attack: 100, defense: 155, specialAttack: 50, specialDefense: 115, speed: 75 },
  },
  {
    speciesId: 121, megaStoneId: "starminite",
    types: ["water", "psychic"], ability: "analytic",
    baseStats: { hp: 60, attack: 75, defense: 85, specialAttack: 155, specialDefense: 85, speed: 115 },
  },
  {
    speciesId: 71, megaStoneId: "victreebelite",
    types: ["grass", "poison"], ability: "chlorophyll",
    baseStats: { hp: 80, attack: 120, defense: 75, specialAttack: 130, specialDefense: 70, speed: 90 },
  },
];

export function getMegaForm(
  speciesId: number,
  megaStoneId: string,
): MegaForm | undefined {
  return MEGA_FORMS.find(
    (f) => f.speciesId === speciesId && f.megaStoneId === megaStoneId,
  );
}
