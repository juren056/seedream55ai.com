# On-page 审计（2026-11-21）

人工评分 **76/100**。最终312请求URL抓取完成；279个sitemap候选无title/description/H1缺失或重复title，存在4组重复description（8页）。35个sitemap URL在本次HTML图无外部页面锚入链，详见internal-link-gaps.md；这些发现纳入页面优化评分，不与技术分重复扣分。

## Medium：中文专有文章的非中文URL仍返回200

- /blog/seedream-5-5-how-to-use：html lang=en，title/H1及正文中文，canonical到 /zh/blog/seedream-5-5-how-to-use。
- /ja/blog/seedream-5-5-how-to-use：html lang=ja，其余同样是中文，canonical也到中文URL。
- /zh/blog/seedream-5-5-how-to-use：中文内容、中文canonical匹配。

原始响应两次抓取一致，英文URL强制浏览器渲染也一致，render sandbox=true。不是仅有文字提取器误识别。站点地图仅收录中文版本，因此不是全站索引阻断。当前抓取样本尚未发现指向这两个非中文别名的内部链接。

建议：明确未翻译路由策略；若内容只发布中文，对非中文别名作明确跳转到中文版本，或提供本地化的未发布状态，避免以英文/日文页面壳返回中文文章。不要只改lang而保留路由语义不清。证据：evidence/content/recheck-\*.json、howto-rendered.json。

## Medium：工具页和提示词页重复description

技术抓取早期样本显示 /seedream-5-5-transparent-png 与 /prompts/transparent-assets、/seedream-5-5-poster-generator 与 /prompts/small-text、/seedream-5-5-multi-turn-editing 与 /prompts/multi-round-editing 共用description。中文release/how-to-use也共享描述。工具页应强调操作、支持格式和下一步；合集页强调提示词种类、可复制方法和修正策略。最终数量以技术抓取为准。

## Metadata模板检测

对36条元数据记录运行包 metadata_template.py，实际输出 pages 数组长度与 pages_checked 均为36；结果 site_risk=low、templated_ratio=0、shared_cta_phrases={}。这是部分样本检测，不代表全站全部URL。这一启发式检测不等于没有重复description，更不能覆盖页面正文模板化。文件 evidence/content/metadata-template.json。

## 正向信号

抽样价格、透明PNG、比较页面均有title、description、单H1、canonical、OG信息。价格页给明确12积分/标准生成与14积分/单参考编辑，且区分最终报价。缺少搜索量、CTR数据，无法量化标题改写收益。
