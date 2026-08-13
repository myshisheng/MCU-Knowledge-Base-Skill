# MCU Knowledge Base Skill 🧠⚙️

**简体中文** | [English](README_EN.md)

面向 **单片机 / 嵌入式开发人员** 的 AI 知识库 Skill。它不是“把 PDF 扔进网盘”的分类器，而是把 **Datasheet + Reference Manual + SDK + BSP + C/H 源码 + 例程 + 原理图 + App Note + FAQ + 开发笔记** 自动变成 AI 能快速检索、能回到原始证据核验的工程知识库。

当前提供 **夸克网盘存储适配**；开源仓库只包含 MCU 知识库逻辑，不分发夸克官方 CLI。

## 核心能力

- 自动识别资料类型、芯片厂商、系列、具体型号和 SDK/文档版本
- STM32/STM8 统一归入 ST；杰理系列统一归入 Jieli；其他厂商按统一 Taxonomy 分类
- 自动提取 GPIO/UART/SPI/I2C/ADC/PWM/BLE/LCD/Flash/RTOS 等开发模块
- 自动提取 API、宏、struct、enum、寄存器、IRQ、配置项、源码路径和例程路径
- 原文件永久保留，同时生成 `.ai.md`、`.meta.json`、Document Card 和 Topic Card
- AI 写代码时优先查当前 SDK 和对应版本官方资料，减少“编造 API”
- 中英文自动切换；中文和 English 查询共用同一套知识库和索引

## 自动入库流程

```text
资料识别
  ↓
知识范围判断
  ↓
厂商 / 系列 / 型号 / SDK版本识别
  ↓
GPIO/UART/BLE/LCD/Flash... 模块提取
  ↓
API / 宏 / struct / enum / 寄存器 / IRQ / 配置项 / 路径提取
  ↓
自动归档 + 保留原文件
  ↓
.ai.md + .meta.json
  ↓
Document Card + Topic Cards
  ↓
AI 写代码时先查索引，再核验真实 SDK / 官方资料
```

## 分类方式

固定根目录：

```text
单片机知识库/
├── 00-待处理/
├── 01-芯片厂商/
│   ├── ST意法半导体_STM系列/
│   ├── Jieli杰理/
│   ├── Espressif乐鑫/
│   ├── WCH沁恒/
│   ├── GigaDevice兆易创新_GD32/
│   ├── Nordic_nRF/
│   └── ...
├── 02-通用技术/
├── 03-开发板与模组/
├── 04-项目模板与代码片段/
├── 05-跨芯片踩坑与问题记录/
├── _AI索引/
└── 99-无法识别_待确认/
```

芯片专属资料继续按：

```text
厂商 → 系列 → 具体型号 → 资料类型
```

例如：

```text
STM32F407
→ ST意法半导体_STM系列/STM32F4/STM32F407/

AC6966B
→ Jieli杰理/AC69xx/AC6966B/
```

## 为什么 AI 找资料会更快

每个原件除了保留原文件，还生成三层知识：

1. **`.ai.md`**：开发者视角的完整分析。
2. **`.meta.json`**：型号、版本、API、宏、寄存器、源码路径等结构化元数据。
3. **`__IDX__DOC__` / `__IDX__TOPIC__`**：几 KB 级快速搜索卡片。

例如问 `AC6966B BLE 扫描怎么获取 RSSI？`，AI 优先命中 `__IDX__TOPIC__AC6966B__BLE__SCAN_RSSI__xxxx.md`，再读取分析文件和真实 SDK/官方文档核验。

## 快速开始

```bash
bash scripts/install.sh
node scripts/mcu-kb-init.cjs --dry-run
```

如果夸克 CLI 不在默认路径：

```bash
export QUARK_DRIVE_CLI=/absolute/path/to/quark-drive.cjs
```

分析资料：

```bash
node scripts/mcu-kb-preflight.cjs --file ./AC6966B_SDK.zip > preflight.json
node scripts/mcu-kb-source-index.cjs --path ./AC6966B_SDK.zip > source-index.json
node scripts/mcu-kb-analysis-prompt.cjs --preflight preflight.json --filename "AC6966B_SDK.zip"
```

## AI 检索原则

```text
当前 SDK 源码
  > 对应版本官方文档
  > 同系列官方资料
  > 开发笔记
  > 其他资料
```

**禁止因为模型“记得”某个 API 就直接生成。** 知识库没有足够证据时，应明确告诉开发者。

## 语言与中英文切换

- 中文用户：默认用中文回答并生成分析内容。
- English users: automatically use English responses and analysis.
- 芯片型号、API、宏、寄存器、源码路径等技术标识保持原文。
- 中英文查询共用**同一个知识库、同一份索引和同一份原文件**。
- Topic Card 可保存中英文别名，例如 `RSSI / 信号强度`、`low power / 低功耗`。

## 第三方说明

本仓库 **不包含、不重新分发** 夸克网盘官方 `quark-drive.cjs`、登录凭据或官方 Skill 文档。需要网盘能力时，请用户自行安装官方 Quark Cloud Drive Skill/CLI；本项目只调用其本地 CLI 接口。

## License

MIT，详见 [LICENSE](LICENSE)。
