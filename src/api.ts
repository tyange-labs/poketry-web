export interface Pokemon {
  id: number;
  species_id: number;
  name: string;
  types: string[];
  capture_rate: number;
}

export interface EvolutionNode {
  species_id: number;
  name: string;
  in_dex: boolean;
  evolves_to: EvolutionNode[];
}

/** 한 팀원이 어떤 공격 타입을 받는 배율. 서버가 주면 "왜 약한가요"에 팀원별 칩으로 보여 준다. */
export interface Contribution {
  pokemon_id: number;
  multiplier: number;
}

export interface WeaknessRow {
  attack_type: string;
  weak_weight: number;
  resist_weight: number;
  /** (화면은 쓰지 않는다) 이 공격 타입의 점수. 위험 판정은 팀원 수로 한다. */
  points: number;
  /** 이 타입에 2배 이상으로 맞는 팀원 수(4배도 한 명) */
  weak_count: number;
  /** 그중 4배로 맞는 팀원 수 */
  weak4_count: number;
  /** 이 타입에 약점인 팀원의 포켓몬 id. 4배가 앞(`weak4_count`명). */
  weak_ids: number[];
  /** 반감 이하로 받는 팀원(무효 제외). 4배 반감이 앞. */
  resist_ids: number[];
  /** 무효인 팀원. */
  immune_ids: number[];
  /** 이 타입을 반감 이하로 받는 팀원 수(무효는 따로) */
  resist_count: number;
  /** 이 타입이 안 통하는(무효) 팀원 수 */
  immune_count: number;
  weak_by?: Contribution[];
  resist_by?: Contribution[];
}

export interface SlotItem {
  slot_types: string[];
  covers: string[];
  /** 이 자리를 채우면 새로 약점이 되는 타입. 서버가 주면 "새 약점"으로 보여 준다. */
  opens?: string[];
  spot_increase_if_removed: number;
  picks: Pokemon[];
}

export interface SlotPlan {
  slots: SlotItem[];
  spot_count: number;
  score: number;
}

export interface SwapOption {
  types: string[];
  pokemon: Pokemon[];
  spot_count: number;
  score: number;
  fills: string[];
  opens: string[];
}

export interface MemberSwaps {
  remove: Pokemon;
  options: SwapOption[];
}

export interface MoveRec {
  id: number;
  name: string;
  type: string;
  class: "physical" | "special" | "status";
  power: number | null;
  accuracy: number | null;
  level: number | null;
  machine: string | null;
  /** 앞에서 고른 기술에 더해 새로 효과적으로 치게 되는 도감 속 포켓몬 수. */
  gain: number;
}

export interface MemberMoves {
  pokemon: Pokemon;
  moves: MoveRec[];
  hit_weight: number;
  total_weight: number;
}

export interface Offense {
  hit_weight: number;
  total_weight: number;
  uncovered: { types: string[]; weight: number }[];
  members: MemberMoves[];
}

export interface WeakFixOption {
  types: string[];
  pokemon: Pokemon[];
  /** 바꾼 뒤 그 타입에 약점인 팀원 수 */
  weak_after: number;
  /** 바꾼 뒤 위험 타입 수 */
  spot_count: number;
  /** 지금은 위험 타입인데 바꾸면 위험이 아니게 되는 타입 */
  fills: string[];
  /** 지금은 아닌데 바꾸면 새로 위험해지는 타입 */
  opens: string[];
  /** 들어오는 타입 조합 중 그 위험 타입을 반감 이하로 받아 주는 타입(나머지 타입은 막는 데 도움이 안 된다) */
  resisting: string[];
  /** 그 위험 타입에 대한 이 조합의 배율(0, 0.25, 0.5) */
  multiplier: number;
  /** 들어오는 조합의 타입마다 그 위험 타입 공격을 받는 배율(0, 0.5, 1, 2). types와 같은 순서 */
  effects: { type: string; multiplier: number }[];
  /** 이 조합이 2배 이상으로 맞는 공격 타입(새 포켓몬이 가져오는 약점), 심한 순 */
  weak_to: { type: string; multiplier: number }[];
}

export interface WeakFixMember {
  /** 빠지는 팀원(그 타입에 약점인 팀원) */
  remove: Pokemon;
  options: WeakFixOption[];
}

export interface WeakFix {
  weak_type: string;
  /** 위험 타입이면 true, 주의 타입이면 false. */
  danger: boolean;
  /** 그 타입에 약점인 팀원(포켓몬 id) */
  weak_members: number[];
  members: WeakFixMember[];
}

export interface LearnMove {
  id: number;
  name: string;
  type: string;
  class: "physical" | "special" | "status";
  power: number | null;
  accuracy: number | null;
  pp: number;
  /** 레벨업으로 배우면 그 레벨 */
  level: number | null;
  /** 기술머신으로 배우면 머신 이름(예: TM69) */
  machine: string | null;
}

export interface MoveTypeGroup {
  type: string;
  /** 이 포켓몬의 타입과 같은 타입(자속)인가 */
  own: boolean;
  /** 피해를 주는 기술 수(변화기 제외) */
  damaging: number;
  moves: LearnMove[];
}

export interface PokemonMoves {
  pokemon_id: number;
  groups: MoveTypeGroup[];
}

/** 한 공격 타입(팀원의 자속)이 굉장한(×2)·통하지 않는(×0) 방어 타입. */
export interface TypeOffense {
  attack_type: string;
  member_ids: number[];
  effective: string[];
  immune: string[];
}

export interface Analysis {
  team: Pokemon[];
  weaknesses: WeaknessRow[];
  weak_spots: string[];
  score: number;
  plan?: SlotPlan | null;
  member_swaps?: MemberSwaps[];
  offense?: Offense;
  weak_fixes?: WeakFix[];
  type_offense?: TypeOffense[];
}

interface Envelope<T> {
  status: boolean;
  data?: T;
  message?: string;
}

const API_BASE = (import.meta.env.VITE_API_BASE ?? "https://tyange.com/api/cms").replace(/\/$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, init);
  const text = await res.text();
  if (!res.ok) throw new Error(text || `요청 실패 (${res.status})`);
  const body = JSON.parse(text) as Envelope<T>;
  if (!body.status || body.data === undefined) throw new Error(body.message ?? "응답이 비어 있습니다.");
  return body.data;
}

export async function fetchPokedex(): Promise<Pokemon[]> {
  return (await request<{ pokemon: Pokemon[] }>("/poketry/pokedex")).pokemon;
}

const movesCache = new Map<number, Promise<PokemonMoves>>();
/** 포켓몬이 배울 수 있는 기술(타입별). 같은 포켓몬은 한 번만 받는다. */
export function fetchMoves(id: number): Promise<PokemonMoves> {
  let cached = movesCache.get(id);
  if (!cached) {
    cached = request<PokemonMoves>(`/poketry/pokedex/${id}/moves`).catch((e) => {
      movesCache.delete(id);
      throw e;
    });
    movesCache.set(id, cached);
  }
  return cached;
}

export async function fetchEvolutions(): Promise<EvolutionNode[]> {
  return (await request<{ chains: EvolutionNode[] }>("/poketry/evolutions")).chains;
}

/** 타입별 방어 줄의 순서. 서버가 정렬해서 준다(`weak`: 위험·약점 많은 순, `strong`: 잘 받아 주는 순). 보내지 않으면 타입 순서. */
export type DefenseSort = "weak" | "strong";

export function analyze(ids: number[], signal?: AbortSignal, sort?: DefenseSort): Promise<Analysis> {
  return request<Analysis>("/poketry/analyze", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ids, limit: 50, ...(sort ? { sort } : {}) }),
    signal,
  });
}
