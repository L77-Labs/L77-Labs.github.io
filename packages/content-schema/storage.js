import yaml from "js-yaml";
export function readDocument(source) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source);
  if (!match) throw Error("缺少内容元数据");
  return {
    data: yaml.load(match[1], { schema: yaml.JSON_SCHEMA }),
    body: source.slice(match[0].length).trim(),
  };
}
export function writeDocument(data, body) {
  return (
    "---\n" +
    yaml.dump(data, { lineWidth: -1, noRefs: true }) +
    "---\n" +
    body.trim() +
    "\n"
  );
}
