# 图片审计

检查时间：2026-11-21。范围：线上首页原始HTML的18个img元素；未把客户端新增视频/提示词图库计入全站图片总量。

内部启发式评分：**85/100（首页样本，不是全站或Google评分）**。扣分主要为首屏Logo偏重，以及未完成客户端媒体与完整全站资源验证。

## 已验证

- 18/18 图片声明width/height。
- 11张内容图全部有描述性alt、WebP、loading=lazy和384w/640w/1280w srcset候选。
- 7个空alt是5个装饰性模型图标和2个与可见Seedream品牌文字并列的Logo。不能机械报告为7个“缺少alt”的SEO错误。
- 11张内容图的默认src响应体84,960–481,546 bytes，总计2,311,588 bytes。**这不是手机实际下载总量**：浏览器会按srcset/sizes选择，lazy也会延迟请求。
- `brands/seed.ico`探测器报告“not a recognized image (Content-Type:image/vnd.microsoft.icon)”是探测器格式识别限制；截图可见相关图标，不可当成断图。

## Medium：优化导航Logo

`https://seedream55ai.com/logo.svg?v=seedream-leaf-1` 为582,380 bytes响应体，36×36显示，首屏preload。本地文件佐证其为内嵌512×512 PNG的SVG。保留标志外观，提供更合理尺寸的压缩透明资源。详见performance.md。

## Low：继续压缩最大内容图，但先核对浏览器选图

- `usecase-travel-season.webp?v=scenes-20261025`：481,546 bytes。
- `capability-character-comic.webp?v=scenes-20261025`：366,922 bytes。
- `feature-sketch-interior.webp?v=scenes-20261025`：255,758 bytes。

这些已有srcset和lazy，不是首屏性能故障证据。建议按手机和桌面记录currentSrc/实际传输尺寸，视觉比较后再压缩；检查srcset宽度描述是否等于文件真实像素宽度，避免仅从HTML属性猜测。

## 保留做法

继续用可抓取的img src、具体描述性alt、上下文文字和稳定图片URL。没有证据要求堆砌关键词或给所有装饰图补alt。

证据：`raw/performance-probed.json`、`raw/performance-parsed.json`、`raw/performance-home.html`。

依据：[Google Image SEO](https://developers.google.com/search/docs/appearance/google-images)。
