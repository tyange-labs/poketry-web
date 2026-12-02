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
  /** 이 공격 타입의 점수(음수면 약점). 팀 점수는 18개 타입 점수의 합이다. */
  points: number;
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

export interface ThreatRow {
  /** 공격 타입 한 개 또는 두 개 */
  attack: string[];
  /** 이 타입들의 기술 중 하나라도 2배 이상으로 맞는 팀원(포켓몬 id) */
  threatened: number[];
  /** 이 타입들의 기술을 전부 반감 이하로 받는 팀원(포켓몬 id) */
  resists: number[];
  /** 도감에 이 타입들을 가진 포켓몬 수(두 개면 정확히 그 조합, 한 개면 그 타입 전부) */
  dex_weight: number;
}

export interface ThreatSwapOption {
  types: string[];
  pokemon: Pokemon[];
  /** 바꾼 뒤 가장 위험한 공격 타입 조합이 한꺼번에 약하게 하는 팀원 수 */
  worst: number;
  /** 그 인원수에 이르는 조합 수(적을수록 좋다) */
  at_worst: number;
}

export interface ThreatSwaps {
  remove: Pokemon;
  options: ThreatSwapOption[];
}

export interface Threats {
  /** 지금 가장 위험한 공격 타입 조합이 한꺼번에 약하게 하는 팀원 수 */
  worst: number;
  /** 팀에 가장 위험한 공격 타입 조합(위협받는 팀원이 많은 순) */
  danger: ThreatRow[];
  /** 아무도 약하지 않고 받아 내는 팀원이 많은 공격 타입 */
  safe: ThreatRow[];
}

export interface Analysis {
  team: Pokemon[];
  weaknesses: WeaknessRow[];
  weak_spots: string[];
  score: number;
  plan?: SlotPlan | null;
  member_swaps?: MemberSwaps[];
  offense?: Offense;
  threats?: Threats;
  threat_swaps?: ThreatSwaps[];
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

export async function fetchEvolutions(): Promise<EvolutionNode[]> {
  return (await request<{ chains: EvolutionNode[] }>("/poketry/evolutions")).chains;
}

export function analyze(ids: number[], signal?: AbortSignal): Promise<Analysis> {
  return request<Analysis>("/poketry/analyze", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ids, limit: 50 }),
    signal,
  });
}
