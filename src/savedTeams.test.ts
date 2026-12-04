import { describe, expect, it } from "vitest";
import { addSaved, defaultName, findSame, MAX_SAVED, parseSaved, removeSaved, renameSaved, type SavedTeam } from "./savedTeams";

const item = (id: string, ids: number[], name = "엔트리 1"): SavedTeam => ({ id, name, ids, savedAt: 1 });

describe("저장한 엔트리", () => {
  it("새 항목을 맨 위에 넣고 이름은 안 쓴 번호로 붙인다", () => {
    const a = addSaved([], [1, 2], 10, "a");
    expect(a.ok && a.item.name).toBe("엔트리 1");
    const b = addSaved(a.ok ? a.list : [], [3], 20, "b");
    expect(b.ok && b.list.map((s) => s.id)).toEqual(["b", "a"]);
    expect(b.ok && b.item.name).toBe("엔트리 2");
  });

  it("이름이 지워진 번호는 다시 쓴다", () => {
    expect(defaultName([item("a", [1], "엔트리 2")])).toBe("엔트리 1");
  });

  it("같은 구성(순서 무관)은 두 번 저장하지 않는다", () => {
    const list = [item("a", [1, 2, 3])];
    expect(addSaved(list, [3, 2, 1], 1, "b")).toEqual({ ok: false, reason: "duplicate" });
    expect(findSame(list, [2, 3, 1])?.id).toBe("a");
  });

  it("비었거나 가득 차면 저장하지 않는다", () => {
    expect(addSaved([], [], 1, "x")).toEqual({ ok: false, reason: "empty" });
    const full = Array.from({ length: MAX_SAVED }, (_, i) => item(`i${i}`, [i + 1], `엔트리 ${i + 1}`));
    expect(addSaved(full, [999], 1, "x")).toEqual({ ok: false, reason: "full" });
  });

  it("이름 바꾸기·지우기", () => {
    const list = [item("a", [1]), item("b", [2], "엔트리 2")];
    expect(renameSaved(list, "a", "  불꽃팀 ")[0]!.name).toBe("불꽃팀");
    expect(renameSaved(list, "a", "   ")).toBe(list);
    expect(removeSaved(list, "a").map((s) => s.id)).toEqual(["b"]);
  });

  it("깨진 저장값은 버리고 쓸 수 있는 항목만 읽는다", () => {
    expect(parseSaved("nope")).toEqual([]);
    expect(parseSaved(null)).toEqual([]);
    const raw = JSON.stringify([{ id: "a", name: "x", ids: [1, 1, "z", 2], savedAt: 1 }, { id: "b", name: 3, ids: [1], savedAt: 1 }, { id: "c", name: "빈", ids: [], savedAt: 1 }]);
    expect(parseSaved(raw)).toEqual([{ id: "a", name: "x", ids: [1, 2], savedAt: 1 }]);
  });
});
