# Seedream 网站图标包

采用站长于 2026-10-25 确认的双叶与四角星图标，全部尺寸从同一 PNG 母版等比导出，未重新绘制。

## 文件用途

| 文件                              | 尺寸 / 用途                                               |
| --------------------------------- | --------------------------------------------------------- |
| public/favicon.ico                | 内含 16、24、32、48、64、128、256 像素的多尺寸 ICO        |
| public/favicon-_x_.png            | 16、24、32、48、64、96、128、256 像素浏览器图标           |
| public/icon-\*.png（非 maskable） | 144、192、384、512、1024 像素通用图标                     |
| public/logo.png                   | 512 像素网站 Logo                                         |
| public/apple-touch-icon\*.png     | 120、152、167、180 像素，已铺不透明深蓝底，供系统裁切圆角 |
| public/icon-maskable-\*.png       | 192、512 像素不透明自适应图标，完整母版位于中央安全圆内   |
| public/mstile-150x150.png         | 150 像素旧版 Windows 磁贴                                 |
| public/site.webmanifest           | 应用名称、颜色、普通图标与自适应图标配置                  |
| public/browserconfig.xml          | Windows 磁贴配置                                          |
| head-snippet.html                 | HTML head 接入示例                                        |
| icon-size-preview.png             | 浅色与深色底上的实际尺寸预览                              |
| validation.json                   | 文件尺寸、ICO 目录、透明度、manifest 引用校验             |

## 接入

将本包 public/ 内的文件复制到站点 public/ 目录，按 head-snippet.html 配置页面 head。TanStack Start 应通过路由 head 的 links 和 meta 接入。

本次仅生成文件包，没有覆盖仓库现有的 Nano Banana 图标、修改首页或部署。manifest 可描述安装外观，但单独提供这些图标文件不代表网站已具备完整 PWA 功能。

保留深海军蓝圆角底与原图的光效。普通 PNG 保留透明圆角；Apple 与 maskable 变体为不透明底。原稿为栅格图，本包不伪装输出可编辑矢量 SVG。

重新导出：在项目根目录运行 `python output/brand-icons/2026-10-25/export_web_icons.py`，需要 Pillow。
