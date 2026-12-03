import { describe, expect, it } from "vitest";
import { ref } from "vue";
import { createTeamHistory, HISTORY_CAPACITY } from "./teamHistory";

function setup(initial: number[]) {
  const team = ref<number[]>([]);
  const history = createTeamHistory(team);
  team.value = initial;
  history.rebase();
  const change = (next: number[]) => {
    team.value = next;
    history.record();
  };
  return { team, history, change };
}

describe("엔트리 되돌리기·다시 실행", () => {
  it("처음 불러온 값은 되돌릴 기록이 아니다", () => {
    const { history } = setup([6, 25]);
    expect(history.canUndo.value).toBe(false);
    expect(history.canRedo.value).toBe(false);
  });

  it("바꾼 것을 되돌렸다가 다시 실행한다", () => {
    const { team, history, change } = setup([6]);
    change([6, 25]);
    change([6, 25, 130]);
    history.undo();
    expect(team.value).toEqual([6, 25]);
    history.undo();
    expect(team.value).toEqual([6]);
    expect(history.canUndo.value).toBe(false);
    history.redo();
    history.redo();
    expect(team.value).toEqual([6, 25, 130]);
    expect(history.canRedo.value).toBe(false);
  });

  it("되돌린 뒤 새로 바꾸면 다시 실행 목록이 사라진다", () => {
    const { team, history, change } = setup([6]);
    change([6, 25]);
    history.undo();
    expect(history.canRedo.value).toBe(true);
    change([6, 94]);
    expect(history.canRedo.value).toBe(false);
    history.undo();
    expect(team.value).toEqual([6]);
  });

  it("기록은 최대 개수까지만 남는다", () => {
    const { history, change } = setup([]);
    for (let i = 1; i <= HISTORY_CAPACITY + 5; i++) change([i]);
    let steps = 0;
    while (history.canUndo.value) {
      history.undo();
      steps++;
    }
    expect(steps).toBe(HISTORY_CAPACITY);
  });
});
