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
  /** 내보내기 좋은 순서 */
  picks: Pick[];
  /** 내보내면 안 되는(약점인) 팀원 */
  avoid: Pokemon[];
  /** 받아 낼 팀원이 없어, 약점이 아닌 팀원을 "보통"으로 대신 보여 주는 줄 */
  fallback: boolean;
}

const DEFENSE_SCORE: Record<Defense, number> = { immune: 3, resist: 2, neutral: 1, weak: 0, weak4: -1 };
const ATTACK_BONUS = 1.5;
/** 반감으로 받거나, 평범하게 받으면서 공격이 통할 때부터 추천한다 */
const PICK_FROM = 2;
export const MAX_PICKS = 3;

export function scoreOf(p: Pick): number {
  return DEFENSE_SCORE[p.defense] + (p.attack ? ATTACK_BONUS : 0);
}

function defenseOf(a: Analysis, type: string, id: number): Defense {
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
    const picks = all
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => scoreOf(p) >= PICK_FROM)
      .sort((x, y) => scoreOf(y.p) - scoreOf(x.p) || x.i - y.i)
      .slice(0, MAX_PICKS)
      .map(({ p }) => p);
    const avoid = all.filter((p) => p.defense === "weak" || p.defense === "weak4").map((p) => p.pokemon);
    if (picks.length) return { type, picks, avoid, fallback: false };
    const ok = all.filter((p) => p.defense === "neutral").slice(0, MAX_PICKS);
    return { type, picks: ok, avoid, fallback: ok.length > 0 };
  });
}

export interface Tag {
  label: string;
  kind: "defense" | "attack" | "plain";
}

/** 추천 칸에 붙는 짧은 표시(알약으로 그린다) */
export function tagsOf(p: Pick): Tag[] {
  const tags: Tag[] = [];
  if (p.defense === "immune") tags.push({ label: "무효", kind: "defense" });
  else if (p.defense === "resist") tags.push({ label: "반감", kind: "defense" });
  if (p.attack) tags.push({ label: "공격", kind: "attack" });
  if (!tags.length) tags.push({ label: "보통", kind: "plain" });
  return tags;
}
