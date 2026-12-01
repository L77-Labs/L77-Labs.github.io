<script setup lang="ts">
import { ref, computed } from "vue";
import { schemas, slugSchema } from "@l77/schema";
import { api, statusNames, type Entry, type Kind, type State } from "./model";
const props = defineProps<{ state: State; kind: Kind; record?: Entry }>();
const emit = defineEmits<{ saved: []; close: [] }>();
const base = {
  title: "",
  description: "",
  titleEn: "",
  descriptionEn: "",
  category:
    props.kind === "journal" ? props.state.settings.categories[0] : "Web",
  tags: [],
  cover: "",
  draft: true,
  featured: false,
  bodyEn: "",
  seoTitle: "",
  seoDescription: "",
};
const form = ref<Entry>(
  props.record
    ? JSON.parse(JSON.stringify(props.record))
    : {
        kind: props.kind,
        slug: "",
        version: null,
        body: "",
        data:
          props.kind === "journal"
            ? { ...base, date: new Date().toLocaleDateString("sv-SE") }
            : { ...base, status: "Building", order: 0, github: "", demo: "" },
      },
);
const tab = ref("基本信息"),
  message = ref(""),
  busy = ref(false),
  preview = ref(""),
  language = ref("中文"),
  previewOpen = ref(false),
  localMedia = ref([...props.state.media]);
const tags = computed({
  get: () => form.value.data.tags.join("，"),
  set: (v: string) =>
    (form.value.data.tags = v
      .split(/[,，]/)
      .map((t) => t.trim())
      .filter(Boolean)),
});
const tabs = ["基本信息", "内容编辑", "搜索信息"];
async function perform(work: () => Promise<void>) {
  if (busy.value) return;
  busy.value = true;
  message.value = "";
  try {
    await work();
  } catch (e) {
    message.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
async function save(publish: boolean, draft: boolean) {
  const f = form.value;
  if (!slugSchema.safeParse(f.slug).success) {
    message.value = "网址标识请使用小写字母、数字和连字符";
    return;
  }
  const parsed = schemas[f.kind].safeParse({ ...f.data, draft });
  if (!parsed.success) {
    message.value = "请检查必填字段、日期和链接";
    return;
  }
  if (
    (publish || f.version) &&
    !confirm(publish ? "保存并发布此内容到 GitHub？" : "覆盖本机保存的此内容？")
  )
    return;
  await perform(async () => {
    const saved = await api<{ version: string }>("content", {
      ...f,
      data: parsed.data,
    });
    f.version = saved.version;
    f.data.draft = draft;
    emit("saved");
    message.value = "已保存到本机";
    if (publish) {
      try {
        await api("publish", {
          kind: f.kind,
          slug: f.slug,
          version: f.version,
        });
        message.value = "已提交到 GitHub，可在概览查看部署结果";
      } catch (e) {
        message.value = "已保存到本机。" + (e as Error).message;
      }
    }
  });
}
async function showPreview() {
  await perform(async () => {
    preview.value = (
      await api<{ html: string }>("preview", {
        body:
          language.value === "中文" ? form.value.body : form.value.data.bodyEn,
      })
    ).html;
    previewOpen.value = true;
  });
}
async function upload(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  await perform(async () => {
    if (file.size > 5242880) throw Error("图片须在 5 MB 以内");
    const content = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(",")[1]);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
    const result = await api<{ name: string }>("media", { data: content });
    form.value.data.cover = result.name;
    localMedia.value.push(result.name.slice(6));
    message.value = "封面已上传到本机";
    emit("saved");
  });
}
</script>
<template>
  <div class="head">
    <div>
      <button class="back" @click="emit('close')">← 内容管理</button>
      <h1>
        {{ record ? "编辑" : "新建" }}{{ kind === "journal" ? "文章" : "项目" }}
      </h1>
    </div>
    <div class="actions">
      <button @click="showPreview">预览</button
      ><button :disabled="busy || form.mdx" @click="save(false, true)">
        保存草稿</button
      ><button :disabled="busy || form.mdx" @click="save(false, false)">
        保存本地版本</button
      ><button
        class="primary"
        :disabled="busy || form.mdx"
        @click="save(true, false)"
      >
        发布
      </button>
    </div>
  </div>
  <p v-if="message" role="status" class="notice">{{ message }}</p>
  <p v-if="form.mdx">此 MDX 文件由本机代码编辑器维护。</p>
  <div class="tabs">
    <button v-for="t in tabs" :class="{ on: tab === t }" @click="tab = t">
      {{ t }}
    </button>
  </div>
  <div class="panel fields" :class="{ split: tab === '基本信息' }">
    <template v-if="tab === '基本信息'"
      ><section>
        <label
          >网址标识<input
            v-model="form.slug"
            :disabled="Boolean(form.version)"
            placeholder="my-project"
        /></label>
        <label>中文标题 *<input v-model="form.data.title" /></label
        ><label>英文标题<input v-model="form.data.titleEn" /></label>
        <label
          >中文摘要 *<textarea
            v-model="form.data.description"
          ></textarea></label
        ><label
          >英文摘要<textarea v-model="form.data.descriptionEn"></textarea>
        </label>
        <label
          >分类<input list="categories" v-model="form.data.category" /><datalist
            id="categories"
          >
            <option v-for="c in state.settings.categories">{{ c }}</option>
          </datalist></label
        >
      </section>
      <section>
        <label>标签（逗号分隔）<input v-model="tags" /></label
        ><label v-if="kind === 'journal'"
          >日期<input type="date" v-model="form.data.date"
        /></label>
        <template v-else
          ><label
            >项目状态<select v-model="form.data.status">
              <option v-for="(label, k) in statusNames" :value="k">
                {{ label }}
              </option>
            </select></label
          ><label
            >展示顺序<input
              type="number"
              min="0"
              v-model.number="form.data.order" /></label
          ><label>GitHub 地址<input v-model="form.data.github" /></label
          ><label>演示地址<input v-model="form.data.demo" /></label
          ><label class="inline"
            ><input
              type="checkbox"
              v-model="form.data.featured"
            />首页精选</label
          ></template
        >
        <label
          >封面<select v-model="form.data.cover">
            <option value="">默认封面</option>
            <option v-for="m in localMedia" :value="'media/' + m">
              {{ m }}
            </option>
          </select></label
        ><label
          >上传封面<input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            @change="upload"
        /></label>
        <img
          class="coverPreview"
          v-if="form.data.cover"
          :src="'/' + form.data.cover"
          alt="封面预览"
        />
      </section> </template
    ><template v-else-if="tab === '内容编辑'"
      ><label
        >中文正文 · Markdown<textarea
          rows="14"
          v-model="form.body"
        ></textarea></label
      ><label
        >英文正文 · Markdown<textarea
          rows="12"
          v-model="form.data.bodyEn"
        ></textarea></label
    ></template>
    <template v-else
      ><label>搜索标题<input v-model="form.data.seoTitle" /></label
      ><label
        >搜索摘要<textarea v-model="form.data.seoDescription"></textarea></label
    ></template>
  </div>
  <dialog :open="previewOpen" v-if="previewOpen" class="preview">
    <div class="actions">
      <select v-model="language" @change="showPreview">
        <option>中文</option>
        <option>英文</option></select
      ><button @click="previewOpen = false">关闭预览</button>
    </div>
    <h2>{{ language === "中文" ? form.data.title : form.data.titleEn }}</h2>
    <p>
      {{
        language === "中文" ? form.data.description : form.data.descriptionEn
      }}
    </p>
    <div v-html="preview"></div>
  </dialog>
</template>
