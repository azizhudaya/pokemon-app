// Maps each Mega Stone ID → array of compatible base-form National Dex IDs.
// Charizardite X and Y both map to Charizard (6); the Mega form is resolved via
// mega-forms.ts using both stone ID and species ID together.
// Source: Bulbapedia + Serebii Champions pages (snapshot 2026-04-30)

export const MEGA_STONE_TO_SPECIES: Readonly<Record<string, number[]>> = {
  "abomasite": [460],        // Abomasnow
  "absolite": [359],         // Absol
  "aerodactylite": [142],    // Aerodactyl
  "aggronite": [306],        // Aggron
  "alakazite": [65],         // Alakazam
  "altarianite": [334],      // Altaria
  "ampharosite": [181],      // Ampharos
  "audinite": [531],         // Audino
  "banettite": [354],        // Banette
  "beedrillite": [15],       // Beedrill
  "blastoisinite": [9],      // Blastoise
  "cameruptite": [323],      // Camerupt
  "chandelurite": [609],     // Chandelure (Champions-exclusive Mega)
  "charizardite-x": [6],     // Charizard → Mega X
  "charizardite-y": [6],     // Charizard → Mega Y
  "chesnaughtite": [652],    // Chesnaught (Champions-exclusive Mega)
  "chimechite": [358],       // Chimecho (Champions-exclusive Mega)
  "clefablite": [36],        // Clefable (Champions-exclusive Mega)
  "crabominite": [760],      // Crabominable (Champions-exclusive Mega)
  "delphoxite": [655],       // Delphox (Champions-exclusive Mega)
  "dragoninite": [149],      // Dragonite (Champions-exclusive Mega)
  "drampanite": [780],       // Drampa (Champions-exclusive Mega)
  "emboarite": [500],        // Emboar (Champions-exclusive Mega)
  "excadrite": [530],        // Excadrill (Champions-exclusive Mega)
  "feraligite": [160],       // Feraligatr (Champions-exclusive Mega)
  "floettite": [670],        // Floette (Champions-exclusive Mega)
  "froslassite": [478],      // Froslass (Champions-exclusive Mega)
  "galladite": [475],        // Gallade
  "garchompite": [445],      // Garchomp
  "gardevoirite": [282],     // Gardevoir
  "gengarite": [94],         // Gengar
  "glalitite": [362],        // Glalie
  "glimmoranite": [970],     // Glimmora (Champions-exclusive Mega)
  "golurkite": [623],        // Golurk (Champions-exclusive Mega)
  "greninjite": [658],       // Greninja (Champions-exclusive Mega)
  "gyaradosite": [130],      // Gyarados
  "hawluchanite": [701],     // Hawlucha (Champions-exclusive Mega)
  "heracronite": [214],      // Heracross
  "houndoominite": [229],    // Houndoom
  "kangaskhanite": [115],    // Kangaskhan
  "lopunnite": [428],        // Lopunny
  "lucarionite": [448],      // Lucario
  "manectite": [310],        // Manectric
  "medichamite": [308],      // Medicham
  "meganiumite": [154],      // Meganium (Champions-exclusive Mega)
  "meowsticite": [678],      // Meowstic (Champions-exclusive Mega)
  "pidgeotite": [18],        // Pidgeot
  "pinsirite": [127],        // Pinsir
  "sablenite": [302],        // Sableye
  "scizorite": [212],        // Scizor
  "scovillainite": [952],    // Scovillain (Champions-exclusive Mega)
  "sharpedonite": [319],     // Sharpedo
  "skarmorite": [227],       // Skarmory (Champions-exclusive Mega)
  "slowbronite": [80],       // Slowbro
  "starminite": [121],       // Starmie (Champions-exclusive Mega)
  "steelixite": [208],       // Steelix
  "tyranitarite": [248],     // Tyranitar
  "venusaurite": [3],        // Venusaur
  "victreebelite": [71],     // Victreebel (Champions-exclusive Mega)
};

export function getCompatibleStones(speciesId: number): string[] {
  return Object.entries(MEGA_STONE_TO_SPECIES)
    .filter(([, ids]) => ids.includes(speciesId))
    .map(([stoneId]) => stoneId);
}

export function isCompatible(stoneId: string, speciesId: number): boolean {
  return MEGA_STONE_TO_SPECIES[stoneId]?.includes(speciesId) ?? false;
}
