# 搜索体验 SXO 审计（2026-11-21）

**SXO 启发式健康分：68/100（越高越好；人工样本评估，不是缺口大小，也不纳入 SEO Health Score 总分）。**

## 搜索结果样本与页面类型

查询“Seedream 5.5 AI image generator”和“Seedream 5.5 price per image”，并补充精确generator查询。可见样本包括官方ByteDance产品展示、KreatorFlow生成器落地页、SeedreamTools工具、seedream.best工具、AKOOL发布/使用文章、Pika API价格页。各网站本身作为其页面类型和公开承诺的直接证据；没有把第三方陈述当官方技术事实。

- https://seed.bytedance.com/en/seedream5_5 — 产品展示/官方能力说明。
- https://developers.kreatorflow.ai/seedream-5-5 — 生成器落地页，明显显示分辨率、参考图、试用与价格单位。
- https://seedreamtools.com/?model=seedream-5.5 — 工具落地页，输入/价格/试用/编辑流程。
- https://www.seedream.best/seedream-5-5 — 工具落地页，模型可用状态和参考图费用。
- https://www.akool.com/blog-posts/seedream-5-5 — 发布及使用教程。
- https://dev.pika.art/models/bytedance/seedream-5.5/text-to-image/pricing — API价格表。

限制：搜索工具不是固定地区、固定设备的Google Top10数据，不能宣称排名位置、共识百分比或PAA/AI Overview覆盖；未据此推断本站未收录。

## 意图匹配

首页生成器型意图基本匹配；价格计算器短而直接，并非必须扩成长文。比较页则有明显信息不足：标题承诺两个模型的工作流/设置比较，但正文大多只教读者自行测试。应提供有来源的差异，而非强制添加未经执行的胜负结果。

## 用户故事（来自上述可见样本）

- 初次使用者：参考KreatorFlow/SeedreamTools清楚列出的试用条件，希望知道是否能马上用、需要哪些步骤。本站生成器存在，但公开费用/奖励文字分散。
- 预算购买者：参考Pika价格表和seedream.best参考图费用说明，希望区分本站积分、不同尺寸和参考图费用、外部API美元价。本站价格计算器与旧积分说明有基础，应使活动价/常规价一致可解释。
- 编辑工作者：参考官方连续编辑与透明度展示，希望看到保留区域、透明度验证和失败修正。本站已有教程建议，但自身可复现结果证据薄弱。
- 模型比较者：看到多个可用模型和版本页，希望获得选择依据。四个vs页目前最弱，应补差异表和来源。

人工persona评分（相关性/清晰度/可信度/行动各25）：初次使用者20/16/18/18=72；预算购买者20/17/18/18=73；编辑工作者20/18/17/20=75；模型比较者14/15/15/16=60。分数仅表达本次检查相对缺口。

## 评分说明

页面类型13/15、内容深度8/15、UX10/15、schema11/15、媒体12/15、权威7/15、更新7/10=68。schema为抽样存在性，不代替独立schema验证。未登录、未付费生成，不评价生成成功率；强制渲染howto页面sandbox=true。没有转化率或排名归因结论。
