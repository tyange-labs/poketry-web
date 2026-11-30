export const MAX_TEAM = 6;

export function parseTeam(search: string, known: (id: number) => boolean): number[] {
  const raw = new URLSearchParams(search).get("ids") ?? "";
  const ids: number[] = [];
  for (const part of raw.split(",")) {
    const id = Number(part.trim());
    if (!Number.isInteger(id) || id <= 0 || !known(id) || ids.includes(id)) continue;
    ids.push(id);
    if (ids.length === MAX_TEAM) break;
  }
  return ids;
}

export function teamSearch(search: string, ids: number[]): string {
  const params = new URLSearchParams(search);
  if (ids.length) params.set("ids", ids.join(","));
  else params.delete("ids");
  const query = params.toString().replace(/%2C/g, ",");
  return query ? `?${query}` : "";
}

export function addMember(team: number[], id: number): number[] {
  if (team.includes(id) || team.length >= MAX_TEAM) return team;
  return [...team, id];
}

export function replaceMember(team: number[], out: number, incoming: number): number[] {
  if (team.includes(incoming)) return team;
  return team.map((id) => (id === out ? incoming : id));
}
