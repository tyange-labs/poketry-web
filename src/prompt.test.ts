import { describe, expect, it } from "vitest";
import type { Analysis, Pokemon } from "./api";
import { buildPrompt } from "./prompt";

const mon = (id: number, name: string, types: string[]): Pokemon => ({ id, species_id: id, name, types, capture_rate: 45 });
const zard = mon(6, "리자몽", ["불꽃", "비행"]);
const venu = mon(445, "한카리아스", ["드래곤", "땅"]);

function analysis(team: Pokemon[], score: number, spots: string[]): Analysis {
  return {
    team,
    weaknesses: spots.map((t) => ({ attack_type: t, weak_weight: 3, resist_weight: 1, points: -10, weak_count: 3, weak4_count: 0, resist_count: 1, immune_count: 0, weak_ids: [], resist_ids: [], immune_ids: [] })),
    weak_spots: spots,
    score,
    member_swaps: [],
    weak_fixes: spots.length
      ? [{ weak_type: spots[0]!, danger: true, weak_members: [6, 445], members: [{ remove: team[0]!, options: [{ types: ["강철", "페어리"], pokemon: [team[team.length - 1]!], weak_after: 0, spot_count: 1, fills: [spots[0]!, "물"], opens: ["불꽃"], resisting: ["강철"], multiplier: 0.5, effects: [{ type: "강철", multiplier: 0.5 }, { type: "페어리", multiplier: 0.5 }], weak_to: [{ type: "불꽃", multiplier: 4 }] }] }] }]
      : [],
  };
}

describe("프롬프트 복사", () => {
  it("엔트리·타입별 약점·보완 방법·질문을 담고 점수는 넣지 않는다", () => {
    const text = buildPrompt(analysis([zard, venu], 12, ["바위"]));
    expect(text).toContain("1. 리자몽(불꽃/비행)");
    expect(text).toContain("2. 한카리아스(드래곤/땅)");
    expect(text).not.toContain("위험");
    expect(text).not.toContain("주의");
    expect(text).toContain("바위: 약점 3명 / 반감 1명 / 무효 0명");
    expect(text).toContain("강철/페어리 (한카리아스): 강철이(가) 바위을(를) 받아 냄");
    expect(text).toContain("바위 약점 2명 → 0명, 함께 해결 물, 새로 약해지는 타입 불꽃, 이 조합의 약점 불꽃×4");
    expect(text).toContain("바위 (약점 2명: 리자몽, 한카리아스)");
    expect(text).not.toContain("점수");
    expect(text).toContain("## 질문");
  });

  it("엔트리 타입별 공격 상성(효과적·무효)을 넣고 기술 목록은 넣지 않는다", () => {
    const withOffense = {
      ...analysis([zard, venu], 12, ["바위"]),
      type_offense: [
        { attack_type: "불꽃", member_ids: [6], effective: ["풀", "얼음", "벌레", "강철"], immune: [] },
        { attack_type: "땅", member_ids: [445], effective: ["불꽃", "전기"], immune: ["비행"] },
      ],
    };
    const text = buildPrompt(withOffense);
    expect(text).toContain("- 불꽃 (리자몽): 효과적 풀·얼음·벌레·강철 / 무효 없음");
    expect(text).toContain("- 땅 (한카리아스): 효과적 불꽃·전기 / 무효 비행");
    expect(text).not.toContain("배울 수 있는 기술");
    expect(buildPrompt(analysis([zard], 12, ["바위"]))).not.toContain("공격 상성 (");
  });

  it("약점이 없으면 없다고 쓴다", () => {
    expect(buildPrompt(analysis([zard], 5, []))).toContain("약점인 타입 없음");
  });

  it("기준 엔트리와 다를 때만 비교를 넣는다", () => {
    const base = analysis([zard, venu], 10, ["바위", "얼음"]);
    const now = analysis([zard, mon(448, "루카리오", ["격투", "강철"])], 14, ["바위"]);
    const text = buildPrompt(now, { team: [zard, venu], analysis: base });
    expect(text).toContain("기준 엔트리와 비교");
    expect(text).toContain("빠진 포켓몬 한카리아스 / 들어온 포켓몬 루카리오");
    expect(text).toContain("약점인 팀원이 2명 이상인 타입 2개 → 1개");
    expect(text).not.toContain("점수");
    expect(buildPrompt(base, { team: [zard, venu], analysis: base })).not.toContain("기준 엔트리와 비교");
    expect(buildPrompt(now)).not.toContain("기준 엔트리와 비교");
  });
});
