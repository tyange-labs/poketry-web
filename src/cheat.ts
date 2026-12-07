import type { Analysis, Pokemon } from "./api";
import { TYPES } from "./types";

// 상대가 어떤 타입을 냈을 때 내 엔트리의 누구를 내보낼지 정리한다. 상성 자체는 서버(`analyze`) 결과를 그대로 읽는다.

export type Defense = "immune" | "resist" | "neutral" | "weak" | "weak4";

export interface Pick {
  pokemon: Pokemon;
  defense: Defense;
  /** 이 포켓몬의 타입 공격이 상대 타입에 효과가 굉장하다 */
  attack: boolean;
}

export interface CheatRow {
  /** 상대 포켓몬이 가진 타입 */
  type: string;
  /** 방어: 이 타입을 맞아도 괜찮은(무효·반감) 팀원. 없으면 약점이 아닌 팀원을 "보통"으로 대신 둔다 */
  defs: Pick[];
  /** 공격: 이 타입을 효과적으로 치는 팀원(맞아도 덜한 순) */
  atks: Pick[];
  /** 방어 줄이 "보통"으로 채워졌다 */
  fallback: boolean;
}

const DEFENSE_SCORE: Record<Defense, number> = { immune: 3, resist: 2, neutral: 1, weak: 0, weak4: -1 };
export const MAX_PICKS = 3;

export function defenseOf(a: Analysis, type: string, id: number): Defense {
  const w = a.weaknesses.find((x) => x.attack_type === type);
  if (!w) return "neutral";
  if (w.immune_ids.includes(id)) return "immune";
  if (w.resist_ids.includes(id)) return "resist";
  const at = w.weak_ids.indexOf(id);
  if (at >= 0) return at < w.weak4_count ? "weak4" : "weak";
  return "neutral";
}

export function cheatSheet(a: Analysis): CheatRow[] {
  // 상대 타입을 효과적으로 치는 팀원: 팀원 자속 중 하나라도 통하면 된다.
  const hitters = new Map<string, Set<number>>();
  for (const o of a.type_offense ?? []) {
    for (const t of o.effective) {
      const s = hitters.get(t) ?? new Set<number>();
      for (const id of o.member_ids) s.add(id);
      hitters.set(t, s);
    }
  }
  return TYPES.map((type) => {
    const all: Pick[] = a.team.map((pokemon) => ({
      pokemon,
      defense: defenseOf(a, type, pokemon.id),
      attack: hitters.get(type)?.has(pokemon.id) ?? false,
    }));
    const bySafety = (list: Pick[]) =>
      list
        .map((p, i) => ({ p, i }))
        .sort((x, y) => DEFENSE_SCORE[y.p.defense] - DEFENSE_SCORE[x.p.defense] || x.i - y.i)
        .map(({ p }) => p)
        .slice(0, MAX_PICKS);
    const solid = bySafety(all.filter((p) => p.defense === "immune" || p.defense === "resist"));
    const ok = solid.length ? [] : bySafety(all.filter((p) => p.defense === "neutral"));
    return { type, defs: solid.length ? solid : ok, atks: bySafety(all.filter((p) => p.attack)), fallback: !solid.length && ok.length > 0 };
  });
}

export interface Tag {
  label: string;
  kind: "defense" | "plain";
}

/** 방어 줄의 팀원에 붙는 짧은 표시(알약으로 그린다). 공격 줄은 이름만 쓴다 */
export function tagsOf(p: Pick): Tag[] {
  const tags: Tag[] = [];
  if (p.defense === "immune") tags.push({ label: "무효", kind: "defense" });
  else if (p.defense === "resist") tags.push({ label: "반감", kind: "defense" });
  if (!tags.length) tags.push({ label: "보통", kind: "plain" });
  return tags;
}
