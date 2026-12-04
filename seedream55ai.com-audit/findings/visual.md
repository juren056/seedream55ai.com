# 视觉与移动搜索体验审计

检查时间：2026-11-21。今日重新抓取线上首页，未依赖昨日截图。使用managed `capture_screenshot.py --all`，未隐藏覆盖层。

## 范围

- Desktop 1920×1080、Laptop 1366×768、Tablet 768×1024、Mobile 375×812（移动截图像素为750×1624，deviceScaleFactor=2）。
- 四视口截图均成功，sandbox:true。
- 本轮是首屏截图；没有宣称完整页面无溢出、完整键盘操作通过，或登录/付费流程通过。

## High（SXO）：新访客自动注册奖励弹窗遮挡桌面主要内容

今日desktop截图直接显示New accounts:12 creative credits大幅模态框，背景首屏标题与生成器被遮挡和模糊。没有手动点击注册。这验证了浏览时的主动打断。Laptop截图没有弹窗，说明触发受时间/状态影响，不能声称所有视口必然出现。

建议取消纯浏览用户的自动大弹窗，改为非遮挡提示或在明确点击注册/生成时触发。保留登录本身与奖励政策。此为搜索落地体验风险，**不是已证实的Google处罚或索引屏障**。

依据：[Google避免侵入式弹窗指导](https://developers.google.com/search/docs/appearance/avoid-intrusive-interstitials)。

## Medium（SXO）：手机首屏能看到开始按钮，但看不到核心输入

375×812首屏显示品牌、产品类别、说明、Start creating、奖励说明、图生图/文生图切换、Agent与案例入口。提示词输入框尚未进入首屏。主CTA存在且可读，因此不能报告“首屏没有CTA”；问题是用户到达真正输入操作的距离较长。

建议压缩首屏重复说明与次级入口，保留可理解的类别标题及一条主行动；点击Start creating应准确落到提示词/参考上传，并确保焦点和软键盘体验。保持已有首页构图边界，先做局部精修。

## 已验证优点与限制

- 手机、平板首屏文字与导航基本可读，截图未见明确内容横向裁切。
- 小屏菜单、注册按钮、模式切换可见。
- 平板能看到提示词输入；桌面未弹窗的Laptop截图能看到生成器上半部。
- 静态截图无法测CLS/INP、点击目标实际尺寸、焦点管理、下拉菜单或整页溢出，不予通过结论。

证据：`screenshots/seedream55ai_com_{desktop,laptop,tablet,mobile}.png`、`raw/screenshots.json`。
