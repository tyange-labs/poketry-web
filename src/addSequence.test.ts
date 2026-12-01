import { describe, expect, it } from "vitest";
import { createAddChoreography } from "./addSequence";

function setup() {
  const log: string[] = [];
  const arrivals: Array<() => void> = [];
  const choreo = createAddChoreography({
    settleMs: 100,
    wait: async (ms) => void log.push(`wait ${ms}`),
  });
  const steps = (extra: { applyFails?: boolean } = {}) => ({
    apply: () => {
      log.push("apply");
      if (extra.applyFails) throw new Error("boom");
    },
    fly: () =>
      new Promise<void>((resolve) => {
        log.push("fly");
        arrivals.push(() => {
          log.push("landed on screen");
          resolve();
        });
      }),
    land: () => log.push("land"),
  });
  return { choreo, log, steps, arrive: (n = 0) => arrivals[n]!() };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("add choreography", () => {
  it("applies the team change first, flies, then lands, settles and releases the gate", async () => {
    const { choreo, log, steps, arrive } = setup();
    const done = choreo.run(7, steps());
    await tick();
    expect(log).toEqual(["apply", "fly"]);
    // 날아가는 동안: 화면은 그대로 두고(gate), 칸은 비어 있고(pending), 알약은 사라져 있다(taken)
    expect(choreo.gate.value).toBe(1);
    expect(choreo.pending.has(7)).toBe(true);
    expect(choreo.taken.has(7)).toBe(true);
    expect(choreo.landed.has(7)).toBe(false);
    arrive();
    await done;
    expect(log).toEqual(["apply", "fly", "landed on screen", "land", "wait 100"]);
    expect(choreo.pending.has(7)).toBe(false);
    expect(choreo.landed.has(7)).toBe(true);
    expect(choreo.gate.value).toBe(0);
  });

  it("keeps the gate shut until every overlapping sequence is done", async () => {
    const { choreo, steps, arrive } = setup();
    const first = choreo.run(1, steps());
    await tick();
    const second = choreo.run(2, steps());
    await tick();
    expect(choreo.gate.value).toBe(2);
    arrive(0);
    await first;
    expect(choreo.gate.value).toBe(1);
    expect(choreo.pending.has(2)).toBe(true);
    arrive(1);
    await second;
    expect(choreo.gate.value).toBe(0);
  });

  it("always releases the gate and the pending slot when a step fails", async () => {
    const { choreo, steps } = setup();
    await expect(choreo.run(3, steps({ applyFails: true }))).rejects.toThrow("boom");
    expect(choreo.gate.value).toBe(0);
    expect(choreo.pending.has(3)).toBe(false);
  });
});
