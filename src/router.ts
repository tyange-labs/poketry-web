import { createRouter, createWebHistory } from "vue-router";
import FixPage from "./pages/FixPage.vue";
import SavedPage from "./pages/SavedPage.vue";
import ComparePage from "./pages/ComparePage.vue";
import CheatPage from "./pages/CheatPage.vue";
import HomePage from "./pages/HomePage.vue";

// 엔트리는 어느 화면에서나 주소 쿼리 `?ids=`로 들고 다닌다.
export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", name: "home", component: HomePage },
    { path: "/fix/:type", name: "fix", component: FixPage, props: true },
    { path: "/teams", name: "saved", component: SavedPage },
    { path: "/teams/compare", name: "compare", component: ComparePage },
    { path: "/teams/cheat", name: "cheat", component: CheatPage },
    { path: "/:rest(.*)*", redirect: (to) => ({ name: "home", query: to.query }) },
  ],
  // 뒤로가기는 있던 자리로, 새 화면은 맨 위로. 엔트리가 바뀌어 쿼리만 달라질 때는 스크롤을 건드리지 않는다.
  scrollBehavior(to, from, saved) {
    if (saved) return saved;
    if (to.path === from.path) return false;
    return { top: 0 };
  },
});
