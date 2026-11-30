import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { loadTestRegulation } from "@/test-utils/regulation";
import { useMoves, usePickerEntries, useRosterSpecies, useSpecies } from "./hooks";

const fetchSpy = jest.fn(() => Promise.reject(new Error("no network in Champions")));

beforeAll(async () => {
  globalThis.fetch = fetchSpy as unknown as typeof fetch;
  await loadTestRegulation();
});

function run<T>(hook: () => T) {
  const client = new QueryClient();
  return renderHook(hook, {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  }).result.current;
}

afterEach(() => expect(fetchSpy).not.toHaveBeenCalled());

describe("Champions data hooks", () => {
  it("reads species from the regulation, without calling PokéAPI", () => {
    expect(run(() => useSpecies(6)).data?.displayName).toBe("Charizard");
    expect(run(() => useSpecies(null)).data).toBeUndefined();
    expect(run(() => useSpecies(150))).toEqual({ data: undefined, isLoading: false, isError: false });
  });

  it("reads a roster's species in slot order", () => {
    const entries = run(() => useRosterSpecies([445, null, 150, 6]));
    expect(entries.map((e) => e.data?.name)).toEqual(["garchomp", undefined, undefined, "charizard"]);
  });

  it("reads moves with Champions values", () => {
    const [slash, empty, unknown] = run(() => useMoves(["slash", null, "not-a-move"]));
    expect(slash.data).toMatchObject({ displayName: "Slash", power: 80 });
    expect(empty.data).toBeUndefined();
    expect(unknown).toEqual({ data: undefined, isLoading: false, isError: false });
  });

  it("lists regulation species for the picker, with one row per Mega", () => {
    const { entries } = run(() => usePickerEntries());
    const names = entries.map((e) => e.displayName);
    // 267 listed species and forms + the Meowstic female variant - 4 battle-only forms + 82 Megas.
    expect(entries).toHaveLength(267 + 1 - 4 + 82);
    expect(names).toEqual(expect.arrayContaining(["Rotom Wash", "Ninetales Alola", "Tauros Paldea Aqua"]));
    expect(names).not.toContain("Mewtwo");
    expect(names).not.toContain("Aegislash Blade");
    const charizard = names.indexOf("Charizard");
    expect(names.slice(charizard, charizard + 3)).toEqual(["Charizard", "Mega Charizard X", "Mega Charizard Y"]);
    expect(entries[charizard + 2]).toMatchObject({
      id: 6,
      name: "charizard",
      dexNo: 6,
      megaStone: "charizardite-y",
    });
    expect(new Set(entries.map((e) => e.key)).size).toBe(entries.length);
  });
});
