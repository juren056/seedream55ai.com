# 内容质量审计（2026-11-21）

状态：公开页面代表样本审计完成；全站抓取统计由 crawl.json 补充。人工内容评分 **62/100**，不是 Google 分数，也不代表处罚概率。

## 已做好的部分

- 首页确实有生成器、场景、模型表和费用说明，覆盖交易型意图。
- /about、/contact、/evaluation-method 清楚说明独立服务、支持渠道、编辑示例与受控测试的区别；没有编造团队、评分或基准。联系页公开 support@seedream55ai.com 和响应目标。
- /blog/seedream-credits-and-plans 对积分、订阅、套餐、失败任务和外部 API 账单区别解释具体。
- 官方展示注明并非本站实际生成结果；/evaluation-method 不冒充已完成测试。

## High：比较页承诺与实际信息不足

核验以下四个 HTTP200 页面：

- https://seedream55ai.com/blog/seedream-5-5-vs-midjourney
- https://seedream55ai.com/blog/seedream-5-5-vs-gpt-image-2-5
- https://seedream55ai.com/blog/seedream-5-5-vs-seedream-5-0-pro
- https://seedream55ai.com/blog/seedream-5-5-vs-nano-banana-2-1

标题均为 `Seedream 5.5 vs [模型]: Workflows, Settings and How to Compare`。四页共享“相同输入、匹配裁切与预算、保留结果和参数、检查拼写/细节/透明度”的正文。Midjourney 和 GPT 页只有通用比较方法；Pro 与 Nano 又共用相同六项检查清单，并诚实写明匹配结果待完成。这种内容适合作为一篇通用比较方法，不足以分别满足四组模型的选型问题。

缺少可核验的模型间差异表（输入、导出格式、编辑流程、价格计量方式、已知限制）和“某类任务为什么选A/B”的依据。无需为SEO强制付费测试，也不可捏造测评：先补官方来源支持的差异；无差异材料的页改题为比较清单，或经流量/链接审查后合并到方法页。来源：evidence/content/blog\_\_seedream-5-5-vs-\*.json。

## Medium：提示词合集数量大，但解释和差异化弱

https://seedream55ai.com/prompts/transparent-assets 提供20条可加载提示词，但大部分重复“完整轮廓、细边缘、留空、侧光、透明背景”的尾部，只替换主体。增加按玻璃半透明/实心贴纸/线框/文字分类的技术区别、实际输出或明确编辑示例、失败修复，远比再扩充名词组合更有价值。来源：evidence/content/prompts\_\_transparent-assets.json。

## Medium：第一手经验和责任主体可更明确

About与evaluation-method透明度较好，但抽样新文章只有发布者实体，无可核验作者/审核者说明；比较页没有已完成的受控输出。建议真实编辑署名与审核日期、与页面相关的模型/配置、少量可复现输出和失败记录。可使用真实团队/编辑部责任主体，不强求私人姓名，不捏造专家身份。

## 评分依据与限制

经验55、专业性65、权威性55、可信度75（仅可见页面信号，不是外链权威评分）。内容总分62兼顾模板比较页与提示词差异度。没有GSC查询、用户行为或全量反向链接数据，不能声称已发生关键词蚕食、流量下降或Google处罚。字数不作为机械不合格依据；价格计算器等短工具页可充分满足需求。
