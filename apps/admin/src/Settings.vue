<script setup lang="ts">
import { ref } from "vue";
import { api, type Settings, type State } from "./model";
const props = defineProps<{ state: State }>(),
  emit = defineEmits<{ saved: [] }>();
const form = ref<Settings>(JSON.parse(JSON.stringify(props.state.settings))),
  version = ref(props.state.settingsVersion);
const tab = ref("基础设置"),
  message = ref(""),
  busy = ref(false);
const fields = {
  基础设置: {
    name: "网站名称",
    description: "中文简介",
    descriptionEn: "英文简介",
    github: "GitHub 地址",
    email: "联系邮箱",
  },
  首页配置: {
    hero: "中文主标题",
    heroEn: "英文主标题",
    subtitle: "中文副标题",
    subtitleEn: "英文副标题",
  },
  关于页面: {
    about: "中文个人介绍",
    aboutEn: "英文个人介绍",
    cooperation: "中文交流说明",
    cooperationEn: "英文交流说明",
  },
};
type TextKey =
  | "name"
  | "description"
  | "descriptionEn"
  | "github"
  | "email"
  | "hero"
  | "heroEn"
  | "subtitle"
  | "subtitleEn"
  | "about"
  | "aboutEn"
  | "cooperation"
  | "cooperationEn";
const projects = props.state.records
  .filter((r) => r.kind === "builds" && !r.data.draft)
  .sort((a, b) => (a.data.order || 0) - (b.data.order || 0));
function move(i: number, step: number) {
  const list = form.value.featuredSelection;
  if (list && list[i + step]) list.splice(i + step, 0, ...list.splice(i, 1));
}
async function save(release: boolean) {
  if (!confirm(release ? "保存并发布网站设置？" : "覆盖本机网站设置？")) return;
  busy.value = true;
  message.value = "";
  try {
    const result = await api<{ version: string }>("settings", {
      data: form.value,
      version: version.value,
    });
    version.value = result.version;
    message.value = "设置已保存到本机";
    emit("saved");
    if (release) {
      await api("publish", { kind: "settings", version: version.value });
      message.value = "设置已提交，请在概览查看部署进度";
    }
  } catch (e) {
    message.value += " " + (e as Error).message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div class="head">
    <div>
      <h1>网站设置</h1>
      <p>网站基础信息与首页配置</p>
    </div>
    <div class="actions">
      <button :disabled="busy" @click="save(false)">保存设置</button
      ><button class="primary" :disabled="busy" @click="save(true)">
        发布设置
      </button>
    </div>
  </div>
  <p v-if="message" role="status" class="notice">{{ message }}</p>
  <div class="tabs">
    <button
      v-for="(_, k) in fields"
      :class="{ on: tab === k }"
      @click="tab = k"
    >
      {{ k }}
    </button>
  </div>
  <div class="panel fields">
    <label v-for="(label, k) in fields[tab as keyof typeof fields]"
      >{{ label }}<input v-model="form[k as TextKey]"
    /></label>
    <template v-if="tab === '基础设置'"
      ><label
        >文章分类（逗号分隔）<input
          :value="form.categories.join('，')"
          @change="
            form.categories = ($event.target as HTMLInputElement).value
              .split(/[,，]/)
              .map((s) => s.trim())
              .filter(Boolean)
          " /></label
      ><label class="inline"
        ><input type="checkbox" v-model="form.english" />启用英文页面</label
      ><label
        >首页默认语言<select v-model="form.defaultLanguage">
          <option value="zh">中文</option>
          <option value="en" :disabled="!form.english">英文</option>
        </select></label
      >
      <p>GitHub · {{ state.github }}　Umami · {{ state.umami }}</p></template
    >
    <template v-if="tab === '首页配置'"
      ><label
        >最近文章数量<input
          type="number"
          min="3"
          max="5"
          v-model.number="form.journalCount" /></label
      ><label
        >精选项目数量<input
          type="number"
          min="1"
          max="20"
          v-model.number="form.featuredCount" /></label
      ><label
        >默认选中项目<select v-model="form.defaultBuild">
          <option value="">第一个项目</option>
          <option v-for="r in projects" :value="r.slug">
            {{ r.data.title }}
          </option>
        </select></label
      ><label class="inline"
        ><input
          type="checkbox"
          :checked="form.featuredSelection !== null"
          @change="
            form.featuredSelection =
              form.featuredSelection === null
                ? projects.filter((r) => r.data.featured).map((r) => r.slug)
                : null
          "
        />手动选择及排序（默认采用项目精选和顺序）</label
      >
      <template v-if="form.featuredSelection"
        ><label v-for="p in projects" class="inline"
          ><input
            type="checkbox"
            v-model="form.featuredSelection"
            :value="p.slug"
          />{{ p.data.title }}</label
        >
        <div class="sort" v-for="(slug, i) in form.featuredSelection">
          {{ projects.find((p) => p.slug === slug)?.data.title || slug }}
          <button @click="move(i, -1)" :disabled="i === 0">上移</button>
          <button
            @click="move(i, 1)"
            :disabled="i === form.featuredSelection.length - 1"
          >
            下移
          </button>
        </div></template
      ></template
    >
  </div>
</template>
