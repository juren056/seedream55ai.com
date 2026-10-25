# Seedream 5.5 首页实施与隔离边界

用户于 2026-10-25 明确要求以 design/seedream55/03_docs/01_CODEX_ONE_SHOT.md 和目标截图重建独立 Seedream 首页。本次授权替代本地首页旧构图；不授权覆盖 Nano Banana 的生产环境，也不授权修改真实 Stripe 产品、收费数据库或启用未经核实的模型。

仓库 origin 为 https://github.com/juren056/seedream55ai.com.git。基线提交 3b271eb；工作分支 codex/seedream55-homepage。此前用户确认的图标修改保留为连续任务的一部分，本轮改用任务包提供的同款高清透明 Logo 与 favicon。

## 已复用

- BananaGenerator 的登录、报价、实际模型状态、预检、生成、编辑、任务轮询、历史、失败重试、放大和下载逻辑；新布局仅作为 opt-in Seedream presentation。
- HomepageShowcaseCarousel 的 1488 项社区图像目录、轮播状态、暂停、键盘、触屏及 reduced-motion；仅增加新首页样式和同页 prompt 交接。
- api-client + TanStack Query、better-auth、Stripe、Fal、积分、支付 webhook 与账户页面；无服务器业务改写。

## 需要新建或更新

- 独立 SeedreamHome block、纯 props 首页组件、Seedream 范围内 CSS、双语消息和首页元信息。
- 直接复制任务包透明标识和 favicon；优化可选概念图为 WebP，并明确 Example 标签。
- Seedream 专用部署模板/拦截原站身份的部署检查；本地独立 SQLite 与随机 AUTH_SECRET，配置文件不进入 Git。
- 1440、390、768、1920 和 320px 视口证据；至少两轮截图对比与修复；最终功能、类型和构建检查。

## 禁止修改或声称

- 不操作 Nano Banana Worker、域名、D1、R2、Stripe 产品或生产数据库。
- 不变更定价目录、积分计算、支付和模型验证行为；目标套餐数字仅作清楚标明的不可购买设计预览，真实目录另有既有 /pricing 页面。
- 不宣称已配置 Seedream 5.5 API。现有 Seedream 5.0 Pro 模型名称与可用状态必须诚实显示。
- 不把示例当个人历史，不将整页截图用于背景或 Canvas。
- 旧 docs/homepage-baseline.json 保留为 Nano Banana 历史基线，不刷新哈希绕过旧检查。新首页通过单独的 Seedream 断言与截图验收。

## 结构与视觉合同

依次为导航、独立斜向照片框 Hero、紧凑真实生成器、Generated Results、五张可见卡片的 Prompt Inspiration、四组交错 Features、六项 Use Cases、四步、四张订阅预览卡、独立四项积分包、六问答、页脚。1440 CSS px 截图仅按宽度缩至 823px 比较，绝不压缩页面高度。用户要求保留的 FAQ 会使页面比不含 FAQ 的目标图更长，应单独记录差异。

主色 #03101f / #020a17，面板 #071d34，边框 #114068，文字 #f1f8ff，次要文字 #a5bdd4，主操作青蓝，Pro 卡适度紫色强调。字体沿用已安装的 Inter；照片独立 img；所有样式限制在 .seedream-page 或指定独立站主题容器内。
