# 交给 Codex：Seedream 5.5 独立站的高保真首页复刻（按此执行，不要问我已回答过的问题）

## 核心目标和禁止事项

你现在位于 **Seedream 5.5 新站工程**。现有 `juren056/nanobanana21pro.com` 只作为功能模板/代码来源，请先确保 Seedream 项目具有独立仓库/工作树、环境变量与部署配置，**严禁意外修改或部署覆盖 nanobanana21pro.com 的线上环境**。如果用户当前工作目录就是 Nano Banana 生产仓库，先在独立分支/工作树上实施，确认隔离之前不要修改生产配置/提交到主分支。

### 最高优先级指令

1. **设计唯一来源**：`design/seedream55/01_reference/target_full_823x1927.png`；`crops/` 是同一张原图的原样裁剪辅助图。严格保持截图中的模块顺序、元素、文本层级和深海军蓝配色。不要发挥想象改版、不要更换图标、不要修改用户已定的模块内容。
2. **Logo 唯一来源**：`design/seedream55/02_brand_assets/seedream55-mark-transparent.png`（透明双叶+四角星光）；页脚和导航用同一图案。不要自己重新画模糊圆球、抽象 S、绿叶或其他 Logo。禁止用截图裁剪的低分辨率小图当 Logo。
3. **真正的 React 页面**：用 TanStack Start / React / TS / Tailwind 和现有业务组件实现真实 DOM，禁止 `background-image: url(整页截图)`、禁止 Canvas 粘贴整页、禁止把按钮做成无交互图片。
4. **只按确认的设计**：左侧/右侧斜向浮动照片框、Generate、Results、Prompt Inspiration、四组 Features、六个 Use Cases、四步 How It Works、订阅及积分包、FAQ、Footer 的顺序、功能和样式都须按图。
5. **代码可用性高于假象**：保留/复用现有 fal、Stripe、身份认证、积分台账、用户作品历史、服务端生成 API。任何无法实际使用的 5.5 API、4K、团队功能、4图批量都不得谎称已上线。

## 先审计仓库（必须做）

先检查以下真实文件和调用链，**不允许猜框架或把项目当 Next.js**：

- `src/routes/index.tsx` -> `src/lib/nano-site-routes.tsx` -> `src/blocks/nano-site.tsx` -> `src/blocks/banana-home.tsx`
- `src/blocks/header.tsx` + `src/components/banana-header.tsx`
- `src/components/banana-generator.tsx`（提示词、模型、比例、任务、结果）
- `src/components/homepage-showcase-carousel.tsx`（原有灵感轮播）
- `src/blocks/banana-features.tsx`、`src/components/banana-features.tsx`、`src/components/banana-home-content.tsx`
- `src/blocks/pricing.tsx`、`src/components/pricing-table.tsx`、`src/config/pricing.ts`
- `src/config/brand.ts`、`src/blocks/footer.tsx`
- `src/config/creative-studio.ts`（真实可用模型定义）
- `src/routes/api/images/generate.ts`、`src/routes/api/studio/*`（不要改坏服务端）
- `src/styles/banana-*.css`、`src/styles/homepage-showcase.css`

列一个“已复用、需要新建、禁止修改”清单，确认全局品牌与项目环境隔离情况。若源码已变化，以当下文件实际为准。

## 实施阶段 A：品牌图标统一

- 复制 `02_brand_assets/seedream55-mark-transparent.png` 到新站公开资源目录（例如 `/public/brand/seedream55-mark.png`），保留透明背景。
- 将 `02_brand_assets/favicon.ico`、favicon-16x16、favicon-32x32、favicon-48x48、favicon-96x96、apple-touch-icon、icon-192、icon-512 接入新站的 HTML head / PWA manifest。
- 修改新站品牌配置、导航和页脚图片引用，而不是硬编码一张完整的 Logo+文字截图。品牌名称为 `Seedream 5.5`，图标按透明原图显示，旁边文字用真实文本。
- 核对 `envConfigs.app_logo`、`DEFAULT_APP_LOGO`、`src/config/brand.ts`、`src/blocks/header.tsx` 和 `src/blocks/footer.tsx` 的实际调用关系；别只修改某一个引用导致另一个页面还是 Nano Banana 图标。
- Logo 在桌面导航、移动导航、页脚、Favicon 中保持**同一造型**；明暗背景对比可调整，但不可改叶片、星芒比例。

## 实施阶段 B：首页结构与视觉

桌面基准：**1440 CSS px 宽**，用 `823/1440` 的缩放比例与目标 823px 截图作视觉对照。页面内容必须由正常 DOM 布局自然撑开高度，禁止 `transform: scale()` 把整页纵向压扁、禁止绝对定位固定整页高度。

按目标截图逐节完成：

1. 顶部导航：左上 logo + Seedream 5.5；Home、Gallery、Features、AI Studio、Pricing、FAQ；右侧实际积分、多语言、登录、Get Started。
2. 首屏：深海军蓝、左右斜着嵌入的真实案例照片（不同尺寸、倾斜角度）；居中 Seedream 5.5 标题及副标题；保持中间文字无遮挡。斜框用 CSS 变换实现单独轮播的容器，**不是整张背景图**。
3. 生成器：提示词输入和所有选项只出现一次，统一在一个工作台；Model / Aspect Ratio / 快捷提示词 / Generate / 实际积分扣费。实际 API 能力以模型注册表为准。
4. Generated Results：用原来生成器的真实任务数据；新用户可在演示视觉状态下看到标明 `Example` 的案例，但不可把示例冒充其个人历史。运行时的生成中、失败、重试、放大、下载都可操作。
5. Prompt Inspiration：**按截图的五张可见卡片、中心高亮、两侧淡化、左右切换和下方暂停/播放按钮**。可复用现有 `HomepageShowcaseCarousel` 的轮播与 prompt prefill 逻辑，但要重新覆写 Seedream 范围内的样式。Hover 和键盘焦点暂停，尊重 reduced-motion。
6. Features：四组大图文，交错左右排布；每项有不同用户痛点、真实示例图、CTA；每个 CTA 调用现有提示词交接机制并把用户带回生成器。
7. Use Cases：六张卡片桌面 3×2，第一行**不能被压缩**；图像有足够高度，文本和按钮不重叠。
8. How It Works：四张横向步骤卡，依次 Describe / References / Generate / Refine & Download，不能删除。
9. Pricing + Packs：月度套餐四卡 + 下方独立一次性积分包四卡，价格参考截图：Free $0、Starter $9.99/月、Pro $29.99/月、Ultra $79.99/月；Pack Mini $4.99/200、Basic $9.99/900、Plus $19.99/2000、Power $49.99/5000。**这只是目标设计数字，必须先与 `src/config/pricing.ts`、Stripe 实际产品、数据库权益与付款流程统一；没有统一前不能开放真实购买。** 年付 Save20% 只有真正启用并验证年付时才出现。
10. FAQ + Footer：保留六个问答，两栏布局；页脚回用同款 Logo 和真实法律文档路由。

版式、颜色、字体、间距细节看 `03_docs/02_PIXEL_SPEC.md`，所有区块参考 `01_reference/crops/`，不要再发生横向卡片被挤扁、截断、功能区丢失等历史问题。

## 实施阶段 C：业务功能不回归

- 保持登录/注册、多语言、主题、积分余额、模型选择、生成/编辑、历史与下载、产品/支付下单逻辑。
- 生成图与 Prompt Inspiration 公共案例明确区分。
- 代码和路由复用已有业务模块，**禁止新建假的积分/支付状态来装样子**。
- 若 5.5 的 fal API 尚未真正核实可用，就在 UI 中展示真实可用的模型名，5.5 宣传文案标注预览/等待，不假装请求 5.5。
- 保持 SEO 语义化结构、唯一 H1、Alt、canonical、多语言 URL/alternate、JSON-LD（只能写事实）。

## 实施阶段 D：必须进行截图循环，不可只写代码就结束

1. `pnpm install`（只有依赖未安装时）+ `pnpm dev`，在 **1440×900** 桌面视口截图完整页面；再验证 390×844、768×1024、1920×1080。
2. 将 1440 CSS px 截图缩到 823px 宽，再与 `01_reference/target_full_823x1927.png` 并排比对。`04_tools/compare_screenshots.py` 可生成 overlay/diff，但字体、真实用户数据、图像资源差异不得误判为业务 bug。
3. 至少完成 2 轮“截屏→找差异→修复”，优先按：Logo/导航→Hero/生成器→轮播→Features→Use Cases→HowItWorks→Pricing/Packs→FAQ。
4. 允许使用 Playwright 或已安装的浏览器工具；无法运行时说明原因，并输出已实现页面的可访问本地地址及剩余差异。不要伪称像素一致。
5. 实际执行 `pnpm typecheck`, `pnpm build`, `pnpm test:homepage-showcase`, `pnpm test:creative-studio`, `pnpm test:credits`, `pnpm test:generation-purchase`, `pnpm test:i18n-lookups`；测试需要服务端配置时标记未能运行的原因，不允许假造测试结果。
6. 交付：文件改动清单、Git diff/commit 或 PR、各视口截图、视觉差异说明、功能/支付验证结果、尚未开通的 API/权益列表。

## 强制验收标准

- 设计参考中每个模块都存在且按原顺序，没有无故消失或被替换。
- 导航及页脚 Logo 与 `seedream55-mark-transparent.png` 相同；非模糊替代图。
- 用户能点击示例→自动填 Prompt→选择真实模型→看到报价→触发生成→看到自己的结果。
- 静态图片不冒充用户生成结果；所有价格与服务端校验一致。
- 320px 以上没有横向溢出，手机宽度可以正确堆叠；滚动和轮播均可操作。
- 不包含品牌 Nano Banana 生产站内容泄漏到 Seedream 站；不使用字节跳动官方标识暗示官方身份。
- 未获用户确认前不要将新站自动部署到真实生产域名、不得操作 Stripe 真实价格产品或数据库中的收费配置。

请现在检查仓库，给出审计结果后逐阶段在**新站工作树**实施，完成视觉回归并提交验收证据。不要仅回复一个“已复刻”的静态截图。
