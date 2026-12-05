import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string";
import { z } from "zod";
import { POKEMON_TYPES } from "@/types/pokemon";
import type { GameMode, TeamSlot } from "@/types/team";

/**
 * Share-by-link codec (v3 priority 1, Tier A).
 *
 * A team travels in the URL *fragment* (`#t=…`), so it never reaches the
 * server, its logs, or Safe Browsing lookups. Decoding treats the fragment as
 * untrusted input: everything is schema-validated and bounded before it can
 * touch the store.
 */

export const SHARE_HASH_KEY = "t";
const SCHEMA_VERSION = 1;
/** Hard cap on the encoded fragment. A full 6-mon team is ~700–1,000 chars. */
export const MAX_ENCODED_LENGTH = 6000;

const NATURES = [
  "Adamant", "Modest", "Jolly", "Timid", "Bold", "Calm", "Impish",
  "Careful", "Brave", "Quiet", "Relaxed", "Sassy", "Hardy",
] as const;
const EV_PRESETS = [
  "fast-physical", "fast-special", "bulky-physical", "bulky-special", "custom",
] as const;

const shortText = z.string().max(64);
const ev = z.number().int().min(0).max(252);

// Compact wire format: short keys keep the compressed fragment small.
const WireSlot = z.object({
  i: z.number().int().min(0).max(100000),
  n: shortText.min(1),
  k: shortText.nullable().default(null),
  a: shortText.nullable().default(null),
  h: shortText.nullable().default(null),
  t: z.enum(POKEMON_TYPES).nullable().default(null),
  mv: z.array(shortText.nullable()).max(4).default([]),
  na: z.enum(NATURES).default("Hardy"),
  p: z.enum(EV_PRESETS).default("custom"),
  e: z.tuple([ev, ev, ev, ev, ev, ev]).default([0, 0, 0, 0, 0, 0]),
  l: z.number().int().min(1).max(100).default(50),
  x: z.boolean().default(false),
});

const WirePayload = z.object({
  v: z.literal(SCHEMA_VERSION),
  m: z.enum(["champions", "sv"]),
  s: z.array(WireSlot).max(6),
});

type WireSlotT = z.infer<typeof WireSlot>;

function toWire(slot: TeamSlot): WireSlotT {
  const { evs } = slot;
  return {
    i: slot.speciesId as number,
    n: slot.speciesName as string,
    k: slot.nickname,
    a: slot.ability,
    h: slot.item,
    t: slot.teraType,
    mv: slot.moves,
    na: slot.nature,
    p: slot.evPresetId,
    e: [evs.hp, evs.attack, evs.defense, evs.specialAttack, evs.specialDefense, evs.speed],
    l: slot.level,
    x: slot.megaEvolved ?? false,
  };
}

function fromWire(w: WireSlotT): TeamSlot {
  const moves = [...w.mv];
  while (moves.length < 4) moves.push(null);
  return {
    speciesId: w.i,
    speciesName: w.n,
    nickname: w.k,
    ability: w.a,
    item: w.h,
    teraType: w.t,
    moves,
    nature: w.na,
    evPresetId: w.p,
    evs: {
      hp: w.e[0],
      attack: w.e[1],
      defense: w.e[2],
      specialAttack: w.e[3],
      specialDefense: w.e[4],
      speed: w.e[5],
    },
    level: w.l,
    megaEvolved: w.x,
  };
}

/** Encodes the filled slots of a roster. Returns `null` for an empty team. */
export function encodeTeam(roster: TeamSlot[], gameMode: GameMode): string | null {
  const filled = roster.filter((s) => s.speciesId !== null && s.speciesName);
  if (filled.length === 0) return null;
  const payload = { v: SCHEMA_VERSION, m: gameMode, s: filled.map(toWire) };
  return compressToEncodedURIComponent(JSON.stringify(payload));
}

export type DecodeResult =
  | { ok: true; gameMode: GameMode; roster: TeamSlot[] }
  | { ok: false; reason: "missing" | "too-long" | "invalid" };

/** Decodes the value of the `t` fragment parameter. */
export function decodeTeam(encoded: string | null | undefined): DecodeResult {
  if (!encoded) return { ok: false, reason: "missing" };
  if (encoded.length > MAX_ENCODED_LENGTH) return { ok: false, reason: "too-long" };

  let json: unknown;
  try {
    const text = decompressFromEncodedURIComponent(encoded);
    if (!text) return { ok: false, reason: "invalid" };
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: "invalid" };
  }

  const parsed = WirePayload.safeParse(json);
  if (!parsed.success || parsed.data.s.length === 0) return { ok: false, reason: "invalid" };
  return { ok: true, gameMode: parsed.data.m, roster: parsed.data.s.map(fromWire) };
}

/** Reads `#t=…` from a location hash string (with or without the leading `#`). */
export function readShareParam(hash: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  return params.get(SHARE_HASH_KEY);
}

/**
 * Builds a share URL for the page the user is on (`origin + pathname`). A
 * Champions team carries its regulation (`?reg=m-c`), so it opens on the same
 * one for whoever follows the link.
 */
export function buildShareUrl(origin: string, pathname: string, encoded: string, regulationId?: string): string {
  const query = regulationId ? `?reg=${encodeURIComponent(regulationId)}` : "";
  return `${origin}${pathname}${query}#${SHARE_HASH_KEY}=${encoded}`;
}
