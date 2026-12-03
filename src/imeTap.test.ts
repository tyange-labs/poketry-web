import { describe, expect, it, vi } from "vitest";
import { createImeSafeTap } from "./imeTap";

function setup() {
  let t = 1000;
  const tap = createImeSafeTap(() => t);
  const run = vi.fn();
  const btn = {};
  return { tap, run, btn, advance: (ms: number) => (t += ms) };
}

describe("조합 직후 첫 누름", () => {
  it("평소 클릭은 click에서 한 번만 실행된다", () => {
    const { tap, run, btn } = setup();
    tap.down(btn);
    tap.up(btn, run);
    tap.click(run);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("조합이 끝난 직후 down 없이 up만 오면 그때 실행하고, 이어지는 click은 무시한다", () => {
    const { tap, run, btn, advance } = setup();
    tap.compositionEnded();
    advance(88);
    tap.up(btn, run);
    expect(run).toHaveBeenCalledTimes(1);
    tap.click(run);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("조합과 상관없이 down 없는 up은 무시한다(다른 곳을 누르고 끌어 온 경우)", () => {
    const { tap, run, btn, advance } = setup();
    advance(5000);
    tap.up(btn, run);
    expect(run).not.toHaveBeenCalled();
  });

  it("조합이 끝났어도 down이 이 버튼에 정상으로 왔으면 click이 한 번만 실행한다", () => {
    const { tap, run, btn } = setup();
    tap.compositionEnded();
    tap.down(btn);
    tap.up(btn, run);
    tap.click(run);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("무시 구간이 지나면 다음 click은 다시 실행된다", () => {
    const { tap, run, btn, advance } = setup();
    tap.compositionEnded();
    tap.up(btn, run);
    advance(500);
    tap.click(run);
    expect(run).toHaveBeenCalledTimes(2);
  });
});
