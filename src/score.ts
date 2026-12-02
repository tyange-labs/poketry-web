import type { WeaknessRow } from "./api";

export interface EntryStats {
  weakSpots: string[];
  score: number;
}

/** 타입 점수. 음수면 그 타입에 뚫리는 위험 타입이다(서버가 계산한다). */
export function points(row: WeaknessRow): number {
  return row.points;
}

export type Status = "weak" | "tie" | "ok";

export function statusOf(row: WeaknessRow, weakSpots: string[]): Status {
  if (weakSpots.includes(row.attack_type)) return "weak";
  return row.weak_weight > 0 && row.points === 0 ? "tie" : "ok";
}

export const STATUS_LABEL: Record<Status, string> = { weak: "위험", tie: "주의", ok: "안정" };

/** 위험 타입을 심한 순서(타입 점수가 낮은 순)로. 같으면 원래 순서를 지킨다. */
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

/** 표시용 점수 규칙(서버 규칙과 같다). 팀원 한 명이 2배로 맞으면 약점 1점, 4배면 2점으로 세고, 반감은 1점, ¼과 무효는 2점으로 센다. */
export const POINT_RULE = "약점 2배 1점·4배 2점 / 반감 ½ 1점·¼ 2점·무효 2점";

/** 타입 점수를 어떻게 계산하는지(서버 `type_points`와 같은 규칙). */
export const TYPE_RULE =
  "타입마다 점수를 따로 매겨 합쳐요. 반감·무효로 받아 줄 팀원이 있으면 가산점이 있어요(첫 1점 +3, 둘째 +1, 그 뒤로는 그대로). 약점인 팀원이 있으면 깎여요(1점 −1, 2점 −3). 4배 약점은 2점으로 세요. 약점이 3점이 되면 점수당 −24라 받아 줄 팀원이 있어도 못 메워요. 점수가 0보다 낮은 타입이 위험 타입이고, 0이면 주의예요.";
