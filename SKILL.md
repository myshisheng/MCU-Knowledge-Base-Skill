---
name: mcu-knowledge-base-skill
version: 1.0.1
description: 面向单片机/嵌入式开发人员的双语 AI 知识库 Skill / Bilingual AI knowledge-base Skill for MCU and embedded developers. 自动识别 Datasheet、Reference Manual、SDK、BSP、C/H 源码、例程、原理图、App Note、FAQ 和开发笔记，按厂商→系列→型号→资料类型归档，并生成 AI Markdown、结构化 Metadata、文档卡和主题卡。
metadata:
  openclaw:
    emoji: "🧠"
    requires:
      bins: ["node"]
---

# MCU Knowledge Base Skill

## 语言规则 / Language Rules

1. 自动跟随用户当前语言：中文用户默认中文；English user defaults to English.
2. 用户明确指定语言时，以用户指定为准。
3. 芯片型号、API、宏、寄存器、函数签名、源码路径、文件名等技术标识保持原文，禁止翻译或改写。
4. 中英文必须检索同一套知识库，不得创建重复的中文/英文知识库目录树。
5. 生成 `keywords`、`retrieval_queries` 和 Topic Card 时，在不降低准确性的前提下补充常用中英文别名，例如 `低功耗/low power`、`信号强度/RSSI`、`串口/UART`。
6. `.ai.md` 的自然语言采用用户语言；`.meta.json` 的结构字段名保持 Schema 规定的英文键名，值可包含中英文别名。

这是一个专门给单片机/嵌入式开发人员使用的知识库 Skill。当前存储后端使用夸克网盘官方 CLI；本项目本身不分发夸克官方 CLI。

## 必须先读

处理 MCU 知识库任务时，先读取：

- `references/mcu-knowledge-base.md`
- `references/mcu-vendor-taxonomy.json`
- `references/mcu-analysis-schema.json`
- `references/mcu-retrieval.md`

## 核心目标

用户只需要把资料交给 AI。AI 必须自动完成：

1. 判断资料是什么：Datasheet / Reference Manual / SDK / BSP / 源码 / 例程 / 原理图 / App Note / FAQ / 通用技术资料等。
2. 判断知识范围：芯片专属、系列通用、厂商通用、通用嵌入式技术。
3. 识别厂商、系列、具体型号、SDK 版本、文档版本。
4. 提取开发模块：GPIO / UART / SPI / I2C / ADC / PWM / TIMER / USB / CAN / BLE / Bluetooth / Wi-Fi / LCD / Flash / Audio / LowPower / RTOS 等。
5. 提取可验证的 API、宏、结构体、枚举、寄存器、配置项、中断、源码路径、例程路径、PDF 页码。
6. 自动决定网盘保存位置。
7. 原文件永久保留，不覆盖。
8. 生成 `.ai.md`、`.meta.json`、`__IDX__DOC__*.md`、`__IDX__TOPIC__*.md`。
9. 后续嵌入式开发问答先查索引，再读分析文件，最终按需要核验原始官方资料/当前 SDK。

## 固定知识库根目录

`夸克网盘/单片机知识库/`

芯片专属资料使用：

`厂商 → 系列 → 具体型号 → 资料类型`

例如：

- STM32F407 → `ST意法半导体_STM系列/STM32F4/STM32F407/...`
- AC6966B → `Jieli杰理/AC69xx/AC6966B/...`

STM32/STM8 必须统一归到 ST；杰理所有系列必须统一归到 Jieli杰理。不能可靠识别的资料进入 `99-无法识别_待确认/`，禁止猜型号。

## 自动入库流程

当用户说“加入单片机知识库”“分析这些芯片资料并保存”“把 SDK 入库”等时，禁止直接上传。必须执行：

### A. 本地预检

```bash
node scripts/mcu-kb-preflight.cjs --file <path>
```

SDK 目录或 ZIP 再执行：

```bash
node scripts/mcu-kb-source-index.cjs --path <sdk-dir-or-zip>
```

### B. AI 深度分析

使用：

```bash
node scripts/mcu-kb-analysis-prompt.cjs --preflight <preflight.json> --filename "<filename>"
```

AI 阅读文件正文/源码后，只输出符合 `references/mcu-analysis-schema.json` 的 JSON。文件名只作为线索，正文和当前 SDK 优先。

### C. 自动路由

```bash
node scripts/mcu-kb-route.cjs --analysis <analysis.json>
```

路由结果决定原件和索引的最终位置。低置信度不允许强行归类。

### D. 生成 AI Sidecar 与索引

```bash
node scripts/mcu-kb-sidecar.cjs --file <original> --analysis <analysis.json> --output-dir <dir>
```

必须保留原件并生成：

- `.ai.md`：面向嵌入式开发的完整分析
- `.meta.json`：机器可读元数据
- `__IDX__DOC__*.md`：文档快速卡片
- `__IDX__TOPIC__*.md`：GPIO/BLE/UART/LCD/Flash 等主题卡片

### E. 上传到夸克

使用官方 Quark Cloud Drive Skill/CLI 完成建目录、上传、搜索、读取。优先通过 `QUARK_DRIVE_CLI` 指定 CLI 路径。

本项目不内置第三方认证信息，也禁止记录账号 cookie/token 到 Git 仓库。

## 嵌入式开发检索

当用户要求“根据知识库写代码”“查某芯片 API/寄存器/例程”时，不属于普通找文件。执行 `references/mcu-retrieval.md`：

1. 根据型号 + 模块 + 问题生成确定性检索词：

```bash
node scripts/mcu-kb-query.cjs --model AC6966B --module BLE --query "扫描 RSSI"
```

2. 先搜索 `__IDX__TOPIC__` / `__IDX__DOC__` 小型卡片。
3. 命中后读取对应 `.ai.md`。
4. 要生成精确代码/配置时，再核验当前 SDK 源码或对应版本官方文档。
5. 证据优先级：**当前 SDK 源码 > 对应版本官方文档 > 同系列官方资料 > 开发笔记 > 其他资料**。
6. 知识库证据不足时明确说明，禁止编造 API、寄存器、函数签名和配置项。

## 环境检查

```bash
bash scripts/install.sh
```

只做安全检查，不下载、不覆盖 Skill 文件。
