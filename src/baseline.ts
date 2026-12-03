import { MAX_TEAM } from "./team";

const KEY = "poketry.baseline";
const TEAM_KEY = "poketry.team";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function defaultStore(): Store | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null; // 저장소가 막힌 환경(사생활 보호 모드 등)
  }
}

/** 저장해 둔 기준 엔트리. 도감에 없는 번호는 버리고, 하나도 남지 않으면 null. */
export function loadBaseline(known: (id: number) => boolean, store: Store | null = defaultStore(), key: string = KEY): number[] | null {
  try {
    const raw = store?.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const ids: number[] = [];
    for (const v of parsed) {
      if (typeof v !== "number" || !Number.isInteger(v) || !known(v) || ids.includes(v)) continue;
      ids.push(v);
      if (ids.length === MAX_TEAM) break;
    }
    return ids.length ? ids : null;
  } catch {
    return null;
  }
}

export function saveBaseline(ids: number[], store: Store | null = defaultStore(), key: string = KEY): void {
  try {
    store?.setItem(key, JSON.stringify(ids));
  } catch {
    /* 저장하지 못해도 화면은 그대로 동작한다 */
  }
}

export function sameTeam(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((id) => b.includes(id));
}

/** 기준에서 빠진 포켓몬과 새로 들어온 포켓몬. */
export function diffTeams(base: number[], now: number[]): { removed: number[]; added: number[] } {
  return { removed: base.filter((id) => !now.includes(id)), added: now.filter((id) => !base.includes(id)) };
}

/** 마지막으로 만지던 엔트리(새로고침해도 이어서 쓴다). */
export const loadTeam = (known: (id: number) => boolean) => loadBaseline(known, defaultStore(), TEAM_KEY);
export const saveTeam = (ids: number[]) => saveBaseline(ids, defaultStore(), TEAM_KEY);
