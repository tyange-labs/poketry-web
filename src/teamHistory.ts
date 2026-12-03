import { useManualRefHistory } from "@vueuse/core";
import type { Ref } from "vue";

export const HISTORY_CAPACITY = 20;

/**
 * 엔트리의 되돌리기·다시 실행. 스냅샷을 쌓는 일은 VueUse(`useManualRefHistory`)에 맡긴다.
 * 엔트리 배열은 늘 새 배열로 바꾸므로 복제 없이 그대로 쌓아도 안전하다.
 */
export function createTeamHistory(source: Ref<number[]>) {
  const h = useManualRefHistory(source, { capacity: HISTORY_CAPACITY });
  return {
    canUndo: h.canUndo,
    canRedo: h.canRedo,
    undo: h.undo,
    redo: h.redo,
    /** 엔트리를 바꾼 **뒤에** 부른다. 다시 실행 목록은 여기서 비워진다. */
    record: h.commit,
    /** 지금 값을 처음 상태로 삼고 기록을 비운다(주소·저장값에서 처음 불러온 직후). */
    rebase() {
      h.commit();
      h.clear();
    },
  };
}
