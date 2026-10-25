# 必须处理的两个上线前风险

## 1) 价格图 ≠ 当前 Nano Banana 模板的真实收费目录

我只读审查了 GitHub `juren056/nanobanana21pro.com` 的默认分支，当前 `src/config/pricing.ts` 仍是：

- Starter 月付 **$7.99 / 400 积分**
- Creator 月付 **$18.99 / 1,100 积分**
- Pro 月付 **$44.99 / 2,800 积分**
- 现有积分包：$2.99/100、$10.99/600、$25.99/1,500
- 年付定价数据存在，但函数 `getPricingProduct` 目前**禁用年付 checkout**（需要月发积分定期逻辑）

而用户最新认可的 **Seedream 设计稿**写的是：

- Free **$0**
- Starter **$9.99/月**
- Pro **$29.99/月**
- Ultra **$79.99/月**
- 图中积分包：Mini **$4.99/200**、Basic **$9.99/900**、Plus **$19.99/2,000**、Power **$49.99/5,000**。

注意：**示意图中的积分数量和之前文字建议的积分数量也不完全一致**，默认以“最近一张用户确认的首页图”为 UI 基线，实际商业方案由用户最后批准。Codex 不能修改一处前端就上线；需要先核对 Stripe 商品、数据库、Webhook、权益及价格展示；支付没完成配齐之前禁用真实购买按钮或保持沙盒。

## 2) Seedream 5.5 fal 可用性

现有 `src/config/creative-studio.ts` 有 `seedream-5-pro`（以及其它 Nano Banana/GPT/Flux 模型），**不能仅凭设计稿认定已接入 5.5**。新增模型必须核实真实 fal 端点、payload、输出比例、分辨率、参考图数量、计价、许可证；用服务端配置开启并做少量上限明确的真实测试。未验证时在 UI 显示 5.5 Preview / Coming soon，运行生成只能选择实际可用模型，不能静默替换骗用户。

## 3) 法律与品牌区别

这个站独立提供第三方生成服务时，应在适当位置标注独立身份，不仿冒官方 Seedream/ByteDance/Dreamina。原 Nano Banana 的商标、SEO、邮件、政策文案不得未经审查复制到新站。
