# 完成定义 / QA Checklist

## 版本与隔离

- [ ] Seedream 使用独立工程/部署配置，不影响 nanobanana21pro.com；原站生产分支无意外改动。
- [ ] 记录仓库 ref、分支、提交 SHA、环境隔离方案。

## 视觉/品牌

- [ ] 和 `01_reference/target_full_823x1927.png` 同顺序、同模块、同文案意图。
- [ ] 左上 Logo 是**提供的双叶+四角星光**，没有生成其它图形；页脚/浏览器图标保持一致。
- [ ] 斜向图片框容器保持原位置，图片资源独立，不截整页画布。
- [ ] Generated Results 与 Prompt Inspiration 视觉上有明显区分。
- [ ] 灵感轮播“中心高亮+左右淡化+两端裁切+下方控制键”符合截图。
- [ ] 四组 Feature 是交错宽幅图文，未被压缩成一排四张卡。
- [ ] Use Cases 首排与次排图片高度一致，正文不溢出。
- [ ] How It Works 四卡都在且有恰当留白。
- [ ] Pricing 四卡 + 4 个积分包单独一行，Pro 高亮，所有实际金额准确。
- [ ] 深色背景、青蓝高光、少量紫色；整体不比原图更紫或过曝。

## 业务功能

- [ ] 顶部导航和 AI Studio 页面/路径可达，多语言切换可用。
- [ ] 示例 CTA 自动填入生成器提示词而不是死链。
- [ ] Generate 前显示服务端可信的模型可用性及积分报价，输出数正确计费。
- [ ] fal API key 不暴露在客户端；业务沿用现有服务端 API。
- [ ] 用户生成后有进度、成功/失败、历史、预览、下载。
- [ ] 截图示例图不冒充用户真实历史。
- [ ] Stripe 支付产品、前端价格、数据库权益、Webhook 归账一致；真实扣款前做沙盒/测试交易。
- [ ] 尚未证实的 Seedream 5.5 API 不伪装成已可用。

## SEO & 体验

- [ ] 唯一 H1、合理 H2/H3、图片 alt、canonical 与 hreflang、营销文案真实。
- [ ] 首屏主要素材合理优化尺寸格式，避免所有大图无差别 eager 加载。
- [ ] 轮播支持鼠标悬停/键盘焦点暂停，支持 `prefers-reduced-motion`。
- [ ] 320、390、768、1440、1920 宽均无整体横向滚动和被遮挡操作。
- [ ] 移动端菜单、生成器、轮播、结果、价格卡均可使用。

## 程序验证

- [ ] `pnpm typecheck`
- [ ] `pnpm build`
- [ ] `pnpm test:homepage-showcase`
- [ ] `pnpm test:creative-studio`
- [ ] `pnpm test:credits`
- [ ] `pnpm test:generation-purchase`
- [ ] `pnpm test:i18n-lookups`
- [ ] 1440桌面及390手机完整截屏附件；截图差异报告和剩余问题。
- [ ] Codex 输出改动文件清单、可复现本地启动命令、实际访问 URL 和验收结论。
