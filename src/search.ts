import type { Pokemon } from "./api";

export function filterPokemon(all: Pokemon[], query: string, type: string | null): Pokemon[] {
  const q = query.trim().replace(/\s+/g, "");
  return all.filter((p) => {
    if (type && !p.types.includes(type)) return false;
    if (!q) return true;
    return p.name.includes(q) || String(p.species_id) === q;
  });
}
