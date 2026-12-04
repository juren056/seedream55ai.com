# 内容安全分类细化（2026-11-23）

范围：仅调整供应商安全拒绝的类别存储和后台类别名称；不改变拒绝识别条件、计数、冷却、处罚、退款、奖励或留客。

明确的供应商 category/reason_code/policy_category 或明确拒绝原因可映射为色情裸露、未成年人安全、暴力血腥、仇恨、自伤。未说明、NSFW、冲突类别和未知类别均保留信息不足状态。不读取用户提示词进行分类。

历史 provider_policy 记录在后台使用已有 errorMessage 即时解析显示，不批量修改数据库。SeeAPI/供应商 NSFW 布尔标记保持“未说明具体类别”，不会误当作色情证据。现有外部审核具体类别提供四语言名称；未知类别仍保留原值以便追查。

无数据库迁移。所有者随后明确批准部署，已发布。

验证：分类边界及历史显示测试、四语言键检查、现有违规处罚回归通过，TypeScript 检查通过。完整构建结果待下方补记。

最终验证：pnpm build 成功（.artifacts/content-policy-build.log）；四语言标签渲染测试通过。生产发布结果见下文。

## 生产上线

用户批准后通过 pnpm cf:build / cf:deploy 发布，无数据库迁移。
发布包：release-003b4c2b77af；Cloudflare 版本：9cda4355-6776-4cfa-b02e-faee266ce4ed。
首页保护检查通过，317 页 SEO 元信息以及 sitemap/robots 与上一版本一致。
线上四语言页面及价格页 HTTP 200；后台接口未登录返回既有 Unauthorized 错误封装（HTTP 200/code -1），未泄露数据。
真实线上资源、隔离 API 测试记录验证：英语 1440px、中文 390px、日语 768px、西班牙语 390px 均能打开详情并正确显示历史 provider_policy 的具体分类，无页面 JavaScript 错误。未修改真实用户数据或触发扣费。
证据：.artifacts/content-policy-categories/deploy.log、browser.log、production-\*.png。安全扫描 0 HIGH，两个既有大型截图 MEDIUM。
