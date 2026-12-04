import { describe, expect, it } from "vitest";
import type { Analysis, WeaknessRow } from "./api";
import { bestIndexes, summarize, typeRows } from "./compare";

const row = (attack_type: string, weak: number, resist = 0, immune = 0): WeaknessRow =>
  ({ attack_type, weak_count: weak, resist_count: resist, immune_count: immune, weak4_count: 0, weak_weight: 0, resist_weight: 0, points: 0, weak_ids: [], resist_ids: [], immune_ids: [] });
const an = (weaknesses: WeaknessRow[], effective: string[][] = []): Analysis => ({
  team: [], weaknesses, weak_spots: [], score: 0,
  type_offense: effective.map((e, i) => ({ attack_type: `t${i}`, member_ids: [], effective: e, immune: [] })),
});

describe("엔트리 비교", () => {
  it("요약: 겹친 약점 타입, 약점 합, 공격 커버, 무효 타입", () => {
    const s = summarize(an([row("불꽃", 2), row("물", 1), row("땅", 0, 0, 1)], [["풀", "얼음"], ["풀", "벌레"]]));
    expect(s).toEqual({ overlap: 1, weakTotal: 3, coverage: 3, total: 3, immuneTypes: 1 });
  });

  it("타입 줄은 약점이 가장 몰린 타입이 위로, 받아 내는 수는 반감+무효", () => {
    const a = an([row("불꽃", 1, 2), row("물", 0), row("땅", 2, 0, 1)]);
    const b = an([row("불꽃", 3), row("물", 0), row("땅", 0)]);
    const rows = typeRows([a, b]);
    expect(rows.map((r) => r.type)).toEqual(["불꽃", "땅", "물"]);
    expect(rows[0]!.cells).toEqual([{ weak: 1, cover: 2 }, { weak: 3, cover: 0 }]);
    expect(rows[1]!.cells[0]).toEqual({ weak: 2, cover: 1 });
  });

  it("가장 좋은 칸만 강조하고 모두 같으면 강조하지 않는다", () => {
    expect([...bestIndexes([3, 1, 1], true)]).toEqual([1, 2]);
    expect([...bestIndexes([3, 5, 1], false)]).toEqual([1]);
    expect(bestIndexes([2, 2], true).size).toBe(0);
  });
});
