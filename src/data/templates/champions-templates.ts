import type { TeamTemplate, TeamSlot } from "@/types/team";

function slot(partial: Partial<TeamSlot>): TeamSlot {
  return {
    speciesId: null, speciesName: null, nickname: null, ability: null,
    item: null, teraType: null, moves: [null, null, null, null],
    nature: "Hardy", evPresetId: "custom",
    evs: { hp: 0, attack: 0, defense: 0, specialAttack: 0, specialDefense: 0, speed: 0 },
    level: 50, megaEvolved: false, ...partial,
  };
}

/**
 * Top-two teams from the Reg M-C Regional Championships (2027 season), taken
 * from the open team lists on Victory Road. Open team lists hide EVs, so those
 * are left at zero. When a team carries two Mega Stones, the one marked
 * `megaEvolved` is the Mega the team is built around.
 */
export const CHAMPIONS_TEMPLATES: TeamTemplate[] = [
  {
    id: "champ-2027-nice-1st-fontvieille",
    name: "Mega Raichu X Rain",
    gameMode: "champions",
    archetype: "Rain",
    description: "Louis Fontvieille · 1st, Nice Regionals (Oct 2026)",
    sourceUrl: "https://vrpastes.com/pTEJiTz5",
    strategyNote: "Pelipper's rain powers Swift Swim Basculegion and Electro Shot Archaludon, with Mega Raichu X on Fake Out and Feint support.",
    slots: [
      slot({ speciesId: 26, speciesName: "raichu", ability: "lightning-rod", item: "raichunite-x", nature: "Jolly", megaEvolved: true, moves: ["volt-tackle", "volt-switch", "feint", "fake-out"] }),
      slot({ speciesId: 768, speciesName: "golisopod", ability: "emergency-exit", item: "golisopite", nature: "Adamant", moves: ["leech-life", "iron-head", "sucker-punch", "protect"] }),
      slot({ speciesId: 1018, speciesName: "archaludon", ability: "stamina", item: "leftovers", nature: "Calm", moves: ["electro-shot", "dragon-pulse", "snarl", "protect"] }),
      slot({ speciesId: 279, speciesName: "pelipper", ability: "drizzle", item: "damp-rock", nature: "Bold", moves: ["weather-ball", "hurricane", "wide-guard", "helping-hand"] }),
      slot({ speciesId: 10248, speciesName: "basculegion-female", ability: "swift-swim", item: "focus-sash", nature: "Modest", moves: ["muddy-water", "shadow-ball", "ice-beam", "protect"] }),
      slot({ speciesId: 903, speciesName: "sneasler", ability: "unburden", item: "electric-seed", nature: "Adamant", moves: ["poison-jab", "close-combat", "swords-dance", "protect"] }),
    ],
  },
  {
    id: "champ-2027-nice-2nd-cunha",
    name: "Mega Garchomp Z Perish Trap",
    gameMode: "champions",
    archetype: "Perish Song",
    description: "Eduardo Cunha · 2nd, Nice Regionals (Oct 2026)",
    sourceUrl: "https://www.vrpastes.com/Q2c7BsIz",
    strategyNote: "Gengar and Primarina threaten Perish Song while Vivillon redirects and Garchomp Z fires special Dragon and Ground attacks.",
    slots: [
      slot({ speciesId: 812, speciesName: "rillaboom", ability: "grassy-surge", item: "miracle-seed", nature: "Sassy", moves: ["grassy-glide", "u-turn", "fake-out", "protect"] }),
      slot({ speciesId: 666, speciesName: "vivillon", ability: "compound-eyes", item: "focus-sash", nature: "Timid", moves: ["hurricane", "sleep-powder", "rage-powder", "protect"] }),
      slot({ speciesId: 727, speciesName: "incineroar", ability: "intimidate", item: "leftovers", nature: "Sassy", moves: ["flare-blitz", "parting-shot", "fake-out", "protect"] }),
      slot({ speciesId: 730, speciesName: "primarina", ability: "liquid-voice", item: "sitrus-berry", nature: "Quiet", moves: ["hyper-voice", "moonblast", "perish-song", "protect"] }),
      slot({ speciesId: 94, speciesName: "gengar", ability: "cursed-body", item: "gengarite", nature: "Modest", moves: ["shadow-ball", "perish-song", "sludge-bomb", "protect"] }),
      slot({ speciesId: 445, speciesName: "garchomp", ability: "rough-skin", item: "garchompite-z", nature: "Modest", megaEvolved: true, moves: ["draco-meteor", "earth-power", "power-gem", "protect"] }),
    ],
  },
  {
    id: "champ-2027-frankfurt-1st-rios",
    name: "Mega Garchomp Z Grassy Tailwind",
    gameMode: "champions",
    archetype: "Tailwind",
    description: "Eric Rios · 1st, Frankfurt Regionals (Sep 2026), 13-0",
    sourceUrl: "https://www.vrpastes.com/ID2hPw5c",
    strategyNote: "Volcarona sets Tailwind behind Rage Powder, Incineroar and Rillaboom pressure with Fake Out, and Garchomp Z or Nasty Plot Gholdengo clean up.",
    slots: [
      slot({ speciesId: 1000, speciesName: "gholdengo", ability: "good-as-gold", item: "life-orb", nature: "Modest", moves: ["make-it-rain", "shadow-ball", "nasty-plot", "protect"] }),
      slot({ speciesId: 637, speciesName: "volcarona", ability: "flame-body", item: "rocky-helmet", nature: "Timid", moves: ["overheat", "struggle-bug", "rage-powder", "tailwind"] }),
      slot({ speciesId: 445, speciesName: "garchomp", ability: "rough-skin", item: "garchompite-z", nature: "Modest", megaEvolved: true, moves: ["dragon-pulse", "earth-power", "power-gem", "protect"] }),
      slot({ speciesId: 727, speciesName: "incineroar", ability: "intimidate", item: "sitrus-berry", nature: "Impish", moves: ["fake-out", "flare-blitz", "darkest-lariat", "parting-shot"] }),
      slot({ speciesId: 812, speciesName: "rillaboom", ability: "grassy-surge", item: "miracle-seed", nature: "Adamant", moves: ["grassy-glide", "wood-hammer", "fake-out", "u-turn"] }),
      slot({ speciesId: 26, speciesName: "raichu", ability: "lightning-rod", item: "raichunite-y", nature: "Timid", moves: ["zap-cannon", "focus-blast", "fake-out", "protect"] }),
    ],
  },
  {
    id: "champ-2027-frankfurt-2nd-liu-li",
    name: "Mega Garchomp Z Sun Trick Room",
    gameMode: "champions",
    archetype: "Sun / Trick Room",
    description: "Sebastian Liu Li · 2nd, Frankfurt Regionals (Sep 2026)",
    sourceUrl: "https://www.vrpastes.com/NhlrlXgj",
    strategyNote: "Farigiraf sets Trick Room for Torkoal's sun-boosted Eruption, with Garchomp Z and Pixilate Sylveon adding spread damage.",
    slots: [
      slot({ speciesId: 981, speciesName: "farigiraf", ability: "armor-tail", item: "sitrus-berry", nature: "Sassy", moves: ["psychic", "trick-room", "helping-hand", "protect"] }),
      slot({ speciesId: 445, speciesName: "garchomp", ability: "rough-skin", item: "garchompite-z", nature: "Modest", megaEvolved: true, moves: ["draco-meteor", "flamethrower", "power-gem", "protect"] }),
      slot({ speciesId: 903, speciesName: "sneasler", ability: "unburden", item: "white-herb", nature: "Adamant", moves: ["close-combat", "gunk-shot", "fake-out", "protect"] }),
      slot({ speciesId: 324, speciesName: "torkoal", ability: "drought", item: "charcoal", nature: "Quiet", moves: ["eruption", "earth-power", "weather-ball", "protect"] }),
      slot({ speciesId: 700, speciesName: "sylveon", ability: "pixilate", item: "fairy-feather", nature: "Modest", moves: ["hyper-voice", "hyper-beam", "yawn", "detect"] }),
      slot({ speciesId: 727, speciesName: "incineroar", ability: "intimidate", item: "chople-berry", nature: "Adamant", moves: ["flare-blitz", "darkest-lariat", "parting-shot", "fake-out"] }),
    ],
  },
  {
    id: "champ-2027-brisbane-1st-singh",
    name: "Mega Charizard Y Rain-Sun",
    gameMode: "champions",
    archetype: "Sun / Rain",
    description: "Kiran Singh · 1st, Brisbane Regionals (Sep 2026)",
    sourceUrl: "https://vrpastes.com/4OR2JHdH",
    strategyNote: "Two weather setters behind Grimmsnarl's screens: Charizard Y's sun for Venusaur, Pelipper's rain for Archaludon's Electro Shot.",
    slots: [
      slot({ speciesId: 1018, speciesName: "archaludon", ability: "stamina", item: "leftovers", nature: "Calm", moves: ["electro-shot", "flash-cannon", "dragon-pulse", "protect"] }),
      slot({ speciesId: 279, speciesName: "pelipper", ability: "drizzle", item: "sitrus-berry", nature: "Bold", moves: ["hurricane", "weather-ball", "tailwind", "wide-guard"] }),
      slot({ speciesId: 861, speciesName: "grimmsnarl", ability: "prankster", item: "light-clay", nature: "Sassy", moves: ["spirit-break", "light-screen", "reflect", "parting-shot"] }),
      slot({ speciesId: 6, speciesName: "charizard", ability: "blaze", item: "charizardite-y", nature: "Timid", megaEvolved: true, moves: ["heat-wave", "weather-ball", "hurricane", "protect"] }),
      slot({ speciesId: 445, speciesName: "garchomp", ability: "rough-skin", item: "garchompite-z", nature: "Modest", moves: ["draco-meteor", "earth-power", "power-gem", "protect"] }),
      slot({ speciesId: 3, speciesName: "venusaur", ability: "chlorophyll", item: "focus-sash", nature: "Modest", moves: ["leaf-storm", "sludge-bomb", "sleep-powder", "protect"] }),
    ],
  },
  {
    id: "champ-2027-brisbane-2nd-sato",
    name: "Mega Floette Tailwind",
    gameMode: "champions",
    archetype: "Tailwind",
    description: "Haruki Sato · 2nd, Brisbane Regionals (Sep 2026)",
    sourceUrl: "https://vrpastes.com/VmT8Luin",
    strategyNote: "Mega Salamence sets Tailwind with Intimidate support, then Calm Mind Mega Floette, Kingambit and Last Respects Basculegion sweep.",
    slots: [
      slot({ speciesId: 10061, speciesName: "floette-eternal", ability: "flower-veil", item: "floettite", nature: "Modest", megaEvolved: true, moves: ["moonblast", "dazzling-gleam", "calm-mind", "protect"] }),
      slot({ speciesId: 983, speciesName: "kingambit", ability: "defiant", item: "chople-berry", nature: "Adamant", moves: ["kowtow-cleave", "sucker-punch", "iron-head", "protect"] }),
      slot({ speciesId: 902, speciesName: "basculegion-male", ability: "adaptability", item: "colbur-berry", nature: "Adamant", moves: ["last-respects", "wave-crash", "aqua-jet", "protect"] }),
      slot({ speciesId: 812, speciesName: "rillaboom", ability: "grassy-surge", item: "miracle-seed", nature: "Adamant", moves: ["grassy-glide", "fake-out", "wood-hammer", "high-horsepower"] }),
      slot({ speciesId: 373, speciesName: "salamence", ability: "intimidate", item: "salamencite", nature: "Modest", moves: ["flamethrower", "hyper-voice", "tailwind", "protect"] }),
      slot({ speciesId: 903, speciesName: "sneasler", ability: "poison-touch", item: "focus-sash", nature: "Jolly", moves: ["dire-claw", "close-combat", "fake-out", "protect"] }),
    ],
  },
  {
    id: "champ-2027-baltimore-1st-ugarte",
    name: "Mega Salamence Sand",
    gameMode: "champions",
    archetype: "Sand",
    description: "Joseph Ugarte · 1st, Baltimore Regionals (Sep 2026)",
    sourceUrl: "https://vrpastes.com/QGsL7HXz",
    strategyNote: "Tyranitar's sand powers Sand Rush Excadrill, Psychic Terrain blocks Fake Out, and Mega Salamence's Hyper Voice spreads damage.",
    slots: [
      slot({ speciesId: 530, speciesName: "excadrill", ability: "sand-rush", item: "focus-sash", nature: "Jolly", moves: ["iron-head", "high-horsepower", "rock-slide", "protect"] }),
      slot({ speciesId: 373, speciesName: "salamence", ability: "intimidate", item: "salamencite", nature: "Timid", megaEvolved: true, moves: ["hyper-voice", "draco-meteor", "flamethrower", "protect"] }),
      slot({ speciesId: 248, speciesName: "tyranitar", ability: "sand-stream", item: "tyranitarite", nature: "Jolly", moves: ["rock-slide", "knock-off", "low-kick", "protect"] }),
      slot({ speciesId: 876, speciesName: "indeedee-male", ability: "psychic-surge", item: "choice-scarf", nature: "Modest", moves: ["expanding-force", "mystical-fire", "trick", "protect"] }),
      slot({ speciesId: 823, speciesName: "corviknight", ability: "mirror-armor", item: "psychic-seed", nature: "Careful", moves: ["brave-bird", "power-trip", "bulk-up", "roost"] }),
      slot({ speciesId: 903, speciesName: "sneasler", ability: "unburden", item: "white-herb", nature: "Adamant", moves: ["dire-claw", "close-combat", "coaching", "protect"] }),
    ],
  },
  {
    id: "champ-2027-baltimore-2nd-subramanian",
    name: "Mega Charizard Y Weather Screens",
    gameMode: "champions",
    archetype: "Sun / Rain",
    description: "Aditya Subramanian · 2nd, Baltimore Regionals (Sep 2026), 12-1",
    sourceUrl: "https://vrpastes.com/TJhI1weX",
    strategyNote: "Grimmsnarl's screens and Farigiraf's Trick Room back two weather modes: Charizard Y sun or Politoed rain with Archaludon.",
    slots: [
      slot({ speciesId: 768, speciesName: "golisopod", ability: "emergency-exit", item: "golisopite", nature: "Adamant", moves: ["leech-life", "drill-run", "iron-head", "protect"] }),
      slot({ speciesId: 6, speciesName: "charizard", ability: "blaze", item: "charizardite-y", nature: "Timid", megaEvolved: true, moves: ["heat-wave", "hurricane", "weather-ball", "protect"] }),
      slot({ speciesId: 186, speciesName: "politoed", ability: "drizzle", item: "mystic-water", nature: "Modest", moves: ["muddy-water", "ice-beam", "weather-ball", "protect"] }),
      slot({ speciesId: 1018, speciesName: "archaludon", ability: "stamina", item: "leftovers", nature: "Bold", moves: ["dragon-pulse", "snarl", "electro-shot", "protect"] }),
      slot({ speciesId: 861, speciesName: "grimmsnarl", ability: "prankster", item: "light-clay", nature: "Sassy", moves: ["light-screen", "reflect", "parting-shot", "spirit-break"] }),
      slot({ speciesId: 981, speciesName: "farigiraf", ability: "armor-tail", item: "sitrus-berry", nature: "Bold", moves: ["psychic", "trick-room", "grass-knot", "protect"] }),
    ],
  },
];
