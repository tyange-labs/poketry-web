import type { EvolutionNode } from "./api";

export function contains(node: EvolutionNode, speciesId: number): boolean {
  return node.species_id === speciesId || node.evolves_to.some((next) => contains(next, speciesId));
}

export function chainOf(chains: EvolutionNode[], speciesId: number): EvolutionNode | undefined {
  return chains.find((root) => contains(root, speciesId));
}

export function stageCount(node: EvolutionNode): number {
  return 1 + Math.max(0, ...node.evolves_to.map(stageCount));
}
