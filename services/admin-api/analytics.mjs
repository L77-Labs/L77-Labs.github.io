export async function analytics(env, days, request = fetch) {
  if (![7, 30, 90].includes(days)) throw Error("日期范围无效");
  if (!env.UMAMI_API_KEY || !env.UMAMI_WEBSITE_ID) return { status: "待配置" };
  const endAt = Date.now(),
    startAt = endAt - days * 86400000;
  const read = async (endpoint, params = {}) => {
    const query = new URLSearchParams({
      startAt: String(startAt),
      endAt: String(endAt),
      ...params,
    });
    const result = await request(
      "https://api.umami.is/v1/websites/" +
        encodeURIComponent(env.UMAMI_WEBSITE_ID) +
        "/" +
        endpoint +
        "?" +
        query,
      {
        headers: { Authorization: "Bearer " + env.UMAMI_API_KEY },
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!result.ok) throw Error("Umami 读取失败（" + result.status + "）");
    return result.json();
  };
  const [totals, trend, sources, pages, events] = await Promise.all([
    read("stats"),
    read("pageviews", { unit: "day", timezone: env.TZ || "Asia/Shanghai" }),
    read("metrics", { type: "referrer" }),
    read("metrics", { type: "path", limit: "500" }),
    read("metrics", { type: "event" }),
  ]);
  const count = (v) => (typeof v === "number" ? v : v?.value);
  const visits = count(totals.pageviews),
    visitors = count(totals.visitors);
  if (
    typeof visits !== "number" ||
    typeof visitors !== "number" ||
    !Array.isArray(trend.pageviews) ||
    ![sources, pages, events].every(Array.isArray)
  )
    throw Error("Umami 返回的数据格式异常");
  return {
    status: visits ? "已连接" : "暂无访问",
    visits,
    visitors,
    trend: trend.pageviews,
    sources,
    events,
    articles: pages.filter((p) => /\/journal\/[^/]+\/?$/.test(p.x)),
    projects: pages.filter((p) => /\/builds\/[^/]+\/?$/.test(p.x)),
  };
}
