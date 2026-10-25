# Seedream 5.5 API 接入位置

本次先完成品牌、文案与原创展示素材。前台不展示“等待 API 接入”公告；实际任务仍遵守服务端可用性与报价检查。

1. `src/config/creative-studio.ts` 已有独立 `seedream-5.5` / M11 条目。当前未配置端点、计费和可用操作，且禁用生产调用，不会转发到 Seedream 5.0 或其他模型。
2. 获取实际供应商 API 后，核对输入/输出 schema，再填写 endpoints、operations、maxReferences、sizes、resolutions 和对应服务端 credits。当前 sizes 仅用于准备构图，不能直接假定供应商接受同名参数。
3. 凭证通过既有后台配置服务存储；如使用新供应商，在现有 provider 层实现适配。不要把密钥放到 `VITE_` 环境变量、客户端或素材清单。
4. 完成文生图、参考图、失败退分、重复提交、任务恢复和下载验证，再启用 `productionEnabled` 与确认后的商用状态。前台、preflight 和扣分都使用同一份模型配置。
5. 检查定价和失败规则后运行 `pnpm test:creative-studio` 及相关现有测试。当前测试明确断言 5.5 未启用，需要随正式接入更新该断言。
6. 首页示例点击已经指向 5.5 创作简报；七组新展示素材是内置 image_gen 原创作品，实际 API 样片接入后另行记录，不覆盖它们的来源。原始 PNG 在 `.artifacts/seedream-brand-plan/originals/`，WebP 在 `public/images/seedream55/`，提示词见 `docs/seedream55-image-provenance.json`。

所有后续部署只使用 Seedream 独立 Worker、D1、R2 与域名。无需为这次品牌改版执行数据库迁移。
