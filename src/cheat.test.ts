import { describe, expect, it } from "vitest";
import type { Analysis, Pokemon, WeaknessRow } from "./api";
import { cheatSheet, tagsOf } from "./cheat";
import { TYPES } from "./types";

const mon = (id: number, types: string[]): Pokemon => ({ id, species_id: id, name: `p${id}`, types, capture_rate: 45 });
const row = (attack_type: string, o: Partial<WeaknessRow> = {}): WeaknessRow => ({
  attack_type, weak_weight: 0, resist_weight: 0, points: 0, weak_count: 0, weak4_count: 0,
  weak_ids: [], resist_ids: [], immune_ids: [], resist_count: 0, immune_count: 0, ...o,
});

const a: Analysis = {
  team: [mon(1, ["불꽃"]), mon(2, ["물"]), mon(3, ["땅"])],
  weak_spots: [],
  score: 0,
  weaknesses: [
    row("전기", { weak_ids: [2], weak_count: 1, immune_ids: [3], immune_count: 1 }),
    row("물", { weak_ids: [1, 3], weak_count: 2, weak4_count: 1, resist_ids: [2], resist_count: 1 }),
  ],
  type_offense: [
    { attack_type: "물", member_ids: [2], effective: ["불꽃", "땅"], immune: [] },
    { attack_type: "땅", member_ids: [3], effective: ["전기", "불꽃"], immune: [] },
  ],
};

describe("cheatSheet", () => {
  const rows = cheatSheet(a);
  const by = (t: string) => rows.find((r) => r.type === t)!;
  const ids = (l: { pokemon: Pokemon }[]) => l.map((p) => p.pokemon.id);

  it("모든 타입이 정해진 순서로 나온다", () => {
    expect(rows.map((r) => r.type)).toEqual([...TYPES]);
  });
  it("방어 줄은 무효·반감인 팀원만, 무효가 앞", () => {
    const e = by("전기");
    expect(ids(e.defs)).toEqual([3]);
    expect(tagsOf(e.defs[0]!).map((t) => t.label)).toEqual(["무효"]);
    expect(by("물").defs.map((p) => p.pokemon.id)).toEqual([2]);
  });
  it("공격 줄은 효과적으로 치는 팀원, 맞아도 덜한 순", () => {
    expect(ids(by("전기").atks)).toEqual([3]);
    expect(ids(by("불꽃").atks)).toEqual([2, 3]);
  });
  it("방어할 팀원이 없으면 약점이 아닌 팀원을 보통으로 대신 둔다", () => {
    const none = by("노말");
    expect(none.fallback).toBe(true);
    expect(ids(none.defs)).toEqual([1, 2, 3]);
    expect(tagsOf(none.defs[0]!)[0]!.label).toBe("보통");
    expect(none.atks).toEqual([]);
  });
  it("전부 약점이면 방어 줄이 빈다", () => {
    const all: Analysis = { ...a, weaknesses: [row("독", { weak_ids: [1, 2, 3], weak_count: 3 })], type_offense: [] };
    const r = cheatSheet(all).find((x) => x.type === "독")!;
    expect(r.defs).toEqual([]);
    expect(r.fallback).toBe(false);
  });
});
