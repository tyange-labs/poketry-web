import type { WeaknessRow } from "./api";

export interface EntryStats {
  weakSpots: string[];
  score: number;
}

/** 타입 점수. 음수면 그 타입에 뚫리는 약점이다(서버가 계산한다). */
export function points(row: WeaknessRow): number {
  return row.points;
}

export type Status = "weak" | "tie" | "ok";

export function statusOf(row: WeaknessRow, weakSpots: string[]): Status {
  if (weakSpots.includes(row.attack_type)) return "weak";
  return row.weak_weight > 0 && row.points === 0 ? "tie" : "ok";
}

export const STATUS_LABEL: Record<Status, string> = { weak: "약점", tie: "아슬아슬", ok: "안정" };

/** 약점 타입을 심한 순서(타입 점수가 낮은 순)로. 같으면 원래 순서를 지킨다. */
export function sortedWeakSpots(rows: WeaknessRow[], weakSpots: string[]): string[] {
  const byType = new Map(rows.map((r, i) => [r.attack_type, { points: points(r), i }]));
  return [...weakSpots].sort((a, b) => {
    const x = byType.get(a);
    const y = byType.get(b);
    return (x?.points ?? 0) - (y?.points ?? 0) || (x?.i ?? 0) - (y?.i ?? 0);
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
export const POINT_RULE = "약함 2배 1점·4배 2점 / 견딤 ½ 1점·¼ 2점·무효 2점";

/** 타입 점수를 어떻게 계산하는지(서버 `type_points`와 같은 규칙). */
export const TYPE_RULE = "견딤은 첫 1점이 +3, 둘째가 +1이고 그 뒤로는 오르지 않아요(최대 4). 약함은 1점 −1, 2점 −3이라 견딤으로 메울 수 있지만, 3점부터는 점수당 −24라 어떤 견딤으로도 못 메워요. 점수가 0보다 낮은 타입이 약점이에요.";
