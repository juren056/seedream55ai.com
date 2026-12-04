# 站点地图审计（2026-11-21）

事实来自 skill 的 `sitemap_discovery.py --expand --json`，见 `evidence/sitemap-discovery.json`。

- 声明地址：https://seedream55ai.com/sitemap.xml；HTTP 200，有效 URLSet。
- 1 个文件，171,618 bytes；279 个唯一 URL；无文件内/跨文件重复，无非法 loc，无跨域 URL。
- 273/279 有有效 lastmod；2026-09-29 至 2026-11-18；最常见日期占35.16%，不存在所有URL统一刷新日期的问题。
- 未截断；无嵌套 sitemap index 或体积超标。
- 常见备选 `/sitemap_index.xml`、`/sitemap-index.xml`、`/wp-sitemap.xml` 的404不是缺陷，已有有效主 sitemap。
- 已完成279/279 URL逐一校验：全部HTTP200、自指canonical、无noindex；未观察到hreflang回链问题。
- 站点地图之外发现31个noindex页面（未翻译的提示词分类及归档视频页面），全部未列入sitemap，属于有意隔离，不作为缺陷。
- 本次HTML发现图没有35个sitemap URL的外部页面锚入链；地图覆盖完整但内容发现与主题关联仍可加强，名单见 `internal-link-gaps.md`。

缺少6个lastmod本身不妨碍收录；仅在有真实显著更新时间时补齐。无法仅凭 sitemap 判定日期真实反映最近修改。
