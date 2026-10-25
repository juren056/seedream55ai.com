# 图标执行规范：Seedream 5.5 蓝青紫双叶＋四角星光

## 不能改变的外观

- 由一小一大两片呈向上生长状的叶片构成，中间上方一个四角星光；青蓝色为主，叶缘少量紫粉渐变。**不加文字进入图标图片文件**。
- 用户已多次确认此图标，严禁 Codex 重新用提示词生成别的图案。
- `seedream55-mark-transparent.png` 是透明背景导航标识，**已经提供，不需要抠图，也不要直接裁 823px 截图左上角的低清图**。
- `seedream55-original-app-icon-reference.png` 是大尺寸带底色设计源图，用于对照而不是直接塞进导航栏。
- 已经导出 favicon-16/32/48/96、favicon.ico、apple-touch-icon、icon-192、icon-512。它们是基于选中标志和深海军蓝底色的衍生图，适配搜索结果/PWA。

## 在现有模板代码中接入（先在 Seedream 新站工程中执行）

1. 把透明标识放到 `public/brand/seedream55-mark.png`，favicon 放到 `public/` 的对应路径。
2. 修改品牌配置的图片 URL / 应用名称：检查 `src/config/brand.ts` 的 `DEFAULT_APP_LOGO`、`BRAND_ASSET_VERSION`，以及 `envConfigs.app_logo` 实际来源；确保`src/blocks/header.tsx` / `src/components/banana-header.tsx` 和 `src/blocks/footer.tsx` / `src/components/banana-footer.tsx` 都引用同一个文件。**别直接改 Nano Banana 生产站资源，必须在 Seedream 工作树操作。**
3. 顶栏把真实 `<img>`（建议 `width: 34px; height: 34px; object-fit: contain; flex-shrink:0;`）与真实 `<span>Seedream 5.5</span>` 放在同一品牌链接，移动端约 28px；准确尺寸由截图验收微调。
4. 别给透明图加白底、圆形图案或明显的拉伸；不要在导航里使用带海军蓝正方形底的 favicon 来替代原始透明标志。
5. 处理 `src/routes/__root.tsx` 或项目统一 head 模块的 icon links、PWA/manifest、OpenGraph（社交分享图应另建），测试 `/favicon.ico` / `/favicon-32x32.png` 都能返回 200 且 MIME 正确。`icon-192`/`512` 用于 manifest 时要遵循现有配置。
6. 所有引用一次性搜索替换，清理 Nano Banana favicon CDN 缓存版本；新站只用新图标。

## 推荐片段（示例，按真实组件调整）

```tsx
<Link href="/" className="seedream-brand" aria-label="Seedream 5.5 Home">
  <img
    src="/brand/seedream55-mark.png"
    width={34}
    height={34}
    alt=""
    className="seedream-brand__mark"
  />
  <span>Seedream 5.5</span>
</Link>
```

```css
.seedream-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}
.seedream-brand__mark {
  display: block;
  width: 34px;
  height: 34px;
  object-fit: contain;
  flex-shrink: 0;
}
```

### favicon 快检

- 浏览器 `favicon.ico` 及深色标签栏测试 16px 与 32px 可辨识性。
- 桌面和手机首页左上角、价格/账单页、页脚均同标识。
- 清除缓存/强刷后验证；无需承诺 Google 搜索结果马上切换 Favicon。
