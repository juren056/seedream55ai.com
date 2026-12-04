# 技术 SEO 审计（完成，2026-11-21）

共检查312个请求URL，得到310个独立最终页面：279个sitemap公开可索引页面、31个有意noindex页面，另有两个语言首页尾斜杠URL经307归并。全部最终HTTP200；无本次发现范围内404/5xx或坏内链。完整图边在 `crawl.json`，汇总在 `crawl-summary.json`。12个robots私有路径被跳过，队列已耗尽，未触及500上限。

技术评分建议：92/100（启发式，不是Google评分）。索引/抓取/SSR/canonical/多语言sitemap基础完整；扣分来自how-to-use语言别名不一致（-6）和尾斜杠永久规范化尚可明确（-2）。安全响应头不作主要SEO扣分。内链机会放入On-Page评价，避免重复扣分。

## 当前通过项

- 主页 HTTP 200，SSR 源码有完整正文、title、description、一个 H1、自指 canonical 和 en/zh-Hans/ja/x-default hreflang。
- 全部279个sitemap URL均HTTP200，无noindex/canonical异常、title/description/H1缺失或重复title；每页正好一个H1。已抓取alternate间无hreflang回链缺失。
- robots 允许公共页面，阻止 admin/settings/api 及中日文对应私有路径；声明的 sitemap 经工具独立验证有效。
- HTTP 到 HTTPS 一次 301；www 最终归并 apex；TLS 1.3 验证通过，证书覆盖两域名且未到期。

## 发现

- Medium（安全加固、非排名阻断）：线上主页缺 HSTS。建议确认全部子域 HTTPS 后分阶段配置；不要直接申请 preload。
- Low：缺 CSP、nosniff、防嵌入策略。CSP 应以 Report-Only 起步并兼顾支付/认证嵌入；不能推断这些缺失正在导致排名下降。
- Medium：279个可索引页面存在4组重复meta description（8页），详情 `crawl-summary.json`。独立搜索意图页面应有独立摘要。
- Medium：EN `/blog/seedream-5-5-how-to-use` 与 JA 别名返回中文主体/标题，canonical指向ZH。只有ZH URL在sitemap；这不是全站语言故障。内容agent独立复核见 `evidence/content/recheck-*.json`、`howto-rendered.json`。在确实只有中文内容时明确归并/路由政策；要开放EN/JA则补齐真实翻译及自指canonical/hreflang。
- High（架构优化，非索引阻断）：完整发现图中35个sitemap URL无来自其他已抓HTML页面的`a href`入链，涵盖价格、四类模型对比、中文how-to-use等重要页面。仅表示本次公开SSR HTML图没有入链，不宣称全网孤立；hreflang、sitemap、自链不计入。完整名单见 `internal-link-gaps.md`。优先从模型选择指南、价格说明、相关生成工具与教程添加上下文链接。
- Low：`/zh/`、`/ja/`分别307至无尾斜杠首页，并正确canonical；因此不是重复首页。若这是永久规范可统一308/301，同时直接使用最终URL。

证据：`evidence/transport.json`、`evidence/robots.json`、`evidence/home-render.json`、`crawl.json`。

限制：无 GSC URL Inspection，因此“可索引”不等于“Google 已索引”；没有据此推断收录数或排名。

多语言依据：https://developers.google.com/search/docs/specialty/international/localized-versions 。Google主要从可见内容判断语言，不能只修改lang标签来修复正文语言。
