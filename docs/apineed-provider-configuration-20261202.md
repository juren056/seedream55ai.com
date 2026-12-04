# APINeed 后台配置

本次完成后台 AI → APINeed 密钥输入、现有加密/遮罩存储接入，以及 GET https://apineed.com/v1/models 只读鉴权测试。不生成图片、不读取或显示密钥、不修改现有 Fal/Kie 路由。已部署，尚未配置真实账户密钥。

## 模型切换阻碍

2026-12-02 实时读取 https://apineed.com/api/pricing 与 https://apineed.com/api/public/models：后者为空，图片模型的 capabilities.status / execution_profiles.capability_status 为 inferred，parameters 为空（通用 count 限制标记 gateway_safety，不是模型保证）。没有 Seedream 5.5、Nano Banana 2.1。

https://apineed.com/models/seedream-5-0-pro 公开了异步 POST /v1/media/generations、GET /v1/media/generations/{id} 及 outputs[]，但当前参数表没有尺寸、分辨率、格式完整契约。https://apineed.com/models/nano-banana-pro 明示尚未发布支持的图片请求格式。staging 站旧文档与当前生产目录不一致，不能把旧选项当作生产保证。

在保持用户现有参数不变的前提下，暂不开放 APINeed 生成切换。需要供应商确认生产可用的模型 ID、尺寸/分辨率/格式/参考图限制及完整请求响应示例后才能完成生成适配。后台说明明确告知此限制，拒绝把 apineed 写入现有图片供应商字段。

研究快照及检查日志：.artifacts/apineed-integration/。测试用模拟响应，不进行付费请求。

## 再次核对官网及验证结果

所有者要求继续从官网查询后，再核对生产模型页及官网 JS 示例：旧 Lite 示例含方形 2048/3072/4096 输出，但生产页面同时提示异步能力尚未验证；Nano Banana 2/Pro 页面提示未公布支持的图片请求格式。当前实时目录依旧是 inferred、空参数表。不能把旧示例当作保持本站所有参数不变的生产保证。

- `pnpm exec tsx scripts/tests/apineed-connection.test.ts` 通过：只读 GET、无请求体、禁止重定向、拒绝异常响应、密钥字段为 password、四语言文案、错误不反射敏感内容、禁止未实现的供应商选择。
- `pnpm exec tsx scripts/tests/kie-image-provider.test.ts` 通过。
- `pnpm typecheck` 通过（typecheck-final.log）。
- `pnpm build` 通过（build-final.log），客户端、SSR、Nitro 完整结束。
- 未执行真实密钥验证、付费生成或生产部署。APINeed 的 keys 页面在当前浏览器需要登录。

## 生产发布

上述本地验收后，按所有者“部署上线”指令，于 2026-12-02 23:03（Asia/Shanghai）部署。

- Worker：seedream55ai-com；域名：seedream55ai.com。
- 版本：54db9835-f50d-4f3f-b8bf-2b4b0a8d4166，流量 100%。发布包 release-6793d2b5607e。
- cf:build、420 页静态预渲染、首页保护与四语言面包屑检查通过。
- 后台登录实测 AI 页显示 APINeed 说明和 API Key 字段。
- 四语言首页、价格页、robots、sitemap 正常；公开配置不含 APINeed 密钥；匿名后台配置请求返回 Unauthorized。
- 安全扫描 0 HIGH，旧截图体积提示 2 MEDIUM；未提交 Git。未写入真实密钥，未发起付费生成，未切换供应商。
- 发布及验证日志见 .artifacts/apineed-integration/。

## 连接测试失败修复

2026-12-02 生产只读诊断发现两个独立问题：

- 保存的配置测试返回 `Missing config: apineed_api_key`，但中文界面把它降级为泛化错误，无法指导管理员填写密钥。测试接口也支持当前表单覆盖值，原说明“使用已保存配置”不准确。
- 使用明确无效的诊断占位符发起生产请求，立即报网络错误；本地同一端点则返回 401。当前 Worker compatibility_date 为 2026-06-10，未启用 fetch_redirect_error，故 `redirect: 'error'` 在发请求前被运行时拒绝。依据 Cloudflare 官方 Fetch / Compatibility flags 文档，改为 `manual`，所有非 2xx 仍拒绝，不跟随重定向，不向其他地址转发凭据。

修复补齐四语言的缺失密钥、401、403、429、其他 HTTP 状态、网络错误及目录格式错误反馈；未知 APINeed 错误保持泛化，避免泄露原始响应。增加重定向拒绝和四语言错误映射回归测试。诊断未保存占位符、未调用生成接口、未切换模型供应商。

参考：https://developers.cloudflare.com/workers/runtime-apis/fetch/ 、https://developers.cloudflare.com/workers/configuration/compatibility-flags/#reject-redirects-in-fetch 。

修复已发布：版本 `9883b38b-0c6e-4a52-b284-34701652588d`，发布包 `release-c569cf19e5cc`。最终 cf:build、typecheck、APINeed 连接与四语言通知回归测试通过。实际打包文件已核对为 `redirect: "manual"`。生产同一只读诊断由网络失败变为预期上游 401，确认请求已到达 APINeed。中文后台弹窗已实测明确提示填写密钥及测试后保存。保存配置仍无 APINeed 密钥，尚未验证真实密钥成功；未调用生成接口。

四语言首页、价格页、robots、sitemap 与匿名后台权限检查正常。安全扫描 0 HIGH、2 个原有截图体积 MEDIUM 提示。上线截图：`.artifacts/apineed-integration/fixed-missing-key-zh.png`。
