# Contributing

欢迎提交 PR 扩展新的 MCU 厂商、芯片系列、文档类型和索引规则。

## 推荐改动范围

- `references/mcu-vendor-taxonomy.json`：增加厂商/系列识别规则
- `scripts/mcu-kb-preflight.cjs`：增加型号/模块预检规则
- `references/mcu-analysis-schema.json`：扩展结构化知识字段（尽量保持向后兼容）
- `scripts/mcu-kb-source-index.cjs`：增强 SDK 源码静态索引
- `references/mcu-retrieval.md`：改善嵌入式 RAG 检索策略

## 提交前

```bash
npm test
```

不要提交：

- 网盘账号、Cookie、Token
- 私有 SDK、受 NDA 限制的芯片资料
- 未获许可重新分发的第三方 CLI/文档
