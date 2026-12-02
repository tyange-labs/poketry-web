import { describe, expect, it } from "vitest";
import { diffTeams, loadBaseline, sameTeam, saveBaseline } from "./baseline";

function memoryStore(initial?: string) {
  let value: string | null = initial ?? null;
  return {
    getItem: () => value,
    setItem: (_: string, v: string) => void (value = v),
    removeItem: () => void (value = null),
  };
}

describe("기준 엔트리 저장", () => {
  it("저장한 엔트리를 그대로 읽는다", () => {
    const s = memoryStore();
    saveBaseline([6, 445, 448], s);
    expect(loadBaseline(() => true, s)).toEqual([6, 445, 448]);
  });

  it("저장된 것이 없거나 깨졌으면 null", () => {
    expect(loadBaseline(() => true, memoryStore())).toBeNull();
    expect(loadBaseline(() => true, memoryStore("not json"))).toBeNull();
    expect(loadBaseline(() => true, memoryStore('{"a":1}'))).toBeNull();
  });

  it("도감에 없는 번호·중복·6마리 초과는 버린다", () => {
    const s = memoryStore(JSON.stringify([1, 2, 2, 3, 4, 5, 6, 7, 99]));
    expect(loadBaseline((id) => id !== 3, s)).toEqual([1, 2, 4, 5, 6, 7]);
    expect(loadBaseline(() => false, s)).toBeNull();
  });

  it("저장소가 없어도 오류 없이 동작한다", () => {
    expect(loadBaseline(() => true, null)).toBeNull();
    expect(() => saveBaseline([1], null)).not.toThrow();
    const broken = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); }, removeItem: () => {} };
    expect(loadBaseline(() => true, broken)).toBeNull();
    expect(() => saveBaseline([1], broken)).not.toThrow();
  });
});

describe("엔트리 비교", () => {
  it("순서와 상관없이 같은 팀이면 같다", () => {
    expect(sameTeam([1, 2, 3], [3, 1, 2])).toBe(true);
    expect(sameTeam([1, 2], [1, 2, 3])).toBe(false);
    expect(sameTeam([1, 2, 3], [1, 2, 4])).toBe(false);
  });

  it("빠진 것과 들어온 것을 가른다", () => {
    expect(diffTeams([1, 2, 3], [1, 4, 3])).toEqual({ removed: [2], added: [4] });
    expect(diffTeams([1, 2], [1, 2])).toEqual({ removed: [], added: [] });
  });
});
