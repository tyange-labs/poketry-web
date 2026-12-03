import { describe, expect, it, vi } from "vitest";
import { createAnalysisCache } from "./analysisCache";

describe("분석 결과 캐시", () => {
  it("같은 엔트리·정렬은 한 번만 요청하고, 진행 중인 요청도 같이 쓴다", async () => {
    const fetcher = vi.fn(async (ids: number[], sort: string) => `${ids.join()}:${sort}`);
    const cache = createAnalysisCache(fetcher);
    const [a, b] = await Promise.all([cache.get([1, 2], "weak"), cache.get([1, 2], "weak")]);
    expect(a).toBe("1,2:weak");
    expect(b).toBe(a);
    await cache.get([1, 2], "weak");
    expect(fetcher).toHaveBeenCalledTimes(1);
    await cache.get([1, 2], "strong");
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("prefetch로 받아 두면 이어지는 get은 기다리지 않는다", async () => {
    const fetcher = vi.fn(async () => "ok");
    const cache = createAnalysisCache(fetcher);
    cache.prefetch([1], "strong");
    expect(cache.has([1], "strong")).toBe(true);
    await cache.get([1], "strong");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("실패한 요청은 남기지 않아 다시 받을 수 있다", async () => {
    const fetcher = vi.fn().mockRejectedValueOnce(new Error("x")).mockResolvedValueOnce("ok");
    const cache = createAnalysisCache(fetcher);
    await expect(cache.get([1], "weak")).rejects.toThrow("x");
    await Promise.resolve();
    expect(cache.has([1], "weak")).toBe(false);
    await expect(cache.get([1], "weak")).resolves.toBe("ok");
  });

  it("가득 차면 오래된 것부터 버린다", async () => {
    const cache = createAnalysisCache(async () => "v", 2);
    await cache.get([1], "weak");
    await cache.get([2], "weak");
    await cache.get([3], "weak");
    expect(cache.has([1], "weak")).toBe(false);
    expect(cache.has([3], "weak")).toBe(true);
  });
});
