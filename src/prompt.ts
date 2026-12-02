import type { Analysis, Pokemon, PokemonMoves } from "./api";
import { diffTeams } from "./baseline";
import { cautionCount, isCaution, RISK_RULE, sortedWeakSpots } from "./score";

const label = (p: Pokemon) => `${p.name}(${p.types.join("/")})`;

export interface BaselineInfo {
  team: Pokemon[];
  analysis: Analysis | null;
}

/** 지금 엔트리와 분석 결과를 LLM 에이전트에게 그대로 붙여 넣을 수 있는 질문 글로 만든다. */
export function buildPrompt(analysis: Analysis, baseline?: BaselineInfo | null, moves?: Map<number, PokemonMoves>): string {
  const lines: string[] = [];
  lines.push("포켓몬 레전드 Z-A 엔트리를 평가하고 개선 방법을 조언해 주세요. 아래는 poketry(포켓몬 엔트리 분석 도구)가 계산한 결과입니다.");

  lines.push("", `## 엔트리 (${analysis.team.length}마리)`);
  analysis.team.forEach((p, i) => lines.push(`${i + 1}. ${label(p)}`));

  lines.push("", "## 방어 (상성)");
  lines.push(`- 위험 타입 판정: ${RISK_RULE}`);
  const spots = sortedWeakSpots(analysis.weaknesses, analysis.weak_spots);
  const byType = new Map(analysis.weaknesses.map((w) => [w.attack_type, w]));
  const count = (t: string) => {
    const w = byType.get(t);
    return w ? `약점 ${w.weak_count}명${w.weak4_count ? `(4배 ${w.weak4_count}명)` : ""} / 반감 ${w.resist_count}명 / 무효 ${w.immune_count}명` : "";
  };
  if (spots.length) {
    lines.push(`- 위험 타입 ${spots.length}개:`);
    for (const t of spots) lines.push(`  - ${t}: ${count(t)}`);
  } else {
    lines.push("- 위험 타입 없음");
  }
  const cautions = analysis.weaknesses.filter((w) => !spots.includes(w.attack_type) && isCaution(w));
  if (cautions.length) {
    lines.push(`- 주의 타입 ${cautions.length}개 (위험은 아니지만 약점 2명 이상 또는 4배 약점):`);
    for (const w of cautions) lines.push(`  - ${w.attack_type}: ${count(w.attack_type)}`);
  }

  if (moves?.size) {
    lines.push("", "## 배울 수 있는 기술 (팀원별, 기술 타입과 피해를 주는 기술 수 / 자속은 자기 타입과 같은 타입)");
    for (const p of analysis.team) {
      const groups = moves.get(p.id)?.groups.filter((g) => g.damaging > 0);
      if (groups?.length) lines.push(`- ${p.name}: ${groups.map((g) => `${g.type}${g.own ? "(자속)" : ""} ${g.damaging}`).join(", ")}`);
    }
  }

  if (analysis.weak_fixes?.length) {
    const byId = new Map(analysis.team.map((p) => [p.id, p.name]));
    lines.push("", "## 위험·주의 타입별 보완 방법 (poketry 추천: 그 타입에 약한 팀원을 빼고, 그 타입을 반감·무효로 받는 포켓몬을 넣는다)");
    for (const f of analysis.weak_fixes.slice(0, 4)) {
      lines.push(`- ${f.weak_type} [${f.danger ? "위험" : "주의"}] (약점 ${f.weak_members.length}명: ${f.weak_members.map((id) => byId.get(id) ?? "?").join(", ")})`);
      for (const m of f.members.slice(0, 2)) {
        const opt = m.options[0];
        if (!opt) continue;
        const mons = opt.pokemon.slice(0, 3).map((p) => p.name).join(", ");
        const weakTo = opt.weak_to.slice(0, 3).map((w) => `${w.type}×${w.multiplier}`).join(" ");
        lines.push(`  - ${m.remove.name} → ${opt.types.join("/")} (${mons}): ${opt.resisting.join("·")}이(가) ${f.weak_type}을(를) 받아 냄, ${f.weak_type} 약점 ${f.weak_members.length}명 → ${opt.weak_after}명${opt.fills.length > 1 ? `, 함께 해결 ${opt.fills.filter((t) => t !== f.weak_type).join("·")}` : ""}${opt.opens.length ? `, 새 위험 ${opt.opens.join("·")}` : ""}${weakTo ? `, 이 조합의 약점 ${weakTo}` : ""}`);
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
      lines.push(`- 위험 타입 ${b.weak_spots.length}개 → ${analysis.weak_spots.length}개, 주의 타입 ${cautionCount(b.weaknesses, b.weak_spots)}개 → ${cautionCount(analysis.weaknesses, analysis.weak_spots)}개`);
    }
  }

  lines.push(
    "",
    "## 질문",
    "1. 이 엔트리에서 가장 위험한 부분과 그 이유는 무엇인가요?",
    "2. 위험 타입을 줄이려면 어떤 포켓몬을 무엇으로 바꾸는 게 좋은가요? (위 보완 방법을 참고하되, 더 나은 대안이 있으면 제안해 주세요)",
    "3. 팀원별로 어떤 기술 타입을 고르면 팀의 약점과 공격 범위가 보완되나요?",
  );
  return lines.join("\n");
}
