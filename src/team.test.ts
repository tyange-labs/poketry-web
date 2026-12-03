import { describe, expect, it } from "vitest";
import { teamQuery } from "./team";

describe("teamQuery", () => {
  it("ids만 바꾸고 다른 쿼리는 지킨다", () => {
    expect(teamQuery({ ids: "6", debug: "1" }, [6, 25])).toEqual({ ids: "6,25", debug: "1" });
  });
  it("엔트리가 비면 ids를 뺀다", () => {
    expect(teamQuery({ ids: "6", debug: "1" }, [])).toEqual({ debug: "1" });
  });
  it("원래 쿼리를 건드리지 않는다", () => {
    const q = { ids: "6" };
    teamQuery(q, [1]);
    expect(q).toEqual({ ids: "6" });
  });
});
