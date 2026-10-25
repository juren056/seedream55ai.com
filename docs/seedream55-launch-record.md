# Seedream 5.5 上站记录

日期：2026-10-25。授权：用户请求“部署上线”，随后确认已清理D1配额，并批准只向Seedream独立空库应用初始化迁移。

## 项目和范围

- 产品：Seedream 5.5 独立AI创作站；本轮发布已验收的首页与现有业务代码，不更换既定UI。
- 域名/Worker：`https://seedream55ai.com` / `seedream55ai-com`。
- 源码：`ec9ca9a`首页版本及本轮独立发布配置；分支`codex/seedream55-homepage`。
- 构建：仓库根目录，`pnpm cf:build`，Nitro cloudflare_module；隔离输出`.artifacts/seedream55/deploy/output`。
- D1：`seedream55ai-db` / `ba2b4deb-0d46-468a-b9e9-287872b387de`；R2：`seedream55ai-uploads`。均为本次新建专属资源。
- 认证/配置加密：专属AUTH_SECRET、CONFIG_ENCRYPTION_KEY已设置，无凭据入库。
- 不在范围：导入原站数据/提供商密钥，新增收费订阅，修改真实价格，搜索提交、推广、持续监控。

## 14步状态

| 步骤               | 状态与证据                                                                            |
| ------------------ | ------------------------------------------------------------------------------------- |
| 1 身份/域名/仓库   | 完成；zone active，域名已属于该独立Worker，原站资源未改                               |
| 2 页面/优先级      | 保留；发布当前版本，不扩大页面设计范围                                                |
| 3 研究/数据来源    | 保留既有审计，不新增竞品研究                                                          |
| 4 数据库/工具/支付 | 29表迁移已批准并执行；4角色/30权限。提供商及真实支付仍待独立配置                      |
| 5 主题/图标        | 保留提供的Logo与favicon，未重新生成                                                   |
| 6 SEO/统计         | 生产域名构建；旧非首页模型专题文案继续保留，未新增GA4/GSC资源                         |
| 7 本地验证         | 上一版本5尺寸截图/功能回归通过；追加pricing/sign-in/prompts共12组响应式与主题检查通过 |
| 8 部署/域名        | 完成，Cloudflare发布exit0，既有自定义域名继续服务                                     |
| 9 发布链           | 沿用该Worker原有Upload发布方式，本轮未建立或声称Git自动发布                           |
| 10 搜索/统计提交   | 不适用本轮，未操作                                                                    |
| 11 素材复测        | 使用既有交付素材与1488项图库，不新增外部媒体                                          |
| 12 批量生图        | 不适用，用户要求使用已交付图标与参考设计                                              |
| 13 线上最终验收    | 完成，下方记录实际HTTP、账户、存储及截图证据                                          |
| 14 推广            | 未请求，不执行                                                                        |

## 数据迁移与隔离

迁移审查见[发布准备](seedream55-deployment-plan.md)。新D1执行1项迁移、93条命令，本地SQLite完整试跑通过。没有DROP/DELETE/TRUNCATE。初始化后users=0、orders=0；没有迁移原站用户或本地QA账户，没有创建未经指定的管理员。

Wrangler部署门禁检查源配置、工作配置、生成配置、域名、Worker、D1和R2身份；仅本轮明确授权设置部署批准变量。不降低门禁，不修改原站历史首页基线。

## 本地验收和安全

响应式与明暗主题：`/pricing`、`/sign-in`、`/prompts`各在390/1440、light/dark检查，12组均HTTP200、无横向溢出、无pageerror。首页既有5尺寸与功能截图记录在[首页验收](seedream55-acceptance.md)。

安全扫描：本轮工作树确定性扫描通过；独立密钥只在gitignore的生产env及Cloudflare secrets，未写入公有配置。构建后继续校验客户端无密钥。

## 发布与域名

既有域名绑定保持不变，不修改DNS、MX、TXT或其他子域名。初始可回退版本为`c57130f7-6a03-47eb-bbfb-be96b2a38b40`。必要时可对该Seedream Worker回退代码，D1用户/订单与数据库不会随代码回滚，不能把回退理解成删除新数据库。

生产地址：**https://seedream55ai.com**。活动版本：`4abbbd04-5ff9-453d-bd31-f2a033085098`。构建1532个公开页面、4293项静态资源；项目原有Worker模块压缩后上传16274.56KiB，gzip3706.37KiB。通过 `pnpm cf:deploy --prebuilt` 发布，不重建、不改生成的wrangler配置。

新增 `cf:ci:build --prebuilt` 仅跳过重复Vite构建，仍验证产物身份后执行项目既有esbuild压缩。源配置、工作配置、生成配置与云端实际绑定一致。

实际线上验证：

- HTTPS首页、中英文首页、价格、登录、灵感、robots、sitemap、公开配置、模型目录、产品目录及会话接口均正常；不存在的URL真实404。
- 1440和390无页面横向溢出、破图或pageerror；[桌面截图](seedream55-production/online-1440.png)、[手机截图](seedream55-production/online-390.png)。
- 提供的图标/透明Logo与线上响应逐字节一致，生产canonical正确，客户端JS无生产密钥。
- 在新D1实际完成临时QA账户注册、会话验证、退出及密码重新登录；cookie有Secure/HttpOnly，积分余额为0。
- 登录态上传1张测试PNG到独立R2，返回本站媒体URL，再读取比对文件字节通过。
- 模型未配置状态的preflight真实拒绝，没有创建任务；真实Starter服务端价格仍799美分，Stripe未就绪。
- 已精确清理本轮唯一QA账户及其R2测试图片；未创建管理员、未触及真实用户或订单。

[结构化线上验收](seedream55-production/online-check.json)、[测试数据清理](seedream55-production/qa-cleanup-result.json)、[迁移审查](seedream55-production/migration-review.json)、[主题/响应式抽查](seedream55-production/launch-ui-audit.json)。单次浏览器LCP/CLS只作本次导航的原始观测，不代表Lighthouse或真实用户CWV结论。

性能仍需关注：压缩将gzip包从4328.40KiB降至3706.37KiB，并预渲染1532页；此次带滚动/懒加载的冷导航脚本观测LCP6080ms、CLS约0.349，不能据此宣称Core Web Vitals达标，后续需独立测量并定位优化。

发布原始日志保存在gitignore的 `.artifacts/seedream55/deploy/`；为归档报告未重复触发生产发布。Workers默认域名及版本预览保持原有关闭状态，仅启用自定义域名。

## 未完成的业务验收

5.5模型端点未核实；实际注册表5.0 Pro，且独立付费模型未启用。Stripe/其他支付没有独立凭据或交易证据；首页预览价格的购买继续禁用。没有把网站发布写成付费生成或支付Webhook闭环通过。后台管理员需由站点所有者明确指定账户后配置。
