# Seedream 5.5 — Codex 高保真前端复刻交付包

这是**给 Codex 的输入包**，并非已经完成开发的网站。参考基准是用户上传的 `01_reference/target_full_823x1927.png`。

## 交付了什么

- `01_reference/`：**未经编辑**的原始目标截图（823×1927）以及 8 张原样分区裁剪图；section guide 仅用于测量。
- `02_brand_assets/`：经用户确定的**同一款蓝青紫双叶＋四角星光** Logo 源图、透明导航 Logo、Favicons、Apple Touch Icon 和尺寸预览。
- `03_docs/01_CODEX_ONE_SHOT.md`：可直接复制给 Codex 的完整指令（建议首选）。
- `03_docs/02_PIXEL_SPEC.md`：颜色、模块结构、宽度映射、交互状态与视觉验收标准。
- `03_docs/03_LOGO_USAGE.md`：品牌资产放置、favicon、导航与页脚使用指南。
- `03_docs/04_QA_CHECKLIST.md`：防止 Codex “看起来做完了但不能使用”的验收清单。
- `03_docs/05_PRICING_AND_API_WARNING.md`：原模板支付价格/模型状态与设计稿不一致的风险核对。
- `04_tools/compare_screenshots.py`：截图对比辅助工具（Pillow，不能替代人工验收）。
- `05_optional_illustrative_assets/`：可选择使用的高分辨率**概念图**，不等于截图里完全相同的每张图片，也不代表实际 API 输出。

## 推荐使用流程（Windows + VS Code / Codex）

1. 把原项目作为只读参考，**另建新仓库或新站工作树**，避免把 nanobanana21pro.com 线上站改成 Seedream 站。
2. 将整个本 ZIP 解压到**Seedream 新站代码目录**中的 `design/seedream55/`；保证 `design/seedream55/01_reference/target_full_823x1927.png` 存在。
3. 在新站仓库打开 Codex，把 `03_docs/01_CODEX_ONE_SHOT.md` 全文发给 Codex，并**额外附上目标截图 PNG**。CLI 可使用 `codex --image design/seedream55/01_reference/target_full_823x1927.png`，或在 IDE 对话中拖入图片。
4. 要求 Codex **先检查已有组件和后端配置，再实施**，按文档定义的阶段提交，不允许凭空更改 fal/Stripe 逻辑。
5. Codex 必须实际启动本地网页，用 1440px 桌面截图（再缩到 823px 比对）、移动端截图进行视觉回归，一轮一轮调整。必须报告尚存差异。

> **重要**：参考图是缩小的设计概念稿，不能仅凭 823px 图片保证浏览器逐像素完全相同；字体渲染、原始照片、动态数据可能让输出与设计稿有差别。“像素级”应作为**截图测量+反复视觉回归的目标**，不是一句提示词就能完成的保证。
