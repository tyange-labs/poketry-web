import { describe, expect, it } from "vitest";
import type { EvolutionNode, Pokemon } from "./api";
import { chainOf, stageCount } from "./evolution";
import { filterPokemon } from "./search";
import { spriteUrls } from "./sprite";
import { addMember, parseTeam, replaceMember, teamSearch } from "./team";

const known = (id: number) => [6, 25, 10034, 445, 448, 130, 248].includes(id);

describe("team in URL", () => {
  it("keeps known unique ids in order, at most six", () => {
    expect(parseTeam("?ids=6,6,999,25,abc,-1,10034", known)).toEqual([6, 25, 10034]);
    expect(parseTeam("?ids=6,25,10034,445,448,130,248", known)).toHaveLength(6);
    expect(parseTeam("", known)).toEqual([]);
  });

  it("writes ids with readable commas and drops the param when empty", () => {
    expect(teamSearch("?x=1", [6, 25])).toBe("?x=1&ids=6,25");
    expect(teamSearch("?ids=6", [])).toBe("");
  });

  it("does not add duplicates or a seventh member", () => {
    expect(addMember([6], 6)).toEqual([6]);
    expect(addMember([1, 2, 3, 4, 5, 6], 7)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(addMember([6], 25)).toEqual([6, 25]);
  });

  it("replaces in place and refuses a member already in the team", () => {
    expect(replaceMember([6, 25, 130], 25, 448)).toEqual([6, 448, 130]);
    expect(replaceMember([6, 25], 25, 6)).toEqual([6, 25]);
  });
});

describe("evolution", () => {
  const leaf = (species_id: number): EvolutionNode => ({ species_id, name: "", in_dex: true, evolves_to: [] });
  const eevee: EvolutionNode = { ...leaf(133), evolves_to: [leaf(134), leaf(135)] };
  const pichu: EvolutionNode = { ...leaf(172), evolves_to: [{ ...leaf(25), evolves_to: [leaf(26)] }] };

  it("finds the root from any stage", () => {
    expect(chainOf([eevee, pichu], 26)?.species_id).toBe(172);
    expect(chainOf([eevee, pichu], 135)?.species_id).toBe(133);
    expect(chainOf([eevee, pichu], 1)).toBeUndefined();
  });

  it("counts the longest path", () => {
    expect(stageCount(pichu)).toBe(3);
    expect(stageCount(eevee)).toBe(2);
  });
});

describe("search and sprites", () => {
  const mon = (id: number, name: string, types: string[]): Pokemon => ({ id, species_id: id, name, types, capture_rate: 45 });
  const all = [mon(6, "리자몽", ["불꽃", "비행"]), mon(25, "피카츄", ["전기"])];

  it("matches name parts, dex numbers and types", () => {
    expect(filterPokemon(all, "리자", null).map((p) => p.id)).toEqual([6]);
    expect(filterPokemon(all, " 25 ", null).map((p) => p.id)).toEqual([25]);
    expect(filterPokemon(all, "", "비행").map((p) => p.id)).toEqual([6]);
    expect(filterPokemon(all, "피카", "불꽃")).toEqual([]);
  });

  it("falls back to the species sprite for forms", () => {
    expect(spriteUrls(10301, 671)).toHaveLength(2);
    expect(spriteUrls(6, 6)).toHaveLength(1);
  });
});
