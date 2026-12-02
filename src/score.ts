import type { WeaknessRow } from "./api";

export interface EntryStats {
  weakSpots: string[];
}

/** 위험이 아닐 때 주의가 되는 조건(서버 `is_caution`과 같다). */
export const isCaution = (row: WeaknessRow) => row.weak_count >= 2 || row.weak4_count >= 1;

export type Status = "weak" | "tie" | "ok";

/** 위험은 서버가 판정해 준다(`weak_spots`). 위험은 아니지만 약점인 팀원이 2명 이상이거나 4배 약점이 있으면 주의. */
export function statusOf(row: WeaknessRow, weakSpots: string[]): Status {
  if (weakSpots.includes(row.attack_type)) return "weak";
  return isCaution(row) ? "tie" : "ok";
}

export const STATUS_LABEL: Record<Status, string> = { weak: "위험", tie: "주의", ok: "안정" };

/** 위험 타입을 심한 순서(약점 팀원이 많고, 받아 줄 팀원이 적은 순)로. 같으면 원래 순서를 지킨다. */
export function sortedWeakSpots(rows: WeaknessRow[], weakSpots: string[]): string[] {
  const byType = new Map(rows.map((r, i) => [r.attack_type, { weak: r.weak_count, cover: r.resist_count + r.immune_count, i }]));
  return [...weakSpots].sort((a, b) => {
    const x = byType.get(a);
    const y = byType.get(b);
    return (y?.weak ?? 0) - (x?.weak ?? 0) || (x?.cover ?? 0) - (y?.cover ?? 0) || (x?.i ?? 0) - (y?.i ?? 0);
  });
}

/** 주의 타입(위험은 아니지만 약점 2명 이상이거나 4배 약점이 있는 타입) 수. */
export function cautionCount(rows: WeaknessRow[], weakSpots: string[]): number {
  return rows.filter((r) => statusOf(r, weakSpots) === "tie").length;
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

/** 위험·주의가 무엇인지(서버 `is_danger`·`is_caution`과 같은 규칙). */
export const RISK_RULE =
  "그 타입에 약점인 팀원이 2명 이상이고 팀의 절반 이상인데, 약점의 무게가 받아 주는 무게보다 크면 위험이에요(2배 약점 1, 4배 약점 2 / 반감 1, 4배 반감·무효 2). 위험은 아니지만 약점이 2명 이상이거나 4배 약점이 있으면 주의예요.";
