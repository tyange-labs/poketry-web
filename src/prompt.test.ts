import { describe, expect, it } from "vitest";
import type { Analysis, Pokemon } from "./api";
import { buildPrompt } from "./prompt";

const mon = (id: number, name: string, types: string[]): Pokemon => ({ id, species_id: id, name, types, capture_rate: 45 });
const zard = mon(6, "리자몽", ["불꽃", "비행"]);
const venu = mon(445, "한카리아스", ["드래곤", "땅"]);

function analysis(team: Pokemon[], score: number, spots: string[]): Analysis {
  return {
    team,
    weaknesses: spots.map((t) => ({ attack_type: t, weak_weight: 3, resist_weight: 1, points: -10 })),
    weak_spots: spots,
    score,
    member_swaps: [],
    threats: { worst: 2, danger: [{ attack: ["땅", "고스트"], threatened: [6, 445], resists: [], dex_weight: 6 }], safe: [] },
    threat_swaps: [{ remove: team[0], options: [{ types: ["강철", "페어리"], pokemon: [team[team.length - 1]!], worst: 1, at_worst: 3 }] }],
    offense: { hit_weight: 400, total_weight: 457, uncovered: [{ types: ["에스퍼"], weight: 16 }], members: [{ pokemon: team[0], hit_weight: 300, total_weight: 457, moves: [{ id: 89, name: "지진", type: "땅", class: "physical", power: 100, accuracy: 100, level: null, machine: "TM69", gain: 136 }] }] },
  };
}

describe("프롬프트 복사", () => {
  it("엔트리·점수·약점·공격 범위·질문을 담는다", () => {
    const text = buildPrompt(analysis([zard, venu], 12, ["바위"]));
    expect(text).toContain("1. 리자몽(불꽃/비행)");
    expect(text).toContain("2. 한카리아스(드래곤/땅)");
    expect(text).toContain("점수: 12");
    expect(text).toContain("바위: 약함 3 / 견딤 1 → 타입 점수 -10");
    expect(text).toContain("457마리 중 400마리(88%)");
    expect(text).toContain("에스퍼 16");
    expect(text).toContain("지진[땅 100] +136");
    expect(text).toContain("땅 + 고스트: 2/2명 약함 (리자몽, 한카리아스)");
    expect(text).toContain("리자몽 → 강철/페어리 (한카리아스): 가장 위험한 조합 1/2명");
    expect(text).toContain("## 질문");
  });

  it("약점이 없으면 없다고 쓴다", () => {
    expect(buildPrompt(analysis([zard], 5, []))).toContain("약점 타입 없음");
  });

  it("기준 엔트리와 다를 때만 비교를 넣는다", () => {
    const base = analysis([zard, venu], 10, ["바위", "얼음"]);
    const now = analysis([zard, mon(448, "루카리오", ["격투", "강철"])], 14, ["바위"]);
    const text = buildPrompt(now, { team: [zard, venu], analysis: base });
    expect(text).toContain("기준 엔트리와 비교");
    expect(text).toContain("빠진 포켓몬 한카리아스 / 들어온 포켓몬 루카리오");
    expect(text).toContain("점수 10 → 14 (+4), 약점 2개 → 1개");
    expect(buildPrompt(base, { team: [zard, venu], analysis: base })).not.toContain("기준 엔트리와 비교");
    expect(buildPrompt(now)).not.toContain("기준 엔트리와 비교");
  });
});
