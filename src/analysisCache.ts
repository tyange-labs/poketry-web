// 같은 (엔트리, 정렬)의 분석 결과를 한 번만 받아 둔다. 진행 중인 요청도 같이 써서 두 번 보내지 않는다.
// 정렬 토글을 눌렀을 때 서버를 기다리지 않도록, 결과가 오면 반대 정렬을 미리 받아 두는 데 쓴다(prefetch).
export function createAnalysisCache<T, S extends string>(fetcher: (ids: number[], sort: S) => Promise<T>, max = 24) {
  const map = new Map<string, Promise<T>>();
  const keyOf = (ids: number[], sort: S) => `${ids.join(",")}|${sort}`;

  function get(ids: number[], sort: S): Promise<T> {
    const key = keyOf(ids, sort);
    const hit = map.get(key);
    if (hit) return hit;
    const p = fetcher(ids, sort);
    map.set(key, p);
    // 실패한 요청은 남겨 두지 않는다(다시 누르면 다시 받는다).
    p.catch(() => map.delete(key));
    // 오래된 것부터 버린다.
    while (map.size > max) map.delete(map.keys().next().value as string);
    return p;
  }
  /** 결과를 기다리지 않고 받아 두기만 한다. 실패해도 조용히 넘어간다. */
  function prefetch(ids: number[], sort: S): void {
    get(ids, sort).catch(() => undefined);
  }
  return { get, prefetch, has: (ids: number[], sort: S) => map.has(keyOf(ids, sort)) };
}
