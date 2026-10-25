# 运行结果

2026-10-25，在独立Seedream本地SQLite环境执行。

- `pnpm build`：exit0；Nitro node-server输出。既有chunk-size/inputValidator警告，无错误。
- `pnpm typecheck`：exit0。
- `pnpm test:homepage-showcase`：exit0；manifest、混排与循环边界通过。
- `pnpm test:creative-studio`：exit0；注册表、工具、验证、模板、SVG安全检查通过。
- `pnpm test:credits`：exit0；积分台账验证通过。
- `pnpm test:generation-purchase`：exit0；购买推荐与恢复意图通过。
- `pnpm test:i18n-lookups`：exit0；1939函数身份、18语言、553源文件及43个公共FAQ保真检查通过。
- Seedream source/built gate：提供图标逐字节一致，受保护支付/积分/模型服务与提交前HEAD一致，原站基线未改。
- 部署隔离负例：独立身份允许构建，未配置发布及原站Worker/domain/D1/R2身份均被拒绝，没有外部操作。
- Playwright：`functional-results.json`的status=passed，`carousel_images_fit_fixed_frames`=passed，无pageerror。
- 安全：项目scanner暂存区通过，人工diff审查无HIGH/MEDIUM/LOW问题；本地AUTH_SECRET不在任何构建的客户端JS中。

结构化命令退出码见 [final-checks.json](final-checks.json)，API与浏览器结果见 [functional-results.json](functional-results.json)。构建日志、各命令stdout及scanner原始输出保留在 `.artifacts/seedream55/`，依项目安全门禁不提交原始.log文件。测试没有执行付费生成、真实Stripe交易或生产发布。
