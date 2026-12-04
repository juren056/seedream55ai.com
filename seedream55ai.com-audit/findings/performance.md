# 性能审计

检查时间：2026-11-21（Asia/Shanghai）。范围：https://seedream55ai.com/。使用 claude-seo 2.6.2 managed runtime，未安装依赖、未修改网站。

## 实测状态

- Performance/CWV 分数：**未测得，不计为 0 分，也不宣称通过**。
- `pagespeed_check.py --strategy both --json`：移动与桌面 PSI 均返回公共无密钥配额限流；无 Lighthouse 版本、lab metrics 或 field metrics。CrUX 返回 null。
- LCP、INP、CLS 均未知；本次浏览器截图成功不代表 CWV 合格。
- 原始证据：`raw/pagespeed.json`。

## 已验证优点

- 首页 HTTP 200，原始 HTML 已包含主要文本，renderer 判定 `is_spa:false`，无需依赖 JS 才能读取核心营销内容。
- 该次响应 Cloudflare `CF-Cache-Status:HIT`，gzip，Server-Timing 报告 edge 24ms / origin 0ms。这仅是一次响应的服务端记录，不等于 TTFB 或全球体验。
- 首页 18 个原始 HTML img 全部声明 width/height；11 个内容图全部使用 native lazy loading、WebP、srcset。

## Medium：首屏 36×36 Logo 资源明显偏重

线上 `/logo.svg?v=seedream-leaf-1` 图片探测返回 SVG 响应体 **582,380 bytes（约569 KiB）**。页面 `<img>` 为36×36，且该资源在 head preload。页脚复用同一URL，不能算成两次网络传输。本地同名文件大小一致，内部为512×512 PNG的base64包装，不是轻量矢量图。

建议保持已批准双叶标志外观，为导航提供约72/108px高密度的优化透明WebP/PNG，或经过视觉核对的真正矢量版本；不要仅因扩展名SVG就认定已经优化。目标先减小该资源，再用真实网络trace和Lighthouse检查收益，不承诺具体LCP提升。

证据：`raw/performance-probed.json`；`public/logo.svg`（只读佐证）。

## Medium：首屏依赖需要 waterfall/coverage 复核

原始HTML文件为176,031 bytes（保存的解压后文件长度，**不是网络传输体积**），包含76个modulepreload与8个stylesheet。数量说明需要检查加载优先级和覆盖率，但不是76个独立阻塞请求或确定CWV失败。

建议先测Network waterfall、JS Coverage与长任务，核对首屏是否提前装载非首屏图库、账号功能或弹窗代码；以路线拆包和交互触发加载为候选。保留SSR内容与生成器必要代码，不盲删preload。

## 测量补全

使用有配额的PSI API或已安装的Lighthouse采集首页、代表工具页、文章页、价格页；若有CrUX/GSC数据，按移动/桌面区分28天75百分位。阈值：LCP ≤2.5s、INP ≤200ms、CLS ≤0.1。不要把lab TBT当作INP，也不要以截图推算指标。

依据：[Web Vitals](https://web.dev/articles/vitals)。
