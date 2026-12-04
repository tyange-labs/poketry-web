import { ref, watch } from "vue";
import { sameTeam } from "./baseline";
import { MAX_TEAM } from "./team";

// 저장해 둔 엔트리 목록(localStorage). 서버에는 보내지 않는다. 비교할 때만 각 엔트리를 분석 API에 물어본다.

const KEY = "poketry.saved";
export const MAX_SAVED = 10;
export const MAX_COMPARE = 3;
const NAME_MAX = 20;

export interface SavedTeam {
  id: string;
  name: string;
  ids: number[];
  savedAt: number;
}

type Store = Pick<Storage, "getItem" | "setItem">;

function defaultStore(): Store | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** 저장된 글을 검증해서 읽는다. 모양이 틀린 항목은 버린다. */
export function parseSaved(raw: string | null | undefined): SavedTeam[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: SavedTeam[] = [];
    for (const v of parsed) {
      if (!v || typeof v !== "object") continue;
      const { id, name, ids, savedAt } = v as Record<string, unknown>;
      if (typeof id !== "string" || typeof name !== "string" || typeof savedAt !== "number" || !Array.isArray(ids)) continue;
      const clean: number[] = [];
      for (const n of ids) if (typeof n === "number" && Number.isInteger(n) && n > 0 && !clean.includes(n) && clean.length < MAX_TEAM) clean.push(n);
      if (!clean.length || out.some((o) => o.id === id)) continue;
      out.push({ id, name: name.slice(0, NAME_MAX), ids: clean, savedAt });
      if (out.length === MAX_SAVED) break;
    }
    return out;
  } catch {
    return [];
  }
}

/** 같은 포켓몬 구성(순서 무관)이 이미 저장돼 있으면 그 항목. */
export const findSame = (list: SavedTeam[], ids: number[]) => list.find((s) => sameTeam(s.ids, ids));

/** "엔트리 1", "엔트리 2"… 중 아직 안 쓴 가장 작은 번호. */
export function defaultName(list: SavedTeam[]): string {
  const used = new Set(list.map((s) => s.name));
  for (let n = 1; ; n++) if (!used.has(`엔트리 ${n}`)) return `엔트리 ${n}`;
}

export type AddResult = { ok: true; list: SavedTeam[]; item: SavedTeam } | { ok: false; reason: "empty" | "full" | "duplicate" };

/** 맨 위에 새 항목을 넣는다. 가득 찼거나 이미 있는 구성이면 넣지 않는다. */
export function addSaved(list: SavedTeam[], ids: number[], now: number, id: string): AddResult {
  if (!ids.length) return { ok: false, reason: "empty" };
  if (findSame(list, ids)) return { ok: false, reason: "duplicate" };
  if (list.length >= MAX_SAVED) return { ok: false, reason: "full" };
  const item: SavedTeam = { id, name: defaultName(list), ids: [...ids], savedAt: now };
  return { ok: true, list: [item, ...list], item };
}

/** 이름을 바꾼다. 비어 있으면 원래 이름을 지킨다. */
export function renameSaved(list: SavedTeam[], id: string, name: string): SavedTeam[] {
  const next = name.trim().slice(0, NAME_MAX);
  if (!next) return list;
  return list.map((s) => (s.id === id ? { ...s, name: next } : s));
}

export const removeSaved = (list: SavedTeam[], id: string) => list.filter((s) => s.id !== id);

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

const saved = ref<SavedTeam[]>(parseSaved(defaultStore()?.getItem(KEY)));
watch(
  saved,
  (v) => {
    try {
      defaultStore()?.setItem(KEY, JSON.stringify(v));
    } catch {
      /* 저장하지 못해도 화면은 그대로 동작한다 */
    }
  },
  { deep: true },
);

export function useSavedTeams() {
  return {
    saved,
    save(ids: number[]): AddResult {
      const r = addSaved(saved.value, ids, Date.now(), newId());
      if (r.ok) saved.value = r.list;
      return r;
    },
    rename(id: string, name: string) {
      saved.value = renameSaved(saved.value, id, name);
    },
    remove(id: string) {
      saved.value = removeSaved(saved.value, id);
    },
    same: (ids: number[]) => findSame(saved.value, ids),
  };
}
