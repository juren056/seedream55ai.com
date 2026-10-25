# Seedream 5.5 首页实施与验收

日期：2026-10-25。分支：`codex/seedream55-homepage`。起点：`3b271eb`。

## 交付边界

本次只在独立仓库 `seedream55ai.com` 修改首页、品牌资源及其主题，并增加独立站部署防护。没有发布、推送、操作原 Nano Banana Worker/D1/R2，也没有修改 Stripe 产品、收费目录、积分台账或生产数据库。

唯一视觉基准是 [823×1927 参考图](../design/seedream55/01_reference/target_full_823x1927.png)。Logo 和八个 favicon/app 文件与交付包逐字节相同，没有重新生成。页面由 React 组件、真实文本、独立图片与 CSS 构成；参考整图与章节切图均未进入页面内容。

用户随后上传的 `codex-clipboard-d20192ef-94e1-4eff-a4cc-d650c7551add.png` 已按RGB像素与该参考图逐像素比对：尺寸相同、差异为空，确认是同一基准。

## 实现与复用

| 范围               | 实施                                                                                                                                                          |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 首页               | 新 `SeedreamHome` block；导航、斜向独立轮播墙、生成器、Results、Prompt Inspiration、4组 Features、6个 Use Cases、4个 Steps、4个套餐、4个积分包、6个 FAQ、页脚 |
| 生成器             | 现有 `BananaGenerator` 增加显式 `presentation="seedream"`，保留模型加载、上传、报价预检、运行、轮询、历史、下载、重试等真实调用链；其他页面保持默认展示       |
| Prompt Inspiration | 保留现有1488项图片目录、完整提示词查询、轮播控制、暂停、详情及预填；只增加首页展示布局与起始项目选择                                                          |
| 示例与结果         | 插图标明 Example；个人历史来自登录账户API。公共示例不会冒充成功任务，点击只预填，不自动发起付费请求                                                           |
| 历史与收藏         | Results、History、Favorites 为真实入口；`/settings/assets#favorites` 打开已有收藏过滤器                                                                       |
| 登录/积分/支付     | 复用 better-auth、账户余额、服务端产品目录、Stripe checkout、签名Webhook和积分模块；没有新增假余额或客户端收费逻辑                                            |
| 海报               | 第二行 Features 用真实HTML文字覆盖提供素材中的旧字样，保留杯子图片和 Example 标记                                                                             |
| 主题/i18n          | CSS限定在 Seedream 首页及 opt-in 组件；首页中英文文案完整，其余16种语言的新首页文案使用英文回退，既有翻译不覆盖                                               |
| 隔离               | 独立包名、品牌与本地SQLite；Cloudflare配置无原站资源绑定，ready=false。入口在任何部署前检查 Worker/domain/D1/R2 身份                                          |

首页 loader 只返回生成器所需的静态文案，不再序列化原站首页文章、FAQ与关联页面数据。原站硬编码 Clarity ID 已移除。Vite公共目录JSON导入改为同值源快照，构建门禁校验二者完全相同。React hreflang 属性修为 `hrefLang`。

主要修改文件：

- `src/routes/index.tsx`、`src/routes/__root.tsx`
- `src/blocks/seedream-home.tsx`、`src/blocks/seedream-home-copy.ts`
- `src/components/seedream-home-chrome.tsx`、`src/components/seedream-home-sections.tsx`
- `src/components/banana-generator.tsx`、`src/components/homepage-showcase-carousel.tsx`、`src/components/banana-assets.tsx`
- `src/styles/seedream-{home,sections,generator,carousel}.css`、`src/styles/globals.css`、`src/types/seedream-home.ts`
- `src/config/{brand,index,verified-examples}.ts`、`src/config/verified-evidence.json`、`src/lib/seo.ts`
- `messages/*.json`、`public/brand/seedream55-mark.png`、提供的favicon/app图标、manifest、优化后的14张示意WebP
- `scripts/brand-assets.mjs`、`scripts/seedream-deploy-guard.mjs`、`scripts/verify-seedream-{homepage,isolation}.mjs`、Cloudflare入口、`wrangler.production.json`、`vite.config.ts`、`.env.example`、`.gitignore`
- `design/seedream55/`、本报告、视觉证据及业务审计报告。完整文件清单见 `seedream55-visual/changed-files.txt`。

## 真实价格与模型

[业务审计](seedream55-business-audit.md)记录权威来源和调用链。现有服务端月付为 Starter **$7.99/400积分**、Creator **$18.99/1100积分**、Pro **$44.99/2800积分**；一次性积分包为 **$2.99/100**、**$10.99/600**、**$25.99/1500**。

参考图的四套餐、四积分包与该目录不同，因此首页明确显示为设计预览；付费按钮及积分包保持真实 disabled，按钮提示未开放，真实价格页仍可访问。年付与 Save20% 只作为禁用的设计标签，不会创建年付订单。免费按钮进入现有注册流程，预览中的积分数字不会写入账户。

注册表只有 `seedream-5-pro`（Seedream 5.0 Pro），没有经核实的5.5端点。生成8积分、编辑10积分，最多1张输出、10张参考图，以服务端实际配置为准。首页品牌与生成器实际模型名称分开显示，没有强行改名、伪造4K或4图批量。

本地 API 检查：提供商均未配置，Seedream5.0未通过付费验收启用；Stripe ready=false。付费模型预检被服务端阻止，未创建任务、未扣积分。非法预览产品ID与未配置Stripe下单均被拒绝。**没有实测付费Fal生成、Stripe交易及Webhook闭环，不能据此宣布可收费上线。**

## 自动检查与浏览器验证

最终结构化运行结果归档在 `seedream55-visual/checks/`；原始日志保留在被gitignore的 `.artifacts/seedream55/`。必须在最终源码与最终构建上确认后才记录通过。

| 命令/检查                                | 结果                              |
| ---------------------------------------- | --------------------------------- |
| `pnpm build`                             | 通过，实际Nitro node-server构建   |
| `pnpm typecheck`                         | 通过（exit 0）                    |
| `pnpm test:homepage-showcase`            | 通过（exit 0）                    |
| `pnpm test:creative-studio`              | 通过（exit 0）                    |
| `pnpm test:credits`                      | 通过（exit 0）                    |
| `pnpm test:generation-purchase`          | 通过（exit 0）                    |
| `pnpm test:i18n-lookups`                 | 通过（exit 0）                    |
| Seedream source/built gate、部署隔离负例 | 通过                              |
| Playwright 真实页面交互                  | 通过；无pageerror，付费调用未执行 |

构建保留既有chunk-size与旧inputValidator弃用警告；没有构建错误。

浏览器检查覆盖：单一生成器、全部模块数量、图标200及图片MIME、模型菜单、实际支持的比例、图生图上传入口、示例预填、1488项目录、轮播切换/暂停、详情预填、结果/历史/收藏路由、独立本地注册/会话/余额、禁用模型预检、错误产品拒绝、未配置支付拒绝、手机菜单、320px账户按钮边界、浅色文字对比、FAQ展开、中英文路由及pageerror。

## 视觉对比

截图来自 Chromium、deviceScaleFactor=1、reduced-motion，等待字体与图片解码，滚动加载后拍摄全页。1440截图只按宽度缩至823；没有拉伸高度、缩放整页或用固定整页坐标掩盖排版。

| 视口宽度 | 全页高度 | 横向溢出/破图/pageerror | 截图                                       |
| -------: | -------: | ----------------------- | ------------------------------------------ |
|     1440 |     3728 | 均无                    | [PNG](seedream55-visual/homepage-1440.png) |
|      390 |     6977 | 均无                    | [PNG](seedream55-visual/homepage-390.png)  |
|      768 |     4424 | 均无                    | [PNG](seedream55-visual/homepage-768.png)  |
|     1920 |     3731 | 均无                    | [PNG](seedream55-visual/homepage-1920.png) |
|      320 |     8948 | 均无                    | [PNG](seedream55-visual/homepage-320.png)  |

最终1440宽截图自然高度3728px，按宽度归一化为823×2131；目标823×1927，当前仍高204px。FAQ本身约228 CSS px（归一化130px），另有真实状态/价格提示、字体及页脚差异。最终MAE **37.36**，未达到逐像素相同。

[最终并排图](seedream55-visual/comparison/side_by_side.png) · [叠加图](seedream55-visual/comparison/overlay.png) · [差异热区](seedream55-visual/comparison/difference.png) · [第一轮并排图](seedream55-visual/round1/side_by_side.png) · [章节坐标及错误记录](seedream55-visual/metrics.json) · [手机首屏](seedream55-visual/mobile-top.png)。

最终截图未注入CSS或修补DOM。两个可复跑的Playwright脚本位于 `seedream55-visual/tools/`，从仓库根目录运行；依赖Python、Pillow和Playwright Chromium。功能脚本只连接localhost:3000，会创建独立本地QA账户并验证无任务/无扣费。

迭代证据：第一轮真实构建1440高度4538px（归一化2594px，MAE49.61）；修正误合并的CSS类名、布局密度、Features高度后，后续真实构建3789px（归一化2166px，MAE43.94）。中间进行过仅用于校准的source-CSS注入，不将其当作最终构建证据。最后又校准表单宽度、轮播中心尺寸、功能区字体、图文比例及咖啡海报，并重新构建截屏。

MAE是像素差的绝对均值，受图片与字体影响，不是相似率或“像素级通过”的分数。差异图应配合章节边界、排版和实际交互一起检查。

### 尚存差异

- 交付包注明部分原始图片、原始字体和动画帧缺失。当前使用提供的高质量示意素材与本地Inter，人物、住宅、商品、咖啡、斜框照片与目标原图不同；没有把目标截图裁成整块页面来掩盖缺失。
- Prompt Inspiration按要求使用现有1488项真实目录，当前帧及邻居与参考图的五张示例不同；中心高亮、两端淡化和控制行为复刻，不能把目录替换成五张静态图来制造截图。
- 原目标图没有可辨识的FAQ区域；为满足用户及执行文档要求，首页保留6条FAQ，使页面比参考图更长。
- 真实余额、Seedream5.0名称、可用性提示、价格预览声明及禁用购买，与图中的120积分、Seedream5.5、可购买假设不同。
- 插图只提供真实预填入口，未添加会伪装生成结果的Upscale/Edit/Vary/Download工具栏；真实成功任务保留原有结果操作。
- 斜向图片墙的透视、星光与光线由独立DOM/CSS重建，字形、发光细节仍有差异。因此本次不能宣称100%逐像素一致。

## 本地运行与发布状态

用户要求的开发服务已实际启动过：`NITRO_DEV_RUNNER=self pnpm dev`。本机大规模Paraglide/Vite dev模块在默认worker下出现clone内存错误/transport timeout，self模式可启动，但浏览器模块加载仍受内存影响。没有修改node_modules来伪造通过。消息输出统一为message-modules以减少开发模块体积。

最终视觉与功能验收使用**本地生产构建预览**，不是把失败的dev会话说成稳定开发服务。当前本地地址为 `http://localhost:3000`。工作目录 `.artifacts/seedream55/` 保存隔离构建、完整日志和预览启动脚本；本地 `.env.development`、SQLite及测试账户均被gitignore排除。

常规开发复现：复制 `.env.example` 至 `.env.development` 并生成独立AUTH_SECRET，安装依赖、`pnpm db:push`、`pnpm dev`。生产预览先 `pnpm build`，再把同一独立本地配置加载到启动进程（本次用被gitignore的 `preview.mjs`），然后运行构建的server入口；不要假设 `pnpm start` 会读取开发环境文件。构建若使用自定义输出目录，预览也应指向同一目录。可用提供的 `design/seedream55/04_tools/compare_screenshots.py` 重做图像比较。

先前对话留下的 `output/brand-concepts/`、`output/brand-icons/` 和未使用的额外旧图标均保留在本地，不混入本次提交。

没有推送或部署。未来上线必须先建立Seedream专属Cloudflare资源、配置独立提供商与支付回调，完成真实生成及支付验收，再明确开启部署；现有guard会阻止误用原站身份。

## 提交前安全审查

执行项目 `security-scan`：确定性扫描配合人工diff审查。人工检查新首页serverFn、所有新组件、展示状态、部署入口、品牌脚本与配置；未新增不可信HTML、SQL、远端shell输入、特权API或客户端secret。计价、鉴权、Webhook和积分服务保持原实现。

| 级别   | 结果   |
| ------ | ------ |
| HIGH   | 未发现 |
| MEDIUM | 未发现 |
| LOW    | 未发现 |

工作树与暂存区确定性扫描均通过；Windows下以 `python -X utf8` 运行，避免系统GBK误解码。完整人工diff审查通过。另检查本地AUTH_SECRET不出现在任何构建的客户端JS中；没有输出secret值。原始.log按项目文件类型门禁留在本地，验收记录见 [checks/README.md](seedream55-visual/checks/README.md)。
