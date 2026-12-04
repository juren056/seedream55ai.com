"""Assemble read-only SEO audit artifacts from saved observations. No network."""
import json
from pathlib import Path

root = Path(__file__).parent
def read(name):
    return json.loads((root / name).read_text(encoding='utf-8-sig'))

crawl = read('crawl.json')
stats = read('crawl-summary.json')
assert crawl['remaining'] == 0, 'Do not finalize before bounded crawl finishes'
assert stats['crawled'] == len(crawl['pages']), 'Refresh summary before report'

def finding(title, severity, description, recommendation):
    return dict(title=title, severity=severity, description=description, recommendation=recommendation)

categories = [
    dict(name='Technical SEO', score=92, weight=22, what_works=['279个sitemap URL的状态、canonical及索引标签逐一核验','SSR、HTTPS归一、robots及真实404正常'], findings=[finding('未翻译文章别名返回中文200', 'Medium', '/blog/seedream-5-5-how-to-use 与 /ja/blog/seedream-5-5-how-to-use 的正文为中文，lang却分别en/ja，canonical指中文URL；sitemap只收中文版本。', '明确未翻译路由策略，保持URL/语言/canonical一致，不扩大错误翻译索引。')]),
    dict(name='Content Quality', score=62, weight=23, what_works=['独立站身份和官方展示来源明确','有积分规则及诚实的评估方法'], findings=[finding('四篇模型比较页缺独有比较信息', 'High', '四篇Seedream 5.5 vs页面共享通用测试方法，缺可核实的逐模型差异；其中两篇明确实测结果待完成。', '补官方资料支持的功能、流程、格式、计费及限制差异；无材料则改题，不虚构测试。'), finding('透明提示词合集差异化不足', 'Medium', '/prompts/transparent-assets 的20条提示词多次重复尾部约束，仅换主体。', '按材质和用途分类，补透明度检查、失败修复和真实示例。')]),
    dict(name='On-Page SEO', score=76, weight=20, what_works=['索引候选页标题、摘要、H1和canonical总体完整','现有工具/提示词/指南入口可作为主题结构基础'], findings=[finding('页面摘要重复', 'Medium', f"索引候选中发现{len(stats.get('duplicate_descriptions', {}))}组完全相同description，工具与提示词页职责不够清楚。", '分别描述立即操作与提示词学习/选择的价值。')]),
    dict(name='Schema / Structured Data', score=82, weight=10, what_works=['JSON-LD解析正常','Organization、Breadcrumb、Article及应用实体已有基础'], findings=[finding('文章作者实体关联不足', 'Medium', '279个sitemap页中102个Article均缺真实author关联；这是完善机会，不是JSON语法错误。', '用真实作者或编辑部，并与可见署名/介绍一致。'), finding('软件富结果资格不足', 'Low', '129个Software/WebApplication实例缺真实rating/review，126个缺offers；基础语义标注不等于Google富结果资格。', '有真实评价和对应可见内容时再补全；不制造星级。')]),
    dict(name='Performance (CWV)', score=None, weight=10, status='unavailable', what_works=['首屏SSR可读、图片有固定尺寸'], findings=[finding('CWV数据不可得', 'Info', 'PSI手机/桌面HTTP429，未配置CrUX/GSC凭据；LCP、INP、CLS和Lighthouse分数未知。', '使用有配额PSI或已安装Lighthouse采样，之后以CrUX真实用户数据验证。')]),
    dict(name='AI Search Readiness', score=82, weight=10, what_works=['AI搜索与用户触发bot公共路径允许','llms.txt、Markdown和可读SSR正文可用','Agent-UX启发式100/100，不能等同SEO或实际任务成功率'], findings=[finding('机器文档事实维护需同步', 'Medium', 'product.md/index.md/pricing.md仍标记10月27日审核；活动条件需与当前页面一致解释。', '统一事实来源、真实审核日期、原价与活动价条件。'), finding('站外目录产品描述过时', 'Medium', 'SubmitAndRank写无订阅，与本站月付/年付产品不一致。', '在有管理权限的条目修正，不批量新建目录链接。')]),
    dict(name='Images', score=85, weight=5, scope='首页18个SSR img及资源抽样', what_works=['首页18张img有尺寸；11张内容图有alt/WebP/lazy/srcset'], findings=[finding('首屏Logo资源偏重', 'Medium', '36×36显示的logo.svg响应体582,380 bytes，且preload；是内嵌PNG的SVG。', '保留标志外观，生成合理像素尺寸的透明压缩资源。')]),
]
inlinks = stats.get('sitemap_without_observed_inlinks', [])
if inlinks:
    categories[2]['findings'].append(finding('部分sitemap页面未发现HTML入链','High',f'本次已抓取HTML a href图中，{len(inlinks)}个sitemap URL没有来自其他已抓页面的入链；不把hreflang/self-link当入链。','优先给重要比较、价格及教程页增加相关正文链接和集合页入口；没有GSC数据时不直接删除URL。'))

weight = sum(c['weight'] for c in categories if c['score'] is not None)
score = round(sum(c['score'] * c['weight'] for c in categories if c['score'] is not None) / weight)
data = dict(
    summary=dict(health_score=score, score_status='provisional_observable_categories', evaluated_weight_percent=weight, business_type='独立AI图片生成与编辑SaaS / 内容与工具混合站', audited_at='2026-11-21 Asia/Shanghai', top_findings=['比较文章独有信息不足','部分内容发现路径需补强','桌面自动促销注册弹窗','未翻译路由语言不一致','首屏Logo偏重'], quick_wins=['压缩Logo并保留外观','差异化重复description','修复未翻译别名策略','调整自动弹窗时机','同步机器文档与目录事实']),
    categories=categories,
    action_plan=dict(phases=[dict(name='Phase 1: 快速修复',timeframe='第1周',items=['Logo优化','摘要及语言别名','弹窗时机','核心页内链']),dict(name='Phase 2: 内容补强',timeframe='第2–3周',items=['四篇比较页差异表','透明提示词分类和修复','真实署名/审核关联']),dict(name='Phase 3: 证据与权威',timeframe='第2个月',items=['真实可复现案例','外部条目事实同步']),dict(name='Phase 4: 测量与迭代',timeframe='持续',items=['GSC/CrUX数据补全','抓取回归','搜索落地与生成漏斗'])]),
    artifacts=dict(findings_dir='findings/',screenshots_dir='screenshots/',crawl='crawl.json',crawl_summary='crawl-summary.json',action_plan='ACTION-PLAN.md'),
    limitations=['未接入GSC/GA4/Matomo，不能报告实际索引/排名/CTR/自然流量','PSI限流，性能10%权重未知，剩余90%归一化','图片/视觉/内容深度为代表样本而非每URL全套浏览器交互','无付费生成、登录、购买或外部发布','未运行逐页Google Rich Results Test','Common Crawl样本未命中不等于零外链'],
)
(root/'audit-data.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')

status = ', '.join(f'{k}: {v}' for k,v in stats.get('status',{}).items())
table = '\n'.join(f"| {c['name']} | {c['score'] if c['score'] is not None else '未知'} | {c['weight']}% |" for c in categories)
report = f'''# Seedream55ai 全站 SEO 审计

审计日期：**2026-11-21（Asia/Shanghai）**。线上域名：https://seedream55ai.com/ 。

## 结论

**可评估项健康分 {score}/100。技术基础较完整，主要改进空间是内容差异化、发现路径和搜索落地体验。** 尚未发现全站索引阻断；没有证据声称受Google处罚、发生关键词蚕食或已造成流量下降。

这是基于seo-audit技能权重的内部启发式分数，不是Google评分或排名预测。性能/CWV占10%但数据不可得，因此只对其余90%权重归一化。内容、视觉与图片深度检查为代表样本。SXO不额外计权，避免与内容/页面优化重复。

| 分类 | 分数 | 原权重 |
|---|---:|---:|
{table}

计算：Σ(已评估分类分数×权重)/90。评分反映当前修复优先级，不应把个位数差异视为统计精度。

## 检查范围与证据

- 商业类型：独立AI图片生成与编辑SaaS，兼有工具页、提示词库、教程及比较内容；不是本地门店或实体商品电商，所以未套用GBP/地图和商品库存审计。
- sitemap共 **{stats['sitemap_total']}** 个唯一URL，逐一检查 **{stats['sitemap_fetched']}** 个；另沿公开HTML内链继续发现，总抓取 **{stats['crawled']}** 个URL。状态分布：{status}。
- 312个请求URL中另有31个有意noindex页面与2个语言首页尾斜杠307规范化（最终200），不是279个索引候选全部无条件扩张。英文/日文how-to-use别名属于额外定向验证，没有在本次HTML发现图中出现，因此聚合locale_mismatch为空不否定该手检发现。
- 本次上限500、并发不超过5、请求起始间隔1秒、每页30秒超时、最多3次重定向，遵守已取得robots私有路径规则；不抓资产为HTML页面、不扩张参数组合。
- 原始HTTP/HTML、元数据、链接、hreflang、schema及图片属性：`crawl.json`；聚合与问题URL：`crawl-summary.json`。
- 今日桌面1920×1080、笔记本1366×768、平板768×1024、手机375×812截图：`screenshots/`。浏览器sandbox=true。
- 未配置GSC/GA4/Matomo/Moz/Bing凭据；无DataForSEO连接，无已有SEO drift baseline。没有读取账户私有数据。

## 需要保留的基础

1. 首页SSR原始HTML已有核心内容，不是空JavaScript壳；无需以技术重构为审计起点。
2. 公共页robots允许抓取，管理、设置、API路径隔离；HTTP/HTTPS与www归一有效，随机未知URL返回真实404。
3. sitemap索引候选的title、description、H1和canonical整体完整；完整异常清单以crawl-summary为准。
4. 独立站身份、联系方式、官方展示来源和评测边界较坦诚；没有理由用虚构团队、评价或“实测”替换。
5. 首页内容图已有尺寸、alt、WebP、lazy与srcset；装饰图空alt不是缺陷。
6. llms.txt、产品/费用Markdown和AI搜索访问规则已有基础，不需要为所谓AI SEO继续堆发现文件。

## 优先问题

### High：四篇比较文章独有信息不足

涉及Midjourney、GPT Image 2.5、Seedream 5.0 Pro、Nano Banana 2.1四个vs URL。标题承诺工作流/设置比较，正文却大量共享通用测试方法；Pro/Nano两篇又共享同一六项检查表，并明确实际匹配测试待完成。诚实标注值得保留，但尚不能充分帮助选型。

先补有官方来源的输入/输出、编辑方式、计费单位、限制与适合任务。没有可靠材料时改题为比较清单，合并前检查GSC与外链；不强制付费测试、不杜撰胜负。详见[内容专项](findings/content.md)。

### High：完善重要页面的发现路径

本次HTML链接图发现 **{len(inlinks)}** 个sitemap URL没有其他已抓页面的`a href`入链。这个判断仅限本次覆盖图，不等于全网绝对孤立，也不包括hreflang、自链或仅脚本触发的入口。具体URL和来源图保存在crawl-summary.json/crawl.json。

优先为有实际价值的比较、费用及教程页增加相应集合页与正文内链。站点地图能发现URL，但不能替代读者自然进入页面的路径。应先补内容价值再扩大推荐。

### High（SXO）：桌面自动注册弹窗遮挡主内容

今日桌面截图在未主动点击注册时出现大幅奖励弹窗。改为非遮挡提示或主动操作后出现；保留奖励、登录和草稿功能。这是落地体验风险，**不是已证实处罚**。手机没有观察到同样自动弹窗，不能概括为所有设备均被遮挡。详见[视觉专项](findings/visual.md)及[Google说明](https://developers.google.com/search/docs/appearance/avoid-intrusive-interstitials)。

### Medium：未翻译路由语言不一致

英文及日文`/blog/seedream-5-5-how-to-use`别名均200且中文内容，lang分别en/ja，canonical都指中文URL。两轮原始响应及强制浏览器渲染一致。仅中文URL进入sitemap，因此不应报成全站多语言失败。为中文独家内容明确非中文路径策略。详见[页面专项](findings/on-page.md)。

### Medium：重复摘要与提示词差异化

索引候选有 **{len(stats.get('duplicate_descriptions',{}))}组**重复description，主要在工具与对应提示词页之间。分别解释“立即操作”和“选择/修改配方”的价值；不要只交换关键词。透明素材20条配方还应补材质、半透明、边缘与失败修复等区别。

全抓取后另用metadata_template.py检查281条满足200/有标题摘要/非noindex的记录（含2个尾斜杠别名），site_risk=low、templated_ratio=0。这个模板CTA启发式不检测所有重复摘要，也不证明正文独有。证据：raw/metadata-template-all.json。

### Medium：首屏Logo偏重

36×36显示的`/logo.svg?v=seedream-leaf-1`响应体582,380 bytes（约569 KiB），且preload；文件实际内嵌PNG。保留已批准双叶外观，改为合理像素尺寸的压缩透明资源。此数值是资源响应体，不能当成实测LCP损失。详见[图片专项](findings/images.md)。

## 结构化数据

已存在Organization、WebSite/WebPage、Article、Breadcrumb及Software/WebApplication等，JSON解析情况见统计。文章应将真实作者或编辑部与可见署名关联；publisher并不能表达作者关系。

按279个sitemap页面计，102个Article均缺author；129个应用实例均缺rating/review，其中126个缺offers。这些是字段完整性/资格机会，不能当作102个文章不可索引或129个页面语法错误。详见[结构化数据专项](findings/schema.md)。

软件富结果的rating/review缺失是资格机会，不是全站不能索引；没有真实评价时不要制造星级。[Google软件应用要求](https://developers.google.com/search/docs/appearance/structured-data/software-app)。FAQPage可保留语义，但Google官方记录2026-05-07起不再显示FAQ富结果，不能把它当增长承诺。[官方记录](https://support.google.com/webmasters/answer/6211453?hl=en)。

## 性能、图片与移动端

PSI手机/桌面均429；LCP、INP、CLS、Lighthouse版本/分数及CrUX字段未知。截图成功不等于CWV通过，也不能将未知写成0分。

首页原始HTML约176KB（解压保存长度），76个modulepreload、8样式表仅是waterfall/coverage复核线索；不证明这些资源都阻塞渲染。手机主CTA可见，但提示词输入未进入首屏，应减少次级内容、检查CTA定位及软键盘焦点。

首页18个SSR img有尺寸，11张内容图均有描述性alt/WebP/lazy/srcset；7个空alt有装饰或相邻文本语境。未做全站媒体下载测量，不报告全站图片流量总数。[性能专项](findings/performance.md)、[图片专项](findings/images.md)。

## AI搜索、品牌与外部权威

OAI-SearchBot（搜索）、ChatGPT-User（用户触发）、GPTBot（训练）分别允许公共路径，训练允许与搜索可见性不是同一概念。agent_ux_check的100/100仅表示该检查器未发现无名交互控件等问题；Lighthouse Agentic X/N因429未知。

product.md/index.md/pricing.md的审核日期仍写10月27日；应核对真实日期及原价/活动价条件。外部SubmitAndRank条目写“无订阅”，与本站订阅产品不一致，应有权限时更新。[站外条目](https://www.submitandrank.com/tools/seedream55ai)。

Common Crawl指定样本未找到域名，不等于零外链或Google未收录。没有DA/DR、引用次数或AI排名数据。Google明确AI搜索不需要特殊机器文件或专用schema，应优先提升可读内容与可信事实。[Google AI指南](https://developers.google.com/search/docs/appearance/ai-features)。

## 执行计划与边界

详见[ACTION-PLAN.md](ACTION-PLAN.md)：先做Logo、摘要、路由、内链和弹窗时机；再补比较内容、提示词分类、真实署名和案例证据；持续用GSC/CrUX与匿名漏斗验证。

本轮只新增审计文件，没有修改业务源码、数据库、价格、模型、SEO URL或部署。后续实施必须保留仓库首页边界和既有登录/支付/生成能力；不要为提高检查分数直接删页、改baseline或编造评价。

## 覆盖限制

- 可抓取不等于Google已索引；没有GSC不能确认收录、Google canonical或CTR。
- 未登录、未购买、未付费生成；不判断生成成功率及转化损失。
- 未执行全页交互/键盘合规或逐页Google Rich Results Test；JSON语法检查不是富结果认证。
- 没有实测CWV，也没有历史流量，因此不做算法更新因果归因。
- 内容和SXO是公开代表页与搜索样本评估，不是固定地区Google Top10排名矩阵。

专项报告共置于`findings/`，原始数据在`raw/`和`evidence/`。结构化评分及路线图：`audit-data.json`。方法采用用户指定seo-audit（AgriciDaniel/claude-seo 2.6.2，MIT，commit 468ed5b0d9e3249394783710e54abb02837e326b）；评分和判断由本次审计复核。
'''
(root/'FULL-AUDIT-REPORT.md').write_text(report,encoding='utf-8')
print(json.dumps(dict(score=score,weight=weight,pages=stats['crawled'],no_inlinks=len(inlinks)),ensure_ascii=False))
