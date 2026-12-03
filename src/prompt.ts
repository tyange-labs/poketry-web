import type { Analysis, Pokemon } from "./api";
import { diffTeams } from "./baseline";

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
  lines.push("- 상대 타입 공격에 대해 팀원이 약점(2배·4배)인지, 반감(½·¼)인지, 무효인지 센 결과입니다. 약점인 팀원이 많고 받아 주는 팀원이 적은 타입부터 나열합니다.");
  const names = new Map(analysis.team.map((p) => [p.id, p.name]));
  const who = (ids: number[]) => (ids.length ? ` (${ids.map((id) => names.get(id) ?? "?").join(", ")})` : "");
  const weakRows = analysis.weaknesses
    .map((w, i) => ({ w, i }))
    .filter(({ w }) => w.weak_count > 0)
    .sort((a, b) => b.w.weak_count - a.w.weak_count || b.w.weak4_count - a.w.weak4_count || a.w.resist_count + a.w.immune_count - (b.w.resist_count + b.w.immune_count) || a.i - b.i);
  if (weakRows.length) {
    for (const { w } of weakRows) {
      const quad = w.weak4_count ? `, 그중 4배 ${w.weak4_count}명` : "";
      lines.push(`- ${w.attack_type}: 약점 ${w.weak_count}명${quad}${who(w.weak_ids)} / 반감 ${w.resist_count}명${who(w.resist_ids)} / 무효 ${w.immune_count}명${who(w.immune_ids)}`);
    }
  } else {
    lines.push("- 약점인 타입 없음");
  }

  if (analysis.type_offense?.length) {
    lines.push("", "## 공격 상성 (팀원이 가진 타입별로, 그 타입 공격이 효과적(×2)인 상대 타입과 통하지 않는(×0) 상대 타입 / 같은 타입 기술을 쓴다고 가정)");
    for (const o of analysis.type_offense) {
      const mons = o.member_ids.map((id) => names.get(id) ?? "?").join(", ");
      lines.push(`- ${o.attack_type} (${mons}): 효과적 ${o.effective.join("·") || "없음"} / 무효 ${o.immune.join("·") || "없음"}`);
    }
  }

  if (analysis.weak_fixes?.length) {
    const byId = new Map(analysis.team.map((p) => [p.id, p.name]));
    lines.push("", "## 약점 타입별 보완 방법 (poketry 추천: 그 타입에 약한 팀원을 빼고, 그 타입을 반감·무효로 받는 포켓몬을 넣는다)");
    for (const f of analysis.weak_fixes.slice(0, 4)) {
      lines.push(`- ${f.weak_type} (약점 ${f.weak_members.length}명: ${f.weak_members.map((id) => byId.get(id) ?? "?").join(", ")})`);
      for (const m of f.members.slice(0, 2)) {
        const opt = m.options[0];
        if (!opt) continue;
        const mons = opt.pokemon.slice(0, 3).map((p) => p.name).join(", ");
        const weakTo = opt.weak_to.slice(0, 3).map((w) => `${w.type}×${w.multiplier}`).join(" ");
        lines.push(`  - ${m.remove.name} → ${opt.types.join("/")} (${mons}): ${opt.resisting.join("·")}이(가) ${f.weak_type}을(를) 받아 냄, ${f.weak_type} 약점 ${f.weak_members.length}명 → ${opt.weak_after}명${opt.fills.length > 1 ? `, 함께 해결 ${opt.fills.filter((t) => t !== f.weak_type).join("·")}` : ""}${opt.opens.length ? `, 새로 약해지는 타입 ${opt.opens.join("·")}` : ""}${weakTo ? `, 이 조합의 약점 ${weakTo}` : ""}`);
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
      const twoPlus = (a: Analysis) => a.weaknesses.filter((w) => w.weak_count >= 2).length;
      lines.push(`- 약점인 팀원이 2명 이상인 타입 ${twoPlus(b)}개 → ${twoPlus(analysis)}개`);
    }
  }

  lines.push(
    "",
    "## 질문",
    "1. 이 엔트리에서 방어상 가장 취약한 부분과 그 이유는 무엇인가요?",
    "2. 약점이 몰린 타입을 줄이려면 어떤 포켓몬을 무엇으로 바꾸는 게 좋은가요? (위 보완 방법을 참고하되, 더 나은 대안이 있으면 제안해 주세요)",
    "3. 위 공격 상성을 보면 팀이 효과적으로 공략하지 못하는 타입이나 무효로 막히는 타입이 있나요? 팀원별로 어떤 기술 타입을 고르면 팀의 약점과 공격 범위가 보완되나요?",
  );
  return lines.join("\n");
}
