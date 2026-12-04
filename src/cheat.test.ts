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

  it("모든 타입이 정해진 순서로 나온다", () => {
    expect(rows.map((r) => r.type)).toEqual([...TYPES]);
  });
  it("무효이면서 공격이 통하는 팀원이 맨 앞", () => {
    const e = by("전기");
    expect(e.picks.map((p) => p.pokemon.id)[0]).toBe(3);
    expect(tagsOf(e.picks[0]!).map((t) => t.label)).toEqual(["무효", "공격"]);
    expect(e.avoid.map((p) => p.id)).toEqual([2]);
  });
  it("약점이 아닌 평범한 팀원도 공격이 통하면 추천한다", () => {
    const f = by("불꽃");
    expect(f.picks.map((p) => p.pokemon.id)).toEqual([2, 3]);
  });
  it("받아 낼 팀원이 없으면 추천이 비고 피할 팀원이 남는다", () => {
    const w = by("물");
    expect(w.picks.map((p) => p.pokemon.id)).toEqual([2]);
    expect(w.avoid.map((p) => p.id)).toEqual([1, 3]);
    const none = by("노말");
    // 받아 낼 팀원이 없으면 약점이 아닌 팀원을 "보통"으로 대신 보여 준다
    expect(none.fallback).toBe(true);
    expect(none.picks.map((p) => p.pokemon.id)).toEqual([1, 2, 3]);
    expect(tagsOf(none.picks[0]!)[0]!.label).toBe("보통");
  });
});
