# 结构化数据审计（完成，2026-11-21）

主页源代码提供有效 JSON-LD @graph，包含 WebPage、Organization、WebSite、SoftwareApplication、Offer、FAQPage；使用 HTTPS schema context、绝对URL、稳定 organization ID。279个sitemap页面全部包含可解析JSON-LD，无解析错误。按这279页统计：102 Article、276 BreadcrumbList、123 WebApplication、6 SoftwareApplication、3 VideoObject、98 FAQPage（嵌套实体单独计数，类型可在同页共存）。

建议评分82/100：语法与基础实体图良好，扣分为Article真实作者关联缺失（-10）、应用富结果资格信息不完整（-8）。这不是Schema.org合法性判罚，也不表示Google会显示富结果。

## 发现与建议

- Low/机会：主页 SoftwareApplication 有 name/offers/applicationCategory/operatingSystem，但没有真实 aggregateRating 或 review，因此不满足 Google 软件应用富结果必需项。当前实体标注仍可保留；不要为消除警告虚构评价或星级。
- Medium：102/102 Article没有author（publisher不等于author）。Google Article目前无必需字段，author/name/url属于推荐项，因此不是无效schema。建议先在文章可见区域显示真实作者或编辑团队及方法/资料来源，再将相同身份关联到schema；不要编造个人资历。
- Low/机会：129个SoftwareApplication/WebApplication节点均无rating/review，其中126个无offers。若页面不是独立可购买app，不必强行套软件富结果；可用准确WebPage/Article并关联实际产品实体。当前事实不支持宣称129页“结构化数据报错”。
- Info：现有 FAQPage 标记可保留为语义数据，但不要把它当作 Google FAQ 富结果增长机会；Google 官方说明自2026-05-07起不再显示FAQ富结果。
- Offer 显示标准套餐价格；页面可能有条件促销价格。必须核对活动条件与可见原价后才判断一致性，不能把基础价格与折扣差异直接认定错误。
- 尚未执行 Google Rich Results Test 的逐页服务端验证；当前验证范围是JSON语法、实体类型、已知字段以及页面可见内容对应性。

来源：https://developers.google.com/search/docs/appearance/structured-data/software-app （必需 name、offers.price、rating/review）；https://developers.google.com/search/docs/appearance/structured-data/article （author推荐、无必需字段）；https://support.google.com/webmasters/answer/6211453?hl=en （FAQ富结果退休日期）。

证据：`evidence/home-schema.json`、`crawl.json`、`crawl-summary.json`。注意汇总JSON中的schema_types覆盖312个请求记录（包括noindex与归并记录），本报告上述统计专门限定279个sitemap规范URL，避免混用分母。
