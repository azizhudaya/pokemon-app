import type { TeamTemplate, TeamSlot, GameMode } from "@/types/team";
import { SV_TEMPLATES } from "./sv-templates";
import { CHAMPIONS_TEMPLATES } from "./champions-templates";

export { SV_TEMPLATES } from "./sv-templates";
export { CHAMPIONS_TEMPLATES } from "./champions-templates";

export function slot(partial: Partial<TeamSlot>): TeamSlot {
  return {
    speciesId: null,
    speciesName: null,
    nickname: null,
    ability: null,
    item: null,
    teraType: null,
    moves: [null, null, null, null],
    nature: "Hardy",
    evPresetId: "custom",
    evs: { hp: 0, attack: 0, defense: 0, specialAttack: 0, specialDefense: 0, speed: 0 },
    level: 50,
    megaEvolved: false,
    ...partial,
  };
}

export function getTemplatesForMode(gameMode: GameMode): TeamTemplate[] {
  return gameMode === "champions" ? CHAMPIONS_TEMPLATES : SV_TEMPLATES;
}
