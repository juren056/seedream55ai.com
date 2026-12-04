# AI搜索可读性与事实一致性

日期：2026-11-21（Asia/Shanghai）。可观察准备度82/100，已结合内容审计复核。此分数是人工审计判断，不是Google、ChatGPT或Perplexity的引用率。

## 已有基础

SSR正文、清晰的独立站身份披露、官方来源链接、产品/价格/FAQ Markdown文档、可读的评测方法。evaluation-method.md 明确要求保存完整输出、固定提示词与参数、区分展示插画与模型实测，属于值得保留的可信边界。

## 优化机会

1. **Medium：事实更新时间与当前产品不匹配。** product.md、index.md、pricing.md 都标记 Last reviewed: 2026-10-27，但当前文档已包含后续新增工作流及价格规则。应由实际审核流程更新日期，并让机器文档解释原价、活动价及适用条件。不能因前端活动价与基础目录价不同直接认定账单错误。
2. **Medium：站外产品事实需同步。** 搜索发现 SubmitAndRank 产品页写“no subscription”，与本站已列月付/年付订阅不一致。修改已获管理权限的条目，保留独立站身份和真实付款方式；本审计没有操作外部条目。证据：https://www.submitandrank.com/tools/seedream55ai 。
3. **内容证据优先。** 评测方法已经有了，下一步应发布实际受控样本、参数、失败/重试记录及结果，避免只介绍如何比较却用标题承诺比较结果。不得为增强可信度虚构评分或测试。

## 访问策略

- 搜索：OAI-SearchBot显式允许公共页；其他未具名搜索爬虫按通配组允许。
- 用户触发：ChatGPT-User显式允许公共页。
- 训练：GPTBot显式允许公共页，属于所有者策略，不作为Google搜索评分依据。

未接入平台引用监测，因此不能报告实际AI引用次数、引用排名或Google AI流量。llms.txt是补充发现文档，Google官方说明AI搜索不要求特殊机器文件或专用schema。

证据：raw/{robots.txt,llms.txt,index.md,product.md,pricing.md,evaluation-method.md}；来源：[Google AI features](https://developers.google.com/search/docs/appearance/ai-features)。
