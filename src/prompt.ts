import type { Analysis, Pokemon } from "./api";
import { diffTeams } from "./baseline";
import { POINT_RULE, signed, sortedWeakSpots, TYPE_RULE } from "./score";

const pct = (hit: number, total: number) => (total ? Math.round((hit / total) * 100) : 0);
const label = (p: Pokemon) => `${p.name}(${p.types.join("/")})`;

export interface BaselineInfo {
  team: Pokemon[];
  analysis: Analysis | null;
}

/** 지금 엔트리와 분석 결과를 LLM 에이전트에게 그대로 붙여 넣을 수 있는 질문 글로 만든다. */
export function buildPrompt(analysis: Analysis, baseline?: BaselineInfo | null): string {
  const lines: string[] = [];
  lines.push("포켓몬 레전드 Z-A 엔트리를 평가하고 개선 방법을 조언해 주세요. 아래는 poketry(포켓몬 엔트리 분석 도구)가 계산한 결과입니다.");

  lines.push("", `## 엔트리 (${analysis.team.length}마리)`);
  analysis.team.forEach((p, i) => lines.push(`${i + 1}. ${label(p)}`));

  lines.push("", "## 방어 (상성)");
  lines.push(`- 점수: ${analysis.score} (높을수록 좋다. 18개 공격 타입의 타입 점수를 합한 값)`);
  lines.push(`- 계산 규칙: ${POINT_RULE}. ${TYPE_RULE}`);
  const spots = sortedWeakSpots(analysis.weaknesses, analysis.weak_spots);
  if (spots.length) {
    const byType = new Map(analysis.weaknesses.map((w) => [w.attack_type, w]));
    lines.push(`- 약점 타입 ${spots.length}개 (타입 점수가 0보다 낮은 타입):`);
    for (const t of spots) {
      const w = byType.get(t);
      if (w) lines.push(`  - ${t}: 약함 ${w.weak_weight} / 견딤 ${w.resist_weight} → 타입 점수 ${w.points}`);
    }
  } else {
    lines.push("- 약점 타입 없음");
  }

  const o = analysis.offense;
  if (o) {
    lines.push("", "## 공격 범위");
    lines.push(`- 도감 ${o.total_weight}마리 중 ${o.hit_weight}마리(${pct(o.hit_weight, o.total_weight)}%)를 효과가 굉장한(2배 이상) 기술로 칠 수 있다.`);
    if (o.uncovered.length) lines.push(`- 잘 못 치는 상대(타입 조합·마릿수): ${o.uncovered.map((u) => `${u.types.join("/")} ${u.weight}`).join(", ")}`);
    lines.push("- 팀원별 추천 기술 (괄호는 위력, +숫자는 그 기술로 새로 칠 수 있게 되는 도감 속 포켓몬 수):");
    for (const m of o.members) {
      lines.push(`  - ${m.pokemon.name}: ${m.moves.map((mv) => `${mv.name}[${mv.type} ${mv.power ?? "-"}] +${mv.gain}`).join(", ")}`);
    }
  }

  const th = analysis.threats;
  if (th && th.danger.length) {
    const byId = new Map(analysis.team.map((p) => [p.id, p.name]));
    const who = (ids: number[]) => ids.map((id) => byId.get(id) ?? "?").join(", ");
    lines.push("", "## 조심할 공격 타입 (상대가 무엇을 배웠는지 가정하지 않고 타입 상성만 본 것)");
    lines.push("- 그 타입(두 타입이면 둘 다 쓰는 상대)의 기술 중 하나라도 2배 이상으로 맞는 팀원 수가 많은 순:");
    for (const r of th.danger.slice(0, 5)) lines.push(`  - ${r.attack.join(" + ")}: ${r.threatened.length}/${analysis.team.length}명 약함 (${who(r.threatened)})`);
    if (th.safe.length) lines.push(`- 잘 안 통하는 공격 타입: ${th.safe.slice(0, 4).map((r) => `${r.attack.join("+")}(받아 내는 팀원 ${r.resists.length}명)`).join(", ")}`);
    if (analysis.threat_swaps?.length) {
      lines.push(`- 위협을 줄이는 교체 후보(지금 가장 위험한 조합은 ${th.worst}/${analysis.team.length}명 약함, 빼는 팀원 → 들어올 타입 조합과 포켓몬):`);
      for (const m of analysis.threat_swaps.slice(0, 4)) {
        const o = m.options[0];
        if (o) lines.push(`  - ${m.remove.name} → ${o.types.join("/")} (${o.pokemon.slice(0, 3).map((p) => p.name).join(", ")}): 가장 위험한 조합 ${o.worst}/${analysis.team.length}명`);
      }
    }
  }

  if (analysis.member_swaps?.length) {
    lines.push("", "## 교체 후보 (poketry 추천, 빼는 팀원 → 들어올 타입 조합과 포켓몬)");
    for (const m of analysis.member_swaps) {
      for (const opt of m.options.slice(0, 2)) {
        const mons = opt.pokemon.slice(0, 3).map((p) => p.name).join(", ");
        lines.push(`- ${m.remove.name} → ${opt.types.join("/")} (${mons}): 약점 ${opt.spot_count}개, 점수 ${opt.score}${opt.fills.length ? `, 메우는 약점 ${opt.fills.join("·")}` : ""}${opt.opens.length ? `, 새로 생기는 약점 ${opt.opens.join("·")}` : ""}`);
      }
    }
  }

  if (baseline && baseline.analysis) {
    const nowIds = analysis.team.map((p) => p.id);
    const { removed, added } = diffTeams(baseline.team.map((p) => p.id), nowIds);
    if (removed.length || added.length) {
      const byId = new Map([...baseline.team, ...analysis.team].map((p) => [p.id, p]));
      const names = (ids: number[]) => ids.map((id) => byId.get(id)?.name ?? "?").join(", ");
      const b = baseline.analysis;
      lines.push("", "## 기준 엔트리와 비교 (사용자가 처음 정한 엔트리에서 바꿔 본 결과)");
      lines.push(`- 기준 엔트리: ${baseline.team.map(label).join(", ")}`);
      lines.push(`- 바뀐 점: 빠진 포켓몬 ${names(removed) || "없음"} / 들어온 포켓몬 ${names(added) || "없음"}`);
      lines.push(`- 점수 ${b.score} → ${analysis.score} (${signed(analysis.score - b.score)}), 약점 ${b.weak_spots.length}개 → ${analysis.weak_spots.length}개`);
      if (b.offense && o) {
        lines.push(`- 공격 범위 ${pct(b.offense.hit_weight, b.offense.total_weight)}% → ${pct(o.hit_weight, o.total_weight)}%`);
      }
    }
  }

  lines.push(
    "",
    "## 질문",
    "1. 이 엔트리에서 가장 위험한 부분과 그 이유는 무엇인가요?",
    "2. 어떤 포켓몬을 무엇으로 바꾸는 게 가장 효과적인가요? (위 교체 후보를 참고하되, 더 나은 대안이 있으면 제안해 주세요)",
    "3. 팀원별 기술 구성에서 바꾸면 좋은 점이 있나요?",
  );
  return lines.join("\n");
}
