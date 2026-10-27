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

## 2026-10-28 清理

已删除未被应用引用的旧站 Logo、社交封面、推广图和品牌压缩包。当前所有入口沿用已确认的 Seedream 双叶星光图标，未重新生成。搜索引擎图标缓存由搜索平台更新。
