<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import Dashboard from "./Dashboard.vue";
import Editor from "./Editor.vue";
import Settings from "./Settings.vue";
import { api, type Kind, type Entry, type State } from "./model";
import "./admin.css";
const state = ref<State>(),
  moduleName = ref("概览"),
  kind = ref<Kind>("journal"),
  password = ref(""),
  message = ref(""),
  editing = ref(false),
  record = ref<Entry>(),
  q = ref(""),
  filter = ref(""),
  category = ref("");
const entries = computed(() =>
  (state.value?.records || []).filter(
    (r) =>
      r.kind === kind.value &&
      (!filter.value || (r.data.draft ? "草稿" : "公开") === filter.value) &&
      (!category.value || r.data.category === category.value) &&
      [r.data.title, ...r.data.tags]
        .join(" ")
        .toLowerCase()
        .includes(q.value.toLowerCase()),
  ),
);
const categories = computed(() => [
  ...new Set(
    state.value?.records
      .filter((r) => r.kind === kind.value)
      .map((r) => r.data.category),
  ),
]);
async function reload() {
  state.value = await api<State>("state");
}
async function login() {
  try {
    await api("login", { password: password.value });
    password.value = "";
    await reload();
    message.value = "";
  } catch (e) {
    message.value = (e as Error).message;
  }
}
onMounted(() =>
  reload().catch((e) => {
    if (!String(e).includes("请登录")) message.value = (e as Error).message;
  }),
);
async function logout() {
  await api("logout", {});
  window.location.reload();
}
function open(item?: Entry) {
  record.value = item;
  editing.value = true;
  message.value = "";
}
function navigate(name: string) {
  if (editing.value && !confirm("离开编辑器？请确认修改已经保存。")) return;
  moduleName.value = name;
  editing.value = false;
  message.value = "";
}
async function publishDelete(r: Pick<Entry, "kind" | "slug" | "mdx">) {
  if (!confirm("把「" + r.slug + "」的删除提交到 GitHub？")) return;
  try {
    await api("publish", { ...r, deleted: true });
    message.value = "删除已提交";
    await reload();
  } catch (e) {
    message.value = (e as Error).message;
  }
}
async function remove(r: Entry) {
  if (!confirm("删除本机文件「" + r.data.title + "」？")) return;
  try {
    await api("delete", { kind: r.kind, slug: r.slug, version: r.version });
    await reload();
    message.value = "已从本机删除";
    if (
      state.value?.github === "已配置" &&
      confirm("将这项删除提交到 GitHub？")
    ) {
      await api("publish", {
        kind: r.kind,
        slug: r.slug,
        deleted: true,
        mdx: r.mdx,
      });
      message.value = "删除已提交";
    }
  } catch (e) {
    message.value += " " + (e as Error).message;
  }
}
</script>
<template>
  <main v-if="!state" class="login">
    <form class="panel" @submit.prevent="login">
      <div class="wordmark">❀ L77-Labs</div>
      <h1>登录管理后台</h1>
      <label
        >本机密码<input
          type="password"
          autofocus
          autocomplete="current-password"
          v-model="password"
          required /></label
      ><button class="primary">登录</button>
      <p class="hint">首次启动的密码显示在本机终端中。</p>
      <p role="status">{{ message }}</p>
    </form>
  </main>
  <div v-else class="layout">
    <aside>
      <div class="identity">
        <span class="avatar">❀</span>
        <div><strong>L77-Labs</strong><small>管理后台</small></div>
      </div>
      <nav>
        <button
          v-for="(n, i) in ['概览', '内容管理', '网站设置']"
          :class="{ active: moduleName === n }"
          @click="navigate(n)"
        >
          <span aria-hidden="true">{{ ["◈", "▤", "⚙"][i] }}</span
          >{{ n }}
        </button>
      </nav>
      <button class="logout" @click="logout">退出登录</button>
    </aside>
    <main class="workspace">
      <p v-if="message" class="notice" role="status">{{ message }}</p>
      <Dashboard v-if="moduleName === '概览'" :state="state" /><Settings
        v-else-if="moduleName === '网站设置'"
        :state="state"
        @saved="reload"
      />
      <Editor
        v-else-if="editing"
        :record="record"
        :state="state"
        :kind="kind"
        @saved="reload"
        @close="editing = false"
      />
      <template v-else
        ><div class="head">
          <div>
            <h1>内容管理</h1>
            <p>管理文章与项目</p>
          </div>
          <button class="primary" @click="open()">
            ＋ 新建{{ kind === "journal" ? "文章" : "项目" }}
          </button>
        </div>
        <div class="tabs">
          <button
            v-for="k in ['journal', 'builds'] as const"
            :class="{ on: kind === k }"
            @click="
              kind = k;
              category = '';
            "
          >
            {{ k === "journal" ? "文章" : "项目" }}（{{
              state.records.filter((r) => r.kind === k).length
            }}）
          </button>
        </div>
        <div class="filters">
          <input
            aria-label="搜索内容"
            v-model="q"
            placeholder="搜索标题、标签…"
          /><select aria-label="筛选状态" v-model="filter">
            <option value="">全部本地状态</option>
            <option>草稿</option>
            <option>公开</option></select
          ><select aria-label="筛选分类" v-model="category">
            <option value="">全部分类</option>
            <option v-for="c in categories">{{ c }}</option>
          </select>
        </div>
        <div class="panel">
          <article class="entry" v-for="r in entries">
            <div>
              <button class="entryTitle" @click="open(r)">
                {{ r.data.title }}</button
              ><small
                >{{ r.data.category }} · {{ r.data.tags.join(" / ") }}</small
              >
            </div>
            <span>{{ r.data.draft ? "本地草稿" : "公开版本" }}</span>
            <div>
              <button @click="open(r)">编辑</button>
              <button @click="remove(r)">删除</button>
            </div>
          </article>
          <div
            class="line"
            v-for="r in state.deletions.filter((r) => r.kind === kind)"
          >
            <span>{{ r.slug }} · 本机已删除</span
            ><button @click="publishDelete(r)">发布删除</button>
          </div>
          <p v-if="!entries.length" class="empty">没有符合条件的内容</p>
        </div></template
      >
    </main>
  </div>
</template>
