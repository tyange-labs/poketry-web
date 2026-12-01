import type { EvolutionNode, Pokemon } from "./api";

export function contains(node: EvolutionNode, speciesId: number): boolean {
  return node.species_id === speciesId || node.evolves_to.some((next) => contains(next, speciesId));
}

export function chainOf(chains: EvolutionNode[], speciesId: number): EvolutionNode | undefined {
  return chains.find((root) => contains(root, speciesId));
}

export function stageCount(node: EvolutionNode): number {
  return 1 + Math.max(0, ...node.evolves_to.map(stageCount));
}

function findNode(node: EvolutionNode, speciesId: number): EvolutionNode | undefined {
  if (node.species_id === speciesId) return node;
  for (const next of node.evolves_to) {
    const found = findNode(next, speciesId);
    if (found) return found;
  }
  return undefined;
}

/** 도감에 있는 진화 후보가 정확히 하나일 때만 그 종을 돌려준다(갈래가 나뉘면 null). */
export function nextSpecies(chains: EvolutionNode[], speciesId: number): number | null {
  const root = chainOf(chains, speciesId);
  const node = root && findNode(root, speciesId);
  const next = node?.evolves_to.filter((n) => n.in_dex) ?? [];
  return next.length === 1 ? next[0]!.species_id : null;
}

/**
 * 같은 후보 목록 안에서 진화로 이어지는 포켓몬을 한 줄(계통)로 묶는다.
 * 줄의 첫 번째가 기본 단계이고, 이어지는 것이 진화형이다. 목록 밖의 진화형은 잇지 않는다.
 * 진화형이 따로 후보로 나오지 않게 하는 용도라서, 순서는 처음 나온 순서를 따른다.
 */
export function evolutionLines(picks: Pokemon[], chains: EvolutionNode[]): Pokemon[][] {
  const successor = new Map<number, Pokemon>();
  const claimed = new Set<number>();
  for (const p of picks) {
    const species = nextSpecies(chains, p.species_id);
    if (species === null) continue;
    const candidates = picks.filter((q) => q.species_id === species);
    const q = candidates.find((c) => c.id === c.species_id) ?? candidates[0];
    if (!q || q.id === p.id || claimed.has(q.id)) continue;
    successor.set(p.id, q);
    claimed.add(q.id);
  }
  const lines: Pokemon[][] = [];
  for (const p of picks) {
    if (claimed.has(p.id)) continue;
    const line = [p];
    const seen = new Set([p.id]);
    for (let cur = successor.get(p.id); cur && !seen.has(cur.id); cur = successor.get(cur.id)) {
      seen.add(cur.id);
      line.push(cur);
    }
    lines.push(line);
  }
  return lines;
}
