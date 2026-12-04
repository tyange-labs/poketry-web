import type { Analysis } from "./api";

// 저장한 엔트리 여러 개를 나란히 비교하는 계산. 상성 자체는 서버(`analyze`)가 한 결과를 그대로 센다.

export interface Summary {
  /** 약점인 팀원이 2명 이상 겹친 타입 수(적을수록 좋다) */
  overlap: number;
  /** 약점인 팀원 수의 합(적을수록 좋다) */
  weakTotal: number;
  /** 팀원 타입 공격이 효과적인 상대 타입 수(많을수록 좋다) */
  coverage: number;
  /** 전체 타입 수 */
  total: number;
  /** 무효로 받아 내는 타입 수(많을수록 좋다) */
  immuneTypes: number;
}

export function summarize(a: Analysis): Summary {
  const covered = new Set<string>();
  for (const o of a.type_offense ?? []) for (const t of o.effective) covered.add(t);
  return {
    overlap: a.weaknesses.filter((w) => w.weak_count >= 2).length,
    weakTotal: a.weaknesses.reduce((n, w) => n + w.weak_count, 0),
    coverage: covered.size,
    total: a.weaknesses.length,
    immuneTypes: a.weaknesses.filter((w) => w.immune_count > 0).length,
  };
}

export interface TypeRow {
  type: string;
  cells: { weak: number; cover: number }[]; // cover = 반감 이하로 받아 내는 팀원(무효 포함)
}

/** 공격 타입별로 엔트리마다 (약점 수, 받아 내는 수). 약점이 가장 많이 몰린 타입이 위로. */
export function typeRows(analyses: Analysis[]): TypeRow[] {
  const types = analyses[0]?.weaknesses.map((w) => w.attack_type) ?? [];
  const rows = types.map((type, i) => ({
    type,
    i,
    cells: analyses.map((a) => {
      const w = a.weaknesses.find((x) => x.attack_type === type);
      return { weak: w?.weak_count ?? 0, cover: (w?.resist_count ?? 0) + (w?.immune_count ?? 0) };
    }),
  }));
  const key = (r: (typeof rows)[number]) => [Math.max(...r.cells.map((c) => c.weak)), r.cells.reduce((n, c) => n + c.weak, 0)];
  rows.sort((a, b) => key(b)[0]! - key(a)[0]! || key(b)[1]! - key(a)[1]! || a.i - b.i);
  return rows.map(({ type, cells }) => ({ type, cells }));
}

/** 값이 가장 좋은 칸의 위치들. 모두 같으면 아무도 강조하지 않는다. */
export function bestIndexes(values: number[], lowerIsBetter: boolean): Set<number> {
  if (new Set(values).size < 2) return new Set();
  const best = lowerIsBetter ? Math.min(...values) : Math.max(...values);
  return new Set(values.flatMap((v, i) => (v === best ? [i] : [])));
}
