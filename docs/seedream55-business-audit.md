# Seedream 5.5 独立站：业务与环境审计

审计日期：2026-10-25。范围为当前本地 Seedream 仓库的代码、配置与公开官方模型文档；未连接原站数据库、未修改 Stripe 商品、未提交付费生成、未部署。

## 独立性与部署

当前 Git origin 为 `https://github.com/juren056/seedream55ai.com.git`，不是原 Nano Banana 仓库。原始克隆仍带有 Nano Banana 的生产 Cloudflare 配置，因此本次明确替换为以下独立身份：

- Worker：`seedream55ai-com`
- 域名：`seedream55ai.com`
- 应用名称：`Seedream 5.5`
- `wrangler.production.json` 不包含复制来的 account、D1 ID 或 R2 桶绑定；`SEEDREAM_DEPLOYMENT_READY=false`。
- `.env.example` 指向本地 `file:data/seedream55-local.db`；AUTH_SECRET 是待替换占位值。该模板不含提供商凭据，不自动写入任何真实环境。

`scripts/seedream-deploy-guard.mjs` 在两条 Cloudflare 入口的任何 env 加载、配置复制、构建或部署之前检查身份。它还检查现有 `wrangler.jsonc`、部署时的生成配置、显式 release/config 文件及环境中的原站身份；出现 Nano Banana 名称或原站 D1 ID即拒绝。部署必须同时具备明确配置的新 account、`seedream55ai-*` D1 与 R2 绑定、ready=true，以及 `SEEDREAM_DEPLOYMENT_APPROVED=seedream55ai.com`。检查只读取本地配置，资源是否真实存在仍需未来独立上线验收。

`cf:deploy`、`cf:ci:deploy` 和远端 D1 migration 命令均先执行同一防护。直接调用 Cloudflare 两个脚本也会执行防护。没有执行部署或远端 migration。旧首页基线不会在本任务中自动刷新以绕过检查；Seedream 首页视觉验收另行记录。

## 当前服务端真实收费目录

权威来源为 `src/config/pricing.ts`；`GET /api/payment/products` 返回该目录的可购项目。

| 产品 ID                 |      USD |  积分 | 权益与支付形式                     |
| ----------------------- | -------: | ----: | ---------------------------------- |
| starter_monthly         |  7.99/月 |   400 | Stripe 自动续费                    |
| creator_monthly         | 18.99/月 | 1,100 | Stripe 自动续费                    |
| pro_monthly             | 44.99/月 | 2,800 | Stripe 自动续费                    |
| starter_prepaid_monthly |     7.99 |   400 | 一个月预付会员，Alipay，不自动续费 |
| creator_prepaid_monthly |    18.99 | 1,100 | 同上                               |
| pro_prepaid_monthly     |    44.99 | 2,800 | 同上                               |
| credits_boost           |     2.99 |   100 | 一次性积分，365天有效              |
| credits_flex            |    10.99 |   600 | 一次性积分，365天有效              |
| credits_power           |    25.99 | 1,500 | 一次性积分，365天有效              |

年付条目仍保留为规划数据（91.70/4,800、203.90/13,200、458.90/33,600），但 `getPricingProduct` 禁止年付下单，原因是尚无每月分批发积分逻辑。不能据此开放 Yearly 或 Save20% 购买。

目标图中的 Free/Starter/Pro/Ultra 与 Mini/Basic/Plus/Power 金额、积分不等于该服务端目录。未统一前，不得将截图价映射到现有产品 ID 并开放购买。本次未修改收费 catalog、订单、Webhook、积分授予或会员服务；界面处理与视觉差异应在首页验收报告中单独说明。

Stripe provider 采用服务端 `price_data.unit_amount` 和 recurring interval 动态创建 checkout，不是直接使用预设 `price_...`。checkout API只信任 catalog 的金额和积分，不信任请求中的价格。`GET /api/config/public` 的 `stripe_ready` 要求 enabled、secret/API key及签名回调密钥。没有独立站 Stripe 测试凭据或测试交易证据，不能宣称支付闭环已实测通过。

## 模型与真实能力

`src/config/creative-studio.ts` 中有 `seedream-5-pro`（标签 Seedream 5.0 Pro），没有 Seedream 5.5 模型或端点。其注册表计价为生成8积分、编辑10积分、最多10张参考图，输出上限1。它不具备本地注册表中的独立4K选项，不应宣称所有模型都支持4K或4图批量。

2026-10-25 只读核对的官方来源：

- [fal Seedream 5.0 模型页](https://fal.ai/seedream-5.0)
- [Seedream 5.0 Pro 文生图 API](https://fal.ai/models/bytedance/seedream/v5/pro/text-to-image/api)
- [Seedream 5.0 Pro 图像编辑 API](https://fal.ai/models/bytedance/seedream/v5/pro/edit)

这些官方来源支持当前5.0 Pro端点名称；本次未找到可核实的5.5端点文档，不应推断已接入5.5。网站品牌名称与实际生成模型名称必须分开表达。

运行时真实可用性来自 `GET /api/studio/models`，它返回 `configured` 与 `enabled`。注册表 productionEnabled=true 仍不足以启用：还需要本项目管理配置中的 `creative_paid_models_enabled=true`、明确启用的模型ID及凭据。Fal key 由本项目数据库配置读取，不能依赖机器上的 `FAL_API_KEY` 自动兜底。

## 可直接复用且应保持的调用链

- 登录会话：better-auth；现有注册、登录、用户设置继续使用原模块。
- 余额：`GET /api/user/credits` 或 `GET /api/credits`；不创建演示余额。
- 模型：`GET /api/studio/models`。
- 预检与可信报价：`POST /api/studio/preflight`，不创建付费任务。
- 执行：`POST /api/studio/run`，保留鉴权、模型校验、真实计价和积分消费。
- 历史与结果：`GET /api/images`、`GET /api/images/$id`、`GET /api/images/$id/download`；示例不得冒充个人历史。
- 支付目录：`GET /api/payment/products`；现有 checkout、签名Webhook、订单与积分事务保持原样。

未验证事项：5.5真实API、独立站付费Fal生成、独立站Stripe沙盒支付与Webhook、年付月度积分分发、团队权益、独立Cloudflare资源和生产域名。所有截图或概念图都不能作为这些功能已完成的证据。
