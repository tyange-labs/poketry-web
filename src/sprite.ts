const BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon";

export function spriteUrls(id: number, speciesId: number): string[] {
  const urls = [`${BASE}/${id}.png`];
  if (speciesId !== id) urls.push(`${BASE}/${speciesId}.png`);
  return urls;
}
