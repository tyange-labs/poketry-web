import type { WeaknessRow } from "./api";

export interface EntryStats {
  weakSpots: string[];
  score: number;
}

/** 견딤 − 약함. 음수면 그 타입에 더 많이 뚫린다. */
export function net(row: WeaknessRow): number {
  return row.resist_weight - row.weak_weight;
}

export type Status = "weak" | "tie" | "ok";

export function statusOf(row: WeaknessRow, weakSpots: string[]): Status {
  if (weakSpots.includes(row.attack_type)) return "weak";
  return row.weak_weight > 0 && row.weak_weight === row.resist_weight ? "tie" : "ok";
}

export const STATUS_LABEL: Record<Status, string> = { weak: "약점", tie: "아슬아슬", ok: "안정" };

/** 약점 타입을 심한 순서(견딤 − 약함이 작은 순)로. 같으면 원래 순서를 지킨다. */
export function sortedWeakSpots(rows: WeaknessRow[], weakSpots: string[]): string[] {
  const byType = new Map(rows.map((r, i) => [r.attack_type, { net: net(r), i }]));
  return [...weakSpots].sort((a, b) => {
    const x = byType.get(a);
    const y = byType.get(b);
    return (x?.net ?? 0) - (y?.net ?? 0) || (x?.i ?? 0) - (y?.i ?? 0);
  });
}

export function signed(n: number): string {
  return n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0";
}

export function multiplierLabel(m: number): string {
  if (m === 0) return "무효";
  if (m === 0.5) return "½";
  if (m === 0.25) return "¼";
  return `×${m}`;
}

/** 표시용 점수 규칙(서버 규칙과 같다). 칸 이름은 화면 설명에도 그대로 쓴다. */
export const POINT_RULE = "약함 2배 1점·4배 2점 / 견딤 ½ 1점·¼ 2점·무효 3점";
