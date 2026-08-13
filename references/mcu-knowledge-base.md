# 单片机知识库模式（MCU Knowledge Base）

本模式是在夸克网盘官方能力之上增加的“嵌入式 AI 自动入库 + RAG 检索”工作流。目标不是把资料简单上传到网盘，而是让 AI 自动判断用户给的是什么、适用于什么芯片、该怎么保存，并在后续开发时快速定位真实 SDK/API/寄存器/例程/页码。

> 固定根目录：`夸克网盘/单片机知识库/`

## 0. 核心原则

1. **用户只负责给资料，不负责选目录。**
2. AI 必须先识别“这是什么东西”，再决定“放哪里”。
3. 物理目录按 `厂商 → 系列 → 型号 → 资料类型` 管理，但通用技术、开发板、项目模板等走独立分流。
4. 原文件永久保留；索引/摘要只是辅助，不能替代原件。
5. AI 写代码时先搜小型索引卡，再读 Sidecar，最后核验原始官方资料/当前 SDK。
6. 不能确定时宁可进入“待确认”，禁止猜芯片、猜 API、猜寄存器。

---

# 1. AI 首先要判断“用户给的是什么”

收到任意文件、文件夹、压缩包、网盘文件后，先做“资料身份识别”，至少判断：

### 资料形态 `artifact_kind`

- `chip_document`：Datasheet / Reference Manual / Errata / App Note
- `sdk_archive`：SDK/BSP/Firmware ZIP/7z/rar
- `source_code`：单个或一组 C/C++/ASM/H 文件
- `example_project`：Keil/IAR/CMake/Makefile 示例工程
- `schematic_pcb`：原理图/PCB/Gerber/硬件设计资料
- `tool`：烧录器、调试工具、IDE、脚本、工具说明
- `development_note`：FAQ、踩坑记录、个人开发笔记
- `generic_technology`：FreeRTOS、LVGL、Modbus 等不绑定具体 MCU 的通用资料
- `unknown`：暂时无法判断

### 知识范围 `knowledge_scope`

- `chip_specific`：明确绑定具体型号
- `vendor_general`：只绑定厂商/平台，不绑定具体型号
- `generic_technology`：跨芯片通用知识
- `board_module`：开发板/模组
- `project_template`：工程模板/代码片段
- `cross_chip_note`：跨芯片经验/问题记录
- `unknown`

> **注意**：不能因为一份 FreeRTOS 教程里出现了 STM32 示例，就自动把它归为 STM32 专属资料。先判断“核心内容是否依赖该芯片”。

---

# 2. 自动分析字段

最终 AI 结构化结果必须符合 `references/mcu-analysis-schema.json`，核心字段包括：

- 厂商：`vendor_key / vendor`
- 系列：`series`
- 型号：`models / primary_model`
- 资料形态：`artifact_kind`
- 知识范围：`knowledge_scope`
- 资料类型：`document_type`
- 来源权威级别：`authority`
- SDK/文档版本
- 模块：GPIO/UART/SPI/I2C/ADC/PWM/BLE/LCD/FLASH 等
- 概念/任务：蓝牙扫描、低功耗唤醒、DMA收发、LCD刷新等
- API / struct / enum
- 宏定义
- 寄存器
- 工程配置项
- 中断/IRQ
- SDK 源码路径
- 示例工程路径
- 原文页码/章节
- 版本差异/限制/踩坑
- 搜索词/别名/工程师常见问法
- 最多 12 个高价值 `topics` 主题卡
- 分类置信度

分类依据优先级：

`正文/源码 > SDK目录树 > 官方标题与版本页 > 文件名 > 压缩包名`

不能只看文件名。

---

# 3. 本地预检 + AI 深度分析

## 3.1 本地预检

对本地文件先执行：

```bash
node scripts/mcu-kb-preflight.cjs --file <文件路径>
```

预检会输出 SHA-256、文件格式/大小、可能厂商/型号/模块/资料类型、ZIP 中的 SDK 文件树样本，以及源码中的明显芯片/API关键词。预检只是 hint，最终必须由 AI 根据正文/源码复核。

## 3.2 AI 深度分析

如果是 PDF/Word/已在夸克中的文档，上传到 `00-待处理` 后对 FID 调用夸克 `summary` / `qa`。AI 必须基于正文、代码、目录树、版本信息判断，只输出符合 `references/mcu-analysis-schema.json` 的 JSON；如果资料只是通用技术，不要强行绑定 MCU；型号不确定就留空；未可靠出现的 API/寄存器/路径不要填写。

大资料建议分两步：Identity Pass 确认身份/版本/归档，Knowledge Pass 提取模块、API、寄存器、源码路径和主题卡。

---

# 4. 网盘物理目录怎么保存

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
│   ├── NXP恩智浦/
│   ├── TI德州仪器/
│   └── ...
├── 02-通用技术/
├── 03-开发板与模组/
├── 04-项目模板与代码片段/
├── 05-跨芯片踩坑与问题记录/
├── _AI索引/
│   ├── 文档卡片/
│   ├── 主题卡片/
│   ├── SDK索引/
│   ├── 型号索引/
│   └── 分类规则/
└── 99-无法识别_待确认/
```

STM32/STM8 必须统一放到 `ST意法半导体_STM系列`；杰理所有系列必须统一放到 `Jieli杰理`。每个具体型号下固定使用 Datasheet、ReferenceManual、Errata、SDK/BSP、Examples、AppNote、硬件资料、工具链、RTOS/中间件、API/头文件/寄存器、开发笔记和其他资料目录。不要按 PDF/ZIP/Word 分类。

通用 FreeRTOS → `02-通用技术/RTOS/`；Modbus/CANopen/MQTT → `02-通用技术/通信协议/`；J-Link/OpenOCD/GDB → `02-通用技术/调试与工具链/`；LVGL → `02-通用技术/图形与GUI/`；开发板/BSP → `03-开发板与模组/`；项目模板 → `04-项目模板与代码片段/`。

---

# 5. 一份资料入库后生成什么

原件旁边生成：

```text
原始文件.pdf / SDK.zip
__AI__<docid>__<chip>__<type>.ai.md
__AI__<docid>__<chip>__<type>.meta.json
```

并在 `_AI索引` 生成：

```text
__IDX__DOC__<vendor>__<series>__<chip>__<type>__<docid>.md
__IDX__TOPIC__<chip>__<module>__<topic>__<docid>.md
```

Topic Card 最多 12 张，只生成真正有开发价值的主题。这样 AI 查“AC6966B RSSI”时先命中几 KB 的小卡，而不是先读整个 SDK/PDF。

---

# 6. SDK / ZIP 特殊处理

SDK 不能只识别成“一个 ZIP”。原始 SDK 压缩包保存在 `03-SDK与BSP/`。本地 SDK 目录或 ZIP 优先执行：

```bash
node scripts/mcu-kb-source-index.cjs --path <sdk目录或sdk.zip>
```

脚本快速抽取 API 名、宏、struct/enum、配置符号、中断、模块、源码/例程路径。它是静态快速索引，最终函数签名/条件编译仍以原始源码为准。默认不要把 SDK 几千个文件全部展开上传到网盘；保留 SDK.zip + 总览 + Metadata + Topic Cards，需要源码细节时再精确读取。

---

# 7. 完整自动入库流程

1. 本地预检。
2. 上传原文件到 `00-待处理/`。
3. 对原文件进行 AI 深度分析。
4. 得到符合 schema 的分析 JSON。
5. 自动计算最终路径。
6. 按置信度决定自动归档或待确认。
7. 移动原件到最终目录。
8. 生成 `.ai.md / .meta.json / Document Card / Topic Cards`。
9. Sidecar 放原件旁边；卡片放 `_AI索引`。
10. 完成后汇总“已归档 / 待复核 / 重复文件 / 版本冲突”。

如果用户说“只建立知识库，不移动原目录”，则原文件保持原位，只创建索引并记录真实 FID/路径。

---

# 8. 去重、版本和置信度

每份文件计算 SHA-256：hash 相同不重复上传大文件；同名 hash 不同视为不同版本；SDK/官方文档版本进入 metadata；不同 SDK 的 API 不得混为一个结论。同一资料适用于多个芯片时，原件尽量只保存一份到共同父级，metadata 记录全部 models，索引卡携带多个型号关键词。

置信度：`>=0.80` 自动归档；`0.60~0.79` 厂商/系列可靠时放系列通用并 `needs_review=true`；`<0.60` 进入 `99-无法识别_待确认/`。

---

# 9. AI 写代码时怎么快速找

严格遵循 `references/mcu-retrieval.md`：识别芯片/SDK/模块/任务 → 搜索 Topic Card → 读小卡片 → 读 `.ai.md` → 精确代码/API 前读取原件或当前 SDK → 生成代码并标明依据。

```bash
node scripts/mcu-kb-query.cjs --model AC6966B --module BLE --query "扫描 RSSI"
```

写代码证据优先级：`当前SDK源码 > 对应版本官方手册 > 同型号官方资料 > 同系列官方资料 > 开发笔记/社区资料`。证据不足必须说明缺少什么，禁止虚构 API/寄存器。
