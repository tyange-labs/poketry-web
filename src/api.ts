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

export interface WeaknessRow {
  attack_type: string;
  weak_weight: number;
  resist_weight: number;
}

export interface SlotItem {
  slot_types: string[];
  covers: string[];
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

export interface Analysis {
  team: Pokemon[];
  weaknesses: WeaknessRow[];
  weak_spots: string[];
  score: number;
  plan?: SlotPlan | null;
  member_swaps?: MemberSwaps[];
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
