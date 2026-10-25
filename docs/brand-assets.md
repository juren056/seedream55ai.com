# Seedream 5.5：当前任务包品牌资产

2026-10-25 最新授权以 design/seedream55/02_brand_assets 为唯一来源。当前导航和页脚使用 public/brand/seedream55-mark.png，即提供的 1024px 透明双叶星芒 PNG 原样复制。favicon、Apple Touch Icon、192/512px PWA 图标均逐字节与任务包核对，不重新生成。

默认引用与缓存版本在 src/config/brand.ts；缓存版本为 seedream55-package-1。运行 node scripts/brand-assets.mjs 将重新安装任务包原图，绝不从早期概念稿重新绘制。logo.svg/favicon.svg 仅作旧 URL 兼容容器，内嵌任务包 PNG；root head 使用 ICO 和 PNG。logo.png 为任务包 512px 图标，用于已有 Organization 结构化数据。

独立站部署由 scripts/seedream-deploy-guard.mjs 限制；本地替换不代表线上发布或搜索图标已更新。首页交付证据见 seedream55-acceptance.md。

---

## 历史记录：本会话早期图标导出（已由上面的任务包替代）

# Seedream 网站图标

2026-10-25：站长选定发光双叶与四角星图标，并明确要求生成、替换网站图标。

母版为 `public/brand/seedream-icon-master.png`，1254×1254 PNG，保留原图青蓝、淡紫与粉色光效、深海军蓝圆角底和角落透明度。

## 当前文件

| 文件                                                    | 用途                                                                   |
| ------------------------------------------------------- | ---------------------------------------------------------------------- |
| `public/logo.png`                                       | 512×512 网站 Logo 与已有 Organization 结构化数据                       |
| `public/logo.svg`、`public/favicon.svg`                 | 内嵌同一 512px PNG 的 SVG 兼容容器，保留现有页面引用；不是可编辑矢量稿 |
| `public/favicon.ico`                                    | 真实包含 16、24、32、48、64、96、128、256px PNG 的 ICO                 |
| `public/favicon-*x*.png`                                | 16、24、32、48、64、96、128、256px 浏览器图标                          |
| `public/icon-*.png`（非 maskable）                      | 144、192、384、512、1024px 通用图标                                    |
| `public/apple-touch-icon*.png`                          | 120、152、167、180px，不透明深蓝底                                     |
| `public/icon-maskable-{192,512}.png`                    | 不透明自适应图标，完整母版置于中央安全圆内                             |
| `public/site.webmanifest`                               | Seedream 应用名称、图标与颜色配置                                      |
| `public/mstile-150x150.png`、`public/browserconfig.xml` | Windows 磁贴资源                                                       |

运行 `node scripts/brand-assets.mjs` 可从已确认的 PNG 母版重新生成全部网站图标，不再生成旧香蕉图标。脚本从 `src/config/brand.ts` 读取缓存版本；本次版本为 `seedream-leaf-1`。已有 root head、默认导航 Logo、favicon、Apple icon、manifest 与 Organization Logo 均通过现有引用使用新资源。

本次仅替换图标与相关清单、缓存版本及导出脚本。首页布局、正文、照片、生成器、业务逻辑与 `docs/homepage-baseline.json` 保持原样。历史 `public/brand/nano-banana-*` 资源仍为原来的历史品牌与社交分享素材，本轮没有重做分享封面或应用名称文案。

替换发生在本地项目；不表示已经部署或外部搜索结果已经更新。

## 历史记录：2026-10-25 之前的品牌

以下为原 Nano Banana 图标与搜索抓取记录，保留作历史参考，不代表当前网站图标。

# Nano Banana 品牌图标与搜索抓取

设计名：Pixel Peel（用户选定的 D 方案）。阶梯像素轮廓、香蕉黄、炭绿边缘与青柠绿果柄组成紧凑香蕉。根据选定概念稿重绘为 16×16 整数网格矢量母版，适配小尺寸；不表示 Google 或模型提供商官方身份。

## 完整文件

| 文件                                             | 用途                                               |
| ------------------------------------------------ | -------------------------------------------------- |
| `public/logo.svg`                                | 网站导航、登录与后台 Logo                          |
| `public/logo.png`                                | 512×512 搜索品牌 Logo，Organization 结构化数据引用 |
| `public/favicon.svg`                             | 矢量浏览器图标                                     |
| `public/favicon.ico`                             | 内含真实 16、32、48、96 像素 PNG 的兼容图标        |
| `public/favicon-{16,32,48,96}x{16,32,48,96}.png` | 各尺寸 PNG 图标，48/96 用于首页 icon 声明          |
| `public/apple-touch-icon.png`                    | 180×180 iOS 主屏图标                               |
| `public/icon-{192,512}.png`                      | Web App 普通图标                                   |
| `public/site.webmanifest`                        | 应用名称、启动地址、颜色与图标清单                 |
| `public/brand/nano-banana-mark.{svg,png}`        | 透明标志                                           |
| `public/brand/nano-banana-icon.svg`              | 图标矢量源文件                                     |
| `public/brand/nano-banana-icon-1024.png`         | 1024×1024 高分辨率导出                             |
| `public/brand/nano-banana-wordmark.svg`          | 水平字标（Inter / Segoe UI / Arial 字体回退）      |
| `public/brand/nano-banana-social.{svg,png}`      | 1200×630 分享封面                                  |

运行 `node scripts/brand-assets.mjs` 可从同一矢量母版重新生成全部文件。颜色：`#191C18`、`#FFD43B`、`#B6DE55`。全部图标透明背景，仅保留香蕉；分享封面也移除香蕉后面的白色方块。favicon 路径保持稳定。旧白底图标已覆盖，旧 maskable 文件及旧概念参考图已删除，品牌包已重新生成。安装图标使用 purpose=any，平台自身可能添加系统底色。

本次改版在图标、品牌 Logo、manifest 和分享封面引用上使用固定版本 `v=pixel-peel-transparent-2`，让浏览器重新请求新图。此版本不随日常部署变化。

## 已配置

- 首页 head 的 favicon / Apple icon / manifest 声明；实际 ICO 分辨率与声明匹配。
- 首页 WebSite 名称与导航品牌一致；Organization 明确声明可公开访问的 512×512 PNG Logo。
- 全站默认 OG / Twitter 分享封面与实际 1200×630 尺寸一致。
- robots.txt 允许首页及图标抓取，指向 sitemap.xml；首页 sitemap lastmod 更新为本次实际修改日期。
- 中文与英文首页继续使用各自 canonical 与 hreflang。

## GSC 后续

1. 在已验证的域名资源中提交 `https://nanobanana21pro.com/sitemap.xml`。
2. 对 `https://nanobanana21pro.com/` 使用网址检查 → 请求编入索引，让 Google 重新抓取 favicon 声明。
3. 图标地址不要求单独提交 sitemap；不要使用移除工具删除旧图标记录。

GSC 域名资源已验证，首页收录请求和 sitemap 提交已完成，见 `docs/google-integration.md`。Google 搜索中的图标更新取决于重新抓取，不保证即时刷新。

官方参考：

- https://developers.google.com/search/docs/appearance/favicon-in-search
- https://developers.google.com/search/docs/appearance/structured-data/organization
