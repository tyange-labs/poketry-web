import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EvolutionNode, Pokemon, WeaknessRow } from "./api";
import { evolutionLines, nextSpecies } from "./evolution";
import { createHoldEvolve } from "./holdEvolve";
import { multiplierLabel, signed, sortedWeakSpots, statusOf } from "./score";

describe("hold to evolve", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function make(stages: number) {
    const commits: Array<[number, boolean]> = [];
    const hold = createHoldEvolve({ stages, onCommit: (stage, tapped) => commits.push([stage, tapped]) });
    return { hold, commits };
  }

  it("a short press commits the first stage as a tap", () => {
    const { hold, commits } = make(2);
    hold.down();
    vi.advanceTimersByTime(349);
    expect(hold.state.phase).toBe("press");
    hold.up();
    expect(commits).toEqual([[0, true]]);
    expect(hold.state.phase).toBe("idle");
  });

  it("holding past the delay shows the image, then crossfades to the next stage", () => {
    const { hold } = make(2);
    hold.down();
    vi.advanceTimersByTime(350);
    expect(hold.state).toMatchObject({ phase: "hold", stage: 0, evolving: false });
    vi.advanceTimersByTime(80);
    expect(hold.state).toMatchObject({ stage: 0, evolving: true });
    vi.advanceTimersByTime(1300);
    expect(hold.state).toMatchObject({ phase: "hold", stage: 1, evolving: false });
  });

  it("releasing after the evolution commits the evolved stage", () => {
    const { hold, commits } = make(2);
    hold.down();
    vi.advanceTimersByTime(350 + 80 + 1300);
    hold.up();
    expect(commits).toEqual([[1, false]]);
  });

  it("releasing in the middle of the crossfade commits the stage it started from", () => {
    const { hold, commits } = make(2);
    hold.down();
    vi.advanceTimersByTime(350 + 80 + 600);
    expect(hold.state.evolving).toBe(true);
    hold.up();
    expect(commits).toEqual([[0, false]]);
  });

  it("a one-stage line never evolves", () => {
    const { hold, commits } = make(1);
    hold.down();
    vi.advanceTimersByTime(10_000);
    expect(hold.state).toMatchObject({ phase: "hold", stage: 0, evolving: false });
    hold.up();
    expect(commits).toEqual([[0, false]]);
  });

  it("keeps evolving through every stage while held", () => {
    const { hold, commits } = make(3);
    hold.down();
    vi.advanceTimersByTime(350 + 80 + 1300 + 350 + 1300);
    expect(hold.state.stage).toBe(2);
    hold.up();
    expect(commits).toEqual([[2, false]]);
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
  const row = (attack_type: string, weak_weight: number, resist_weight: number): WeaknessRow => ({ attack_type, weak_weight, resist_weight });
  const rows = [row("물", 2, 2), row("격투", 2, 1), row("얼음", 3, 0), row("불꽃", 0, 1)];

  it("orders weak spots from the worst", () => {
    expect(sortedWeakSpots(rows, ["격투", "얼음"])).toEqual(["얼음", "격투"]);
  });

  it("tells weak, tie and ok apart", () => {
    const weakSpots = ["격투", "얼음"];
    expect(statusOf(rows[0]!, weakSpots)).toBe("tie");
    expect(statusOf(rows[1]!, weakSpots)).toBe("weak");
    expect(statusOf(rows[3]!, weakSpots)).toBe("ok");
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
