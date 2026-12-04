# Kie 后台供应商配置

## 范围

后台设置 → AI → Kie：密钥（password 字段，复用现有加密与遮罩）、只读连接测试、逐模型 Fal/Kie 选择。默认全部 Fal，添加密钥本身不切换流量。前台模型目录、价格与积分、优惠、队列、安全审核不变。

本次只实现 Kie 图片服务，未实现 APINeed，也不切换视频、聊天或工具接口。

## 已接通

- Seedream 5.5、5.0 Pro、5.0 Flash、4.0、3.0
- Nano Banana 2.1、2、Pro

这是兼容请求的供应商偏好，不是强制丢弃参数。必须保留 Fal 密钥：不支持的请求在扣积分和调用上游前选择 Fal，同一个请求不会先提交 Kie 再重试 Fal。

关键兼容边界：

- 批量输出继续走 Fal，避免多个上游请求部分成功时改变现有交付和结算语义。
- Seedream 5.5 文生图自动比例、超过 Kie 提示词限制、未能识别的自定义尺寸、分层操作继续走 Fal。
- Seedream 5.0 Pro 的 1.5K、Kie 不支持的比例或 seed 参数继续走 Fal。
- Nano Banana 超过 Kie 参考图数量限制、WebP 等不支持格式继续走 Fal。
- GPT Image 2.5 的质量/蒙版参数，FLUX.2 Pro 的固定尺寸/输出格式，Nano Banana 2 Lite 的输出格式，以及其余 Seedream 版本，暂未建立等价映射，保留 Fal，不在后台提供误导性的可用开关。

## 状态与数据处理

- `/api/v1/jobs/createTask` 提交；`/api/v1/jobs/recordInfo` 查询。
- 继续保存站内规范模型 ID；供应商记录在任务的 provider 字段。
- 已提交及本地等待中的任务按其原供应商处理，后续切换不会改写旧任务。
- waiting/queuing → pending，generating → processing，success/fail → 现有成功/失败流程。
- 不信任空结果、错误任务 ID、未知状态或损坏 JSON；不能把状态查询故障当成成功。
- 提交网络/5xx/缺少任务 ID 为结果不确定，不自动重发；复用原有人工核对流程。
- 继续进行输出安全审核与原有失败退款；私有 Seedream 工作流仍走私有资产存储。
- Kie 公共结果写入 R2 前按图片字节识别 PNG/JPEG，避免把 JPEG 标成 PNG。
- 不转发 Fal webhook 给 Kie；Kie 使用现有查询/恢复流程轮询。关闭页面后可在恢复任务时继续查询，并非新增 Kie webhook。

## 后台操作

1. 填入 Kie API Key。
2. 点击测试：仅 GET `/api/v1/chat/credit`，验证密钥/IP 访问并显示余额，不创建生成任务。
3. 保留 Fal 密钥，将所需模型改为 Kie，保存。服务配置缓存最多约 60 秒更新。
4. 可随时将新请求改回 Fal；正在运行的 Kie 任务仍需要保留 Kie 密钥查询。

## 官方契约依据

核对日期：2026-12-02。参数摘录保存在 `src/core/ai/kie-image-schemas.json`；每个条目 doc 字段对应 `https://docs.kie.ai/<doc>.md`。

- https://docs.kie.ai/market/seedream/5-5-text-to-image
- https://docs.kie.ai/market/seedream/5-5-image-to-image
- https://docs.kie.ai/market/google/nanobanana-2-1
- https://docs.kie.ai/market/common/get-task-detail
- https://docs.kie.ai/common-api/get-account-credits

## 验证

- `pnpm exec tsx scripts/tests/kie-image-provider.test.ts`：8 个模型、兼容回退、四语言字段、只读余额、状态转换、错误响应、结果保存、禁止自动重提。
- `pnpm exec tsx scripts/tests/generator-size-state.test.ts`：72 组参数组合和 1,488 个示例入口通过。
- `pnpm exec tsx scripts/tests/refund-unification.test.ts`：退款并发、幂等、原资金属性、隔离通过。
- `pnpm exec tsx scripts/tests/refund-unification-sqlite.test.ts`：可移植 SQL 退款事务通过。
- `pnpm typecheck`：通过。
- `pnpm build`：客户端、SSR 及 Nitro 生产构建通过；有现存的大块体积和 inputValidator 弃用提示。
- 旧 `scripts/verify-credit-ledger.ts` 失败于测试模拟对象未实现 `leftJoin`；未更改该测试或积分业务代码，不把该项记为通过。
- 全部 Kie 请求为模拟响应；未调用付费生成，未核实实际账户密钥、出图耗时、质量及真实账单。

已于 2026-12-02 22:15（Asia/Shanghai）部署到 seedream55ai.com，生产版本 `0082b6ac-dd2c-4950-8a2d-0e31cce5357f`，流量 100%。发布包 `release-6403747600e2`。未保存供应商配置、未自动切换 Kie、未调用付费生成。

Cloudflare 构建、420 个公开页面预渲染、首页保护及四语言面包屑检查通过。生产四语言首页、价格页、robots、sitemap 返回 200；公开配置不含供应商设置，匿名后台配置请求返回 Unauthorized。已登录后台实测 AI 页显示 Kie 密钥入口和 8 个模型字段。安全扫描 0 HIGH，2 个旧审计截图体积 MEDIUM（未提交 Git）。日志位于 `.artifacts/kie-integration/`：`cf-build.log`、`deploy.log`、`live-check.log`、`deployments-after.log`。

## 发布保护记录

2026-12-02：按所有者完成 Kie 接口并部署的明确授权，同步 images/service.ts 服务端路由校验值；仅涉及本次供应商路由、Kie 结果存储与轮询接入。首页布局、图片、文案与其他保护哈希不变。
