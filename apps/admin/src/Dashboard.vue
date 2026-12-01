<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from "vue";
import { api, type Stats, type Deployment, type State } from "./model";
defineProps<{ state: State }>();
const days = ref(30),
  stats = ref<Stats>({ status: "正在读取" }),
  deploy = ref<Deployment>({ status: "正在读取" });
let seq = 0;
async function refresh() {
  const id = ++seq;
  stats.value = { status: "正在读取" };
  try {
    const value = await api<Stats>("analytics?days=" + days.value);
    if (seq === id) stats.value = value;
  } catch (e) {
    if (seq === id) stats.value = { status: (e as Error).message };
  }
}
async function status() {
  try {
    deploy.value = await api<Deployment>("deployment");
  } catch {
    deploy.value = { status: "部署状态读取失败" };
  }
}
watch(days, refresh, { immediate: true });
let timer: ReturnType<typeof setInterval>;
onMounted(() => {
  status();
  timer = setInterval(status, 30000);
});
onUnmounted(() => clearInterval(timer));
const eventNames: Record<string, string> = {
  github_click: "GitHub 点击",
  email_click: "邮件点击",
  project_click: "项目点击",
  project_view: "项目阅读",
  article_view: "文章阅读",
};
function count(name: string) {
  return stats.value.events
    ? (stats.value.events.find((m) => m.x === name)?.y ?? 0)
    : undefined;
}
const metrics = computed(() => [
  ["页面访问量", stats.value.visits],
  ["独立访客", stats.value.visitors],
  ["GitHub 点击", count("github_click")],
  ["邮件点击", count("email_click")],
]);
const popular = ref<"articles" | "projects">("articles");
const points = computed(() => {
  const series = stats.value.trend || [],
    max = Math.max(1, ...series.map((p) => p.y));
  return series
    .map(
      (p, i) =>
        10 +
        (480 * i) / Math.max(series.length - 1, 1) +
        "," +
        (105 - (95 * p.y) / max),
    )
    .join(" ");
});
</script>
<template>
  <div class="head">
    <div>
      <h1>概览</h1>
      <p>网站数据与内容动态</p>
    </div>
    <select aria-label="统计日期范围" v-model.number="days">
      <option v-for="d in [7, 30, 90]" :value="d">过去 {{ d }} 天</option>
    </select>
  </div>
  <div class="metrics">
    <div class="panel" v-for="[name, value] in metrics">
      <strong>{{ value ?? "—" }}</strong
      ><span>{{ name }}</span>
    </div>
  </div>
  <div class="dash">
    <section class="panel">
      <h2>访问趋势</h2>
      <figure v-if="stats.trend?.length">
        <svg viewBox="0 0 500 115" role="img" aria-label="每日访问量">
          <polyline
            :points="points"
            fill="none"
            stroke="#657c62"
            stroke-width="3"
          />
        </svg>
        <figcaption>
          {{ stats.trend[0].x.slice(0, 10) }} —
          {{ stats.trend.at(-1)?.x.slice(0, 10) }}
        </figcaption>
      </figure>
      <p v-else class="empty">{{ stats.status }}</p>
    </section>
    <section class="panel">
      <h2>流量来源</h2>
      <div v-for="m in stats.sources?.slice(0, 5)" class="line">
        <span>{{ m.x || "直接访问" }}</span
        ><b>{{ m.y }}</b>
      </div>
      <p v-if="!stats.sources?.length" class="empty">{{ stats.status }}</p>
    </section>
    <section class="panel">
      <div class="head">
        <h2>热门内容</h2>
        <select aria-label="热门内容类型" v-model="popular">
          <option value="articles">文章</option>
          <option value="projects">项目</option>
        </select>
      </div>
      <div class="line" v-for="m in stats[popular]?.slice(0, 5)">
        {{ m.x }} <b>{{ m.y }}</b>
      </div>
      <p v-if="!stats[popular]?.length" class="empty">{{ stats.status }}</p>
    </section>
    <section class="panel">
      <h2>最近更新</h2>
      <div
        class="line"
        v-for="r in [...state.records]
          .sort((a, b) => (b.updated || '').localeCompare(a.updated || ''))
          .slice(0, 5)"
      >
        <span>{{ r.data.title }}</span
        ><small>{{ r.updated?.slice(0, 10) }}</small>
      </div>
    </section>
    <section class="panel">
      <h2>关键事件</h2>
      <div
        v-for="m in stats.events?.filter((m) => eventNames[m.x])"
        class="line"
      >
        {{ eventNames[m.x] }} <b>{{ m.y }}</b>
      </div>
      <p v-if="!stats.events?.length" class="empty">{{ stats.status }}</p>
    </section>
    <section class="panel">
      <h2>最近部署</h2>
      <p>{{ deploy.status }}</p>
      <small>{{ deploy.sha?.slice(0, 12) }}</small>
      <a v-if="deploy.url" :href="deploy.url" target="_blank" rel="noreferrer"
        >查看工作流 ↗</a
      >
    </section>
  </div>
</template>
