# AI agent 可访问性审计

审计日期：2026-11-21（Asia/Shanghai）。对象：https://seedream55ai.com/ 。

## 实测

- 无 JavaScript 主内容可读：检查器抽取 2,085 个英文词，未识别为空 SPA 壳。
- robots.txt 200；公共页面没有根路径禁止；管理、账户设置、内部 API 路径受限制。
- OAI-SearchBot（搜索）、ChatGPT-User（用户触发访问）、GPTBot（训练）分别有允许公共路径的组。三者用途不应混淆；允许训练不是搜索收录条件。
- llms.txt、llms-full.txt 200；index.md 为 text/markdown，提供显式替代文档。Accept: text/markdown 请求首页仍得到 HTML，这不是 SEO 缺陷。
- 随机不存在页面返回真实404。
- agent_ux_check.py：100/100，完整启发式检查；204 个交互节点中未发现未命名控件，HTML检查没有未关联标签的输入框。该数值不是Google SEO分、不是WCAG完整合规证明、也不是实际代理任务成功率。
- Lighthouse Agentic Browsing：手机/桌面均因 PSI HTTP429 无法获取，X/N 与版本未知，不转换为百分比分。
- WebMCP、API Catalog、UCP等未发现适用实现，仅属可选探索；不因缺少这些文档扣SEO分，不建议为增加文件而引入支付自动化。

## 建议

优先保持SSR、真实链接和有名称的控件，并同步事实内容。新增AI发现文件的优先级低于语言正确性、页面搜索意图和真实案例证据。当前只验证robots规则，没有进行身份伪装或穷举WAF的user-agent矩阵测试；不保证所有外部机器人网络均可访问。

证据：raw/agentic.json、raw/agent-ux.json、raw/lighthouse-agentic.json、raw/robots.txt。

参考：[OpenAI crawler说明](https://developers.openai.com/api/docs/bots)、[Google AI搜索指南](https://developers.google.com/search/docs/appearance/ai-features)。检查器中部分提案状态基于2026-09-23参考库，不能当作所有厂商当前支持承诺。
