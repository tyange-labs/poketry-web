import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EvolutionNode, Pokemon, WeaknessRow } from "./api";
import { evolutionLines, nextSpecies } from "./evolution";
import { createHoldEvolve } from "./holdEvolve";
import { multiplierLabel, signed, sortedWeakSpots, statusOf } from "./score";

describe("hold to evolve", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  // 화면의 스프링 대신, 목표가 바뀌면 진행도를 그 값으로 두는 단순한 대역을 쓴다.
  function make(stages: number) {
    const commits: Array<[number, boolean]> = [];
    const targets: number[] = [];
    let progress = 0;
    const hold = createHoldEvolve({
      stages,
      drive: (t) => {
        targets.push(t);
        progress = t;
      },
      getProgress: () => progress,
      onCommit: (stage, tapped) => commits.push([stage, tapped]),
    });
    return { hold, commits, targets, setProgress: (p: number) => (progress = p) };
  }

  it("a short press commits the first stage as a tap", () => {
    const { hold, commits, targets } = make(2);
    hold.down();
    vi.advanceTimersByTime(349);
    expect(hold.state.phase).toBe("press");
    hold.up();
    expect(commits).toEqual([[0, true]]);
    expect(targets).toEqual([]);
    expect(hold.state.phase).toBe("idle");
  });

  it("holding past the delay starts heading for the next stage", () => {
    const { hold, targets } = make(2);
    hold.down();
    vi.advanceTimersByTime(350);
    expect(hold.state.phase).toBe("hold");
    expect(targets).toEqual([]);
    vi.advanceTimersByTime(80);
    expect(targets).toEqual([1]);
  });

  it("releasing after the evolution commits the evolved stage", () => {
    const { hold, commits } = make(2);
    hold.down();
    vi.advanceTimersByTime(500);
    hold.up();
    expect(commits).toEqual([[1, false]]);
  });

  it("commits the stage that is closest to what is on screen", () => {
    const { hold, commits, setProgress } = make(2);
    hold.down();
    vi.advanceTimersByTime(500);
    setProgress(0.4);
    hold.up();
    hold.down();
    vi.advanceTimersByTime(500);
    setProgress(0.6);
    hold.up();
    expect(commits).toEqual([[0, false], [1, false]]);
  });

  it("a one-stage line never evolves", () => {
    const { hold, commits, targets } = make(1);
    hold.down();
    vi.advanceTimersByTime(10_000);
    expect(targets).toEqual([]);
    hold.up();
    expect(commits).toEqual([[0, false]]);
  });

  it("keeps heading for every stage while held", () => {
    const { hold, commits, targets } = make(3);
    hold.down();
    vi.advanceTimersByTime(350 + 80 + 1800);
    expect(targets).toEqual([1, 2]);
    hold.up();
    expect(commits).toEqual([[2, false]]);
  });

  it("moving onto the cancel mark returns to the base form and stops evolving", () => {
    const { hold, commits, targets } = make(3);
    hold.down();
    vi.advanceTimersByTime(350 + 80 + 1800);
    hold.revert();
    expect(hold.state).toEqual({ phase: "hold", reverted: true });
    expect(targets.at(-1)).toBe(0);
    vi.advanceTimersByTime(10_000);
    expect(targets.at(-1)).toBe(0);
    hold.up();
    expect(commits).toEqual([[0, false]]);
  });

  it("leaving the cancel mark resumes evolving from the base form", () => {
    const { hold, commits, targets } = make(2);
    hold.down();
    vi.advanceTimersByTime(500);
    hold.revert();
    hold.resume();
    expect(hold.state.reverted).toBe(false);
    vi.advanceTimersByTime(450);
    expect(targets.at(-1)).toBe(1);
    hold.up();
    expect(commits).toEqual([[1, false]]);
  });

  it("revert and resume do nothing outside a long press", () => {
    const { hold } = make(2);
    hold.revert();
    hold.resume();
    expect(hold.state.phase).toBe("idle");
    hold.down();
    hold.revert();
    expect(hold.state.reverted).toBe(false);
  });

  it("cancel drops the press without committing", () => {
    const { hold, commits } = make(2);
    hold.down();
    vi.advanceTimersByTime(500);
    hold.cancel();
    vi.advanceTimersByTime(5000);
    expect(commits).toEqual([]);
    expect(hold.state.phase).toBe("idle");
  });
});

describe("evolution lines", () => {
  const leaf = (species_id: number, in_dex = true): EvolutionNode => ({ species_id, name: "", in_dex, evolves_to: [] });
  const zubat: EvolutionNode = { ...leaf(41), evolves_to: [{ ...leaf(42), evolves_to: [leaf(169)] }] };
  const eevee: EvolutionNode = { ...leaf(133), evolves_to: [leaf(134), leaf(135)] };
  const chains = [zubat, eevee, { ...leaf(10), evolves_to: [leaf(11, false)] }];
  const mon = (id: number, species_id = id): Pokemon => ({ id, species_id, name: String(id), types: ["독"], capture_rate: 45 });

  it("finds a single in-dex successor only", () => {
    expect(nextSpecies(chains, 41)).toBe(42);
    expect(nextSpecies(chains, 133)).toBeNull();
    expect(nextSpecies(chains, 10)).toBeNull();
    expect(nextSpecies(chains, 169)).toBeNull();
  });

  it("merges an evolution into the base pick's line", () => {
    const lines = evolutionLines([mon(169), mon(42), mon(41), mon(15)], chains);
    expect(lines.map((l) => l.map((p) => p.id))).toEqual([[41, 42, 169], [15]]);
  });

  it("leaves unrelated and branching picks as separate lines", () => {
    const lines = evolutionLines([mon(133), mon(134), mon(135)], chains);
    expect(lines.map((l) => l.map((p) => p.id))).toEqual([[133], [134], [135]]);
  });

  it("does not chain across a missing stage", () => {
    expect(evolutionLines([mon(41), mon(169)], chains).map((l) => l.map((p) => p.id))).toEqual([[41], [169]]);
  });

  it("links a base form, not a mega form of the same species", () => {
    const lines = evolutionLines([mon(41), mon(10042, 42), mon(42)], chains);
    expect(lines.map((l) => l.map((p) => p.id))).toEqual([[41, 42], [10042]]);
  });
});

describe("score helpers", () => {
  const row = (attack_type: string, weak_weight: number, resist_weight: number, weak4_count = 0): WeaknessRow => ({ attack_type, weak_weight, resist_weight, points: resist_weight - weak_weight, weak_count: weak_weight, weak4_count, resist_count: resist_weight, immune_count: 0, weak_ids: [], resist_ids: [], immune_ids: [] });
  const rows = [row("물", 2, 2), row("격투", 2, 1), row("얼음", 3, 0), row("불꽃", 0, 1)];

  it("orders weak spots from the worst", () => {
    expect(sortedWeakSpots(rows, ["격투", "얼음"])).toEqual(["얼음", "격투"]);
  });

  it("tells weak, tie and ok apart", () => {
    const weakSpots = ["격투", "얼음"];
    expect(statusOf(rows[0]!, weakSpots)).toBe("tie");
    expect(statusOf(rows[1]!, weakSpots)).toBe("weak");
    expect(statusOf(rows[3]!, weakSpots)).toBe("ok");
    expect(statusOf(row("땅", 1, 0, 1), weakSpots)).toBe("tie");
  });

  it("formats numbers and multipliers", () => {
    expect(signed(3)).toBe("+3");
    expect(signed(-2)).toBe("−2");
    expect(signed(0)).toBe("0");
    expect(multiplierLabel(0.5)).toBe("½");
    expect(multiplierLabel(0.25)).toBe("¼");
    expect(multiplierLabel(0)).toBe("무효");
    expect(multiplierLabel(4)).toBe("×4");
  });
});
