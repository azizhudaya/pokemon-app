import { compressToEncodedURIComponent } from "lz-string";
import {
  buildShareUrl,
  decodeTeam,
  encodeTeam,
  MAX_ENCODED_LENGTH,
  readShareParam,
} from "./team-codec";
import type { TeamSlot } from "@/types/team";

function slot(overrides: Partial<TeamSlot> = {}): TeamSlot {
  return {
    speciesId: 987,
    speciesName: "flutter-mane",
    nickname: null,
    ability: "Protosynthesis",
    item: "Booster Energy",
    teraType: "fairy",
    moves: ["moonblast", "shadow-ball", "icy-wind", "protect"],
    nature: "Timid",
    evPresetId: "custom",
    evs: { hp: 4, attack: 0, defense: 0, specialAttack: 252, specialDefense: 0, speed: 252 },
    level: 50,
    megaEvolved: false,
    ...overrides,
  };
}

const empty = slot({ speciesId: null, speciesName: null });

describe("team codec", () => {
  it("round-trips a team and drops empty slots", () => {
    const roster = [slot(), empty, slot({ speciesId: 445, speciesName: "garchomp", megaEvolved: true, moves: ["earthquake", null, null, null] })];
    const encoded = encodeTeam(roster, "champions");
    expect(encoded).not.toBeNull();

    const result = decodeTeam(encoded);
    expect(result).toEqual({ ok: true, gameMode: "champions", roster: [roster[0], roster[2]] });
  });

  it("keeps a full 6-mon team well under the URL budget", () => {
    const encoded = encodeTeam(Array.from({ length: 6 }, () => slot()), "sv")!;
    expect(encoded.length).toBeLessThan(1500);
  });

  it("returns null for an empty team", () => {
    expect(encodeTeam([empty, empty], "sv")).toBeNull();
  });

  it("rejects missing, oversized, garbage, and schema-violating input", () => {
    expect(decodeTeam(null)).toEqual({ ok: false, reason: "missing" });
    expect(decodeTeam("x".repeat(MAX_ENCODED_LENGTH + 1))).toEqual({ ok: false, reason: "too-long" });
    expect(decodeTeam("not-lz-data!!")).toEqual({ ok: false, reason: "invalid" });

    const tampered = (payload: unknown) => compressToEncodedURIComponent(JSON.stringify(payload));
    const base = { i: 1, n: "pikachu" };
    expect(decodeTeam(tampered({ v: 2, m: "sv", s: [base] })).ok).toBe(false);
    expect(decodeTeam(tampered({ v: 1, m: "gen1", s: [base] })).ok).toBe(false);
    expect(decodeTeam(tampered({ v: 1, m: "sv", s: [{ ...base, e: [999, 0, 0, 0, 0, 0] }] })).ok).toBe(false);
    expect(decodeTeam(tampered({ v: 1, m: "sv", s: [{ ...base, n: "<img src=x onerror=alert(1)>".repeat(10) }] })).ok).toBe(false);
    expect(decodeTeam(tampered({ v: 1, m: "sv", s: Array(7).fill(base) })).ok).toBe(false);
    expect(decodeTeam(tampered({ v: 1, m: "sv", s: [] })).ok).toBe(false);
  });

  it("fills defaults for minimal slots", () => {
    const encoded = compressToEncodedURIComponent(JSON.stringify({ v: 1, m: "sv", s: [{ i: 25, n: "pikachu" }] }));
    const result = decodeTeam(encoded);
    expect(result.ok && result.roster[0]).toMatchObject({
      speciesName: "pikachu",
      moves: [null, null, null, null],
      nature: "Hardy",
      level: 50,
      megaEvolved: false,
    });
  });

  it("reads and builds the share fragment", () => {
    const url = buildShareUrl("https://app.afhs.my.id", "/vgc/champions/", "abc");
    expect(url).toBe("https://app.afhs.my.id/vgc/champions/#t=abc");
    expect(readShareParam("#t=abc")).toBe("abc");
    expect(readShareParam("")).toBeNull();
  });

  it("carries a Champions team's regulation in the query", () => {
    expect(buildShareUrl("https://app.afhs.my.id", "/vgc/champions/", "abc", "m-c")).toBe(
      "https://app.afhs.my.id/vgc/champions/?reg=m-c#t=abc",
    );
  });
});
