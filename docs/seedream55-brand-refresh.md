# Seedream55 第二批：主题、文案与图片执行方案

日期：2026-10-25。状态：已按业主后续指示实施 Seedream 5.5 品牌与新图，API 由业主后续接入；本稿后续实装记录优先于原先的候选文案。

## 范围与事实

保留现有首页区块顺序、栅格、生成器、登录、支付、积分、任务及账户页面行为。保留已确认的双叶 Logo 与 favicon。本批只处理品牌视觉、营销文案、示例素材、相关元信息；不扩大为整站重构，不触碰原 Nano Banana 生产资源。

当前 `src/config/creative-studio.ts` 的 Seedream 条目是 `seedream-5-pro` / Seedream 5.0 Pro；不能通过改名把它变成 5.5。首页原示例来自 Nano Banana 内容方案，且示例点击会选择 `nano-banana-2.1`。替换图片时必须连同示例元数据核对，不能只换外观。

Dreamina 官方已有 Seedream 5.5 产品介绍；本项目当前接入的 fal 页面仍是 5.0 Pro。官方其他产品的功能介绍不能作为本站已接入的证明。Seedream55 是本站品牌；具体模型名、可用性、参数和计费以本站实际配置与验证为准。

## 一、配色：深墨蓝画布，青蓝操作，淡紫强调

不改变现有字体、排版尺寸及系统字体策略。避免大面积紫色渐变、文字渐变和发光边框。图片区保持自然颜色，不统一染成品牌色。

| 用途       | 深色      | 浅色      | 应用                   |
| ---------- | --------- | --------- | ---------------------- |
| 页面背景   | `#080E18` | `#F6F8FC` | 页面、工作台外层       |
| 面板       | `#111C2C` | `#FFFFFF` | 生成器、表单、定价卡   |
| 次级面板   | `#162235` | `#EDF2F8` | 输入区、选项、结果占位 |
| 主文字     | `#F3F7FC` | `#132236` | 标题、正文             |
| 次文字     | `#A9B9CC` | `#4D6278` | 帮助、说明、标签       |
| 主操作     | `#67E8F9` | `#0E7490` | 开始生成、提交、购买   |
| 主操作文字 | `#06202A` | `#FFFFFF` | 主按钮文字             |
| 品牌强调   | `#C4B5FD` | `#6D28D9` | 选中项、少量状态标签   |
| 边界       | `#26364A` | `#D8E1EC` | 面板与控件轮廓         |

次级按钮使用透明背景、正文色和边框；错误/成功继续用独立语义色，不能把错误变成紫色。禁用态降低操作强度但保留清晰文案。焦点使用可见青蓝轮廓。颜色覆盖营销、提示词、文章、登录、结账和账户界面，优先修改 CSS 变量，清理黄色硬编码需逐项检查，避免影响照片和状态色。

## 二、定位与首页文案

英文优先写自然用途词，中文独立表达。每个区块说明输入、操作或结果；不使用“最强、完美、无限免费、保证一致、官方站点”等无证据说法。页脚 About 说明独立服务身份与实际运营方。

### 元信息与首屏

| 位置        | English                                                                                                                                                 | 中文                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Title       | Seedream AI Image Generator & Editor \| Seedream55                                                                                                      | Seedream AI 图片生成与编辑工具 \| Seedream55                                                                         |
| Description | Create images from text and refine reference photos with Seedream55. Explore product visuals, posters, portraits and reusable prompts in one workspace. | 在 Seedream55 使用文字创作图片，或结合参考照片进行编辑。探索产品图、海报、人像与可复用提示词，在同一工作台完成创作。 |
| H1          | Seedream AI Image Generator & Editor                                                                                                                    | Seedream AI 图片生成与编辑                                                                                           |
| 首屏正文    | Describe your idea or start with a reference photo. Create product visuals, posters and portraits, then refine the details in one workspace.            | 写下创意，或上传一张参考照片。创作产品图、海报和人像，再继续调整画面细节。                                           |
| 主操作      | Start creating                                                                                                                                          | 开始创作                                                                                                             |
| 次操作      | Explore prompts                                                                                                                                         | 浏览提示词                                                                                                           |
| 输入占位    | Describe the subject, setting, lighting and details you want to create.                                                                                 | 描述主体、场景、光线，以及你想呈现的细节。                                                                           |

上述是准备启用对应功能的上线文案。模型未就绪时，实际生成入口继续遵守可用性状态，不发布“已可用”承诺；品牌不能替代模型身份。若上线时仍未核实本站 5.5 接口，Title/H1 不加入“5.5 已上线”；选中模型仍显示实际名称。5.5 新闻或预览信息置于独立说明页，注明来源和本站状态。

### 三个现有 Features 位置

| 位置     | 标题                                                         | 正文                                                                                                                                                                                     | CTA                                    |
| -------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| 参考图   | Keep the subject. Change the scene. / 保留主体，尝试新的场景 | Start with a product or portrait reference. Describe the background, lighting or details you want to change. / 使用产品或人像参考图，说明需要调整的背景、光线或画面细节。                | Try reference editing / 试试参考图编辑 |
| 海报文字 | Turn a brief into a poster. / 把创意简报变成海报             | Describe the layout and put your headline in quotes. Explore campaign visuals with text and imagery in one composition. / 描述版式，并用引号指定标题文字，探索文字与图像结合的营销海报。 | Create a poster / 创作海报             |
| 画幅     | Compose for the format you need. / 为需要的画幅创作          | Choose a supported aspect ratio for a product tile, social post or wide banner. / 为商品图、社交帖子或横幅选择支持的画面比例。                                                           | Choose a format / 选择画幅             |

参考图数量、分辨率、批量数量不写死在营销文案中；如展示，读取经验证的选中模型配置。原来的“Any shape, up to 4K”必须按真实接口能力处理，不能沿用其他模型的 4K 承诺。

### 其余现有区块

| 区块       | English                                                             | 中文                                        |
| ---------- | ------------------------------------------------------------------- | ------------------------------------------- |
| 结果       | Your generated images                                               | 你的生成结果                                |
| 提示词     | Find a starting point for your next image                           | 为下一张图片找到灵感                        |
| 提示词说明 | Explore prompts by subject and style. Open one to make it your own. | 按主题与风格探索提示词，选一个开始修改。    |
| 应用场景   | Create for the work you do                                          | 为你的实际工作创作                          |
| 场景 1     | Product visuals for online shops                                    | 为线上商店创作产品图                        |
| 场景 2     | Portraits and character concepts                                    | 人像与角色概念                              |
| 场景 3     | Posters and campaign graphics                                       | 海报与营销视觉                              |
| 场景 4     | Images for social posts                                             | 社交内容配图                                |
| 步骤       | Describe → Add references → Generate → Refine and download          | 描述想法 → 添加参考 → 生成图片 → 调整与下载 |
| 定价引导   | Choose credits for the way you create                               | 按创作需求选择积分                          |
| 登录       | Sign in to continue creating                                        | 登录并继续创作                              |
| 空结果     | Your images will appear here after generation.                      | 生成完成后，你的图片会显示在这里。          |

保留现有场景数量及布局；如实际页面有更多场景，按真实支持的用途补充，不增加新卡片占位。结果区只展示真实任务历史，不放预置作品冒充生成结果。

FAQ 优先回答“实际使用哪个模型、如何上传参考图、如何计费、失败是否退分、文件保存在哪里、如何管理订阅”。答案来自配置和现有规则，不在本批发明新承诺。历史模型对比页保留真实模型身份，不批量替换品牌词。原先要求移除的示意作品提示不恢复。

## 三、七组核心图片：用画面证明操作

整体美术：自然材质、真实光线、奶油白与低饱和青绿物件；用少量珊瑚橙增加暖色。图片与深墨蓝 UI 形成明暗对比，避免全站都变成蓝紫霓虹。真人脸使用获得许可的参考或原创合成人物。

| 现有图片位置       | 画面简报                                                               | 要证明的能力               | 验收重点                                                    |
| ------------------ | ---------------------------------------------------------------------- | -------------------------- | ----------------------------------------------------------- |
| feature-references | 同一只青绿色磨砂香水瓶：白底原图 → 奶油色石台与暖窗光场景              | 参考图编辑、产品场景转换   | 瓶形、瓶盖、颜色和可见标签是否保留；原图与结果分别保存      |
| feature-text       | 奶油白与深青色咖啡海报：准确的 FRESH COFFEE 标题、短副标题、真实咖啡杯 | 文字与画面布局             | 文案必须由目标模型生成；不得用 HTML/Ps 后补文字冒充模型能力 |
| feature-ratios     | 同一产品简报分别生成 1:1 商品图、16:9 横幅、9:16 社交图                | 按比例组织构图             | 独立生成不同构图，主体完整；不以裁剪同一张图片证明比例生成  |
| case-product       | 与 Features 同一产品的另一种实际应用：电商主图与生活方式广告           | 产品营销落地               | 主体细节、干净背景、广告留白                                |
| case-character     | 同一原创人物：自然光肖像、咖啡馆、傍晚街头                             | 参考人物在不同场景中的表现 | 真实比较面部与发型变化，不能以同一张脸裁切三次代替生成      |
| case-localize      | 同一版式分别生成英文与中文的小型活动海报                               | 多语言文字与版式           | 逐字检查，记录语言与 prompt；失败样本不通过后期补字伪装     |
| case-social        | 一张早餐或护肤品竖版社交图，重点在主体和文字安全区                     | 社交画幅及商业构图         | 自然纹理、适合竖屏、关键信息不被裁切                        |

精选图先覆盖三个 Feature 和四个 Use Case，约 12—15 个原始输出，复用同一产品/人物建立连续性。保留现有大提示词库，首页精选按真实模型来源筛选。其他模型的作品保留原模型记录，不能改成 Seedream 5.5 标签。

文件路径建议 `public/images/seedream55/`，ID 延续现有语义。保留原始输出，另外导出 384/640/1280 宽 WebP 等网页规格，明确 width/height 和焦点。输入原图与模型输出分别存储；网页拼排可以用组件实现，不把整页做成一张图。

## 四、图片生成简报与可复用提示词

这些是待目标模型实测的提示词，不是现有结果证据。每组先少量试跑，选取符合简报的结果；不指定尚未验证的分辨率或不存在的 seed 参数。

**产品参考编辑**

> Use the uploaded product photo as the reference. Keep the frosted teal perfume bottle, its silhouette, cap and visible label unchanged. Place it on a warm ivory limestone pedestal beside a soft botanical shadow. Natural morning window light, realistic frosted glass and a clean commercial composition. Keep the full bottle visible. Do not add text, a new logo or extra bottles.

**文字海报**

> Create an original vertical coffee campaign poster. Use a warm ivory background, deep teal typography and one realistic espresso cup with a soft natural shadow. Exact headline: "FRESH COFFEE". Exact subheading: "A slower start. A better morning." Use a clear editorial layout with generous spacing and strong contrast. No other words or logos.

**画幅适配**

> Create a premium commercial photograph of a frosted teal perfume bottle on warm ivory limestone. Show realistic glass texture, soft directional window light and one botanical shadow. Keep the whole bottle visible with useful negative space. Compose the scene specifically for the selected aspect ratio. No text or logos.

**人物参考编辑**

> Use the uploaded original character portrait as reference. Preserve the face, dark wavy hair and cream linen jacket. Place the person beside a quiet cafe window in natural afternoon light. Realistic skin texture, relaxed expression and a believable environment. Create a single photograph, not a collage. Do not add lettering.

**双语版式**

> Design a minimal weekend flower-market poster with an ivory background, deep teal text and one coral-orange flower arrangement. Exact headline: "WEEKEND FLOWER MARKET". Exact details: "SATURDAY 10 AM". Keep a clear title, image and details hierarchy. Use no other words or logos.

中文变体独立提交，指定“周末花市”“周六 上午十点”，保持其余简报相同。两张均由目标模型生成后逐字检查。

**社交图**

> Create a vertical editorial breakfast photograph with a teal ceramic cup, yogurt, blueberries and a folded ivory linen napkin. Natural morning window light, realistic food texture and calm warm colors. Place the main subjects in the central safe area and leave open space above them for a future caption. No text or logos.

每个入选结果记录：原始输出文件、实际 provider endpoint 与模型 ID、提示词、参考文件、比例及真实参数、生成日期、任务 ID、可追溯的来源与授权。只公布适合公开的信息，密钥、私有用户图片和内部任务凭证不进入 public。

## 五、SEO / GEO 写作与发布规则

1. Title/H1 用自然的产品类别与品牌；每节围绕用户任务，图片 alt 描述实际画面，不堆关键词。产品介绍、定价、FAQ、文章与公开机器阅读版使用同一事实源。
2. 人先看懂：说明输入、操作、预期结果、适用条件。实测文章补充参数、原图和结果、局限及真实审校日期，避免无证据的排行榜和效果数字。
3. 搜索引擎和 AI 可读：公开正文继续 SSR/预渲染，使用正常标题、语义化图片和内链。结构化数据与可见内容一致，不能伪造评分、价格或模型身份。
4. 第一批文章更新优先处理现有上手、参考编辑、海报文字、比例与积分解释内容；不把旧 Nano Banana 文章改名冒充 Seedream 评测。新增实测文章等目标模型素材到位。
5. `llms.txt` 和 Markdown 若已存在，随真实内容同步。它们不作为 Google 收录、AI 引用或排名保证。

## 六、实施顺序及验收

1. 先实现可审阅的主题颜色与文案预览，不改变现有页面结构。
2. 把配色映射到现有 CSS tokens，逐页核对登录、生成、结果、价格、结账、账户、文章和移动菜单。
3. 替换品牌文案与元信息；检查英文、中文及现有其他语言的旧品牌残留，不更改对比页中的真实模型名称。
4. 用经目标模型验证的结果替换七组图，同时更新 alt、prompt、mode、ratio、reference 与 model selection。没有证据的图不标为功能实测。
5. 更新当前批准范围对应的首页基线，不移除基线检查；在 1440/768/390 宽度与深浅主题核对，验证对比度、换行、无横向溢出、无破图、无品牌串站。
6. 执行类型检查、生产构建、现有主页/导航相关验证；提交前安全扫描。部署依然只使用 Seedream 的独立资源。

本稿的配色与营销文案可以独立落地。主推图片的模型归属、模型专属参数承诺和实际调用入口绑定，需要目标模型凭证与少量实测结果支持，不能靠通用 AI 生图工具生成后冒充。

## 参考来源

- [Dreamina Seedream 5.5 官方介绍](https://dreamina.capcut.com/seedream/seedream-5-5)
- [fal Seedream 5.0 Pro 当前端点](https://fal.ai/models/bytedance/seedream/v5/pro/text-to-image)
- [Google AI 搜索优化指南](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- [Google 对生成式 AI 内容的说明](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content)

## 本次实装记录（2026-10-25）

- 业主明确品牌为 Seedream 5.5，后续自行接 API。本批已准备禁用的独立模型条目，不借用旧模型端点、参数或积分价格。
- 业主明确不使用之前的素材包。七组新图全部由内置 image_gen 独立生成；原始 PNG 保存在项目 `.artifacts/seedream-brand-plan/originals/`，上线 WebP 与响应式尺寸在 `public/images/seedream55/`。
- 首页布局、双叶 Logo、原有提示词图库与历史作品的实际来源保留。全新展示图不列为 Seedream 5.5 API 测试。
- 生成提示词与来源见 `docs/seedream55-image-provenance.json`。
