# Seedream 5.5 独立生产发布准备

2026-10-25，当前发布源码 `ec9ca9a`。本轮请求：部署上线。

## 已核实的目标

- Cloudflare account：`6fb67fbbcc77120784b0fdd0cc09d148`，Wrangler OAuth已授权。
- Worker：`seedream55ai-com`，已存在，仅ASSETS绑定。
- 域名：`seedream55ai.com`，zone active，已绑定该Worker，有独立证书。
- 可回退的现有版本：`c57130f7-6a03-47eb-bbfb-be96b2a38b40`（2026-10-24）。
- 新建独立R2：`seedream55ai-uploads`，已成功创建。
- 独立D1：`seedream55ai-db`，`ba2b4deb-0d46-468a-b9e9-287872b387de`（APAC）。首次创建因配额已满失败；用户清理配额后创建成功。
- 没有操作Nano Banana Worker、域名、D1或上传桶。

## 数据库初始化审查

目标仅是Seedream独立空库，不导入原站用户、订单、支付设置、密钥或本地QA账户。

迁移文件：[0000_ambiguous_rattler.sql](../drizzle/d1/0000_ambiguous_rattler.sql)。29张表，SQLite内存数据库完整执行成功；未发现DROP TABLE、DROP COLUMN、DELETE FROM或TRUNCATE语句。`pnpm db:generate:d1`确认源码与迁移一致，无新增schema变更。

SHA-256：`054b0059e58b2a6a314b9d3287e19fd33c8ab804c273bd6b5b3973ccc010cd27`。

用户提供的AGENTS.md要求：“For production deployments, always use db:generate + db:migrate and ask the user to review the migration before applying.” 因此先提交可审查SQL与本记录，远程应用等待该项审查确认。

后续确认：用户明确批准“仅初始化 Seedream 独立空库”。已在该D1应用1项迁移、93条命令；初始化4个默认角色、30项权限，未创建管理员或导入用户。复核user=0、order=0。独立AUTH_SECRET/CONFIG_ENCRYPTION_KEY已上传；值不在日志或Git中。

## 发布内容与限制

首页、品牌、1488项灵感目录及现有业务模块整体发布。首页的预览价格购买按钮继续禁用；未配置独立支付/AI凭据时服务端继续拒绝相关调用，不把发布网站写成已完成真实收费或5.5生成验收。

发布路径仍为项目cf:build/cf:deploy及Seedream隔离门禁；完整产物身份、独立DB/R2、生产URL与runtime secrets就绪前不发布。原始凭据与云端完整元数据仅保存在gitignore的本地准备目录，不写入本记录。
