# MCU Knowledge Base Skill 🧠⚙️

[简体中文](README.md) | **English**

An AI knowledge-base Skill built for **MCU and embedded developers**. It is not a simple cloud-drive file organizer. It turns **datasheets, reference manuals, SDKs, BSPs, C/C++ headers and sources, examples, schematics, application notes, FAQs, and engineering notes** into an AI-searchable engineering knowledge base with traceable evidence.

Quark Cloud Drive is currently supported as the storage backend. This open-source repository contains only the MCU knowledge-base logic and does **not** redistribute the official Quark CLI.

## What developers do

Give files to the AI, for example:

```text
STM32F407_Reference_Manual.pdf
AC6966B_SDK.zip
stm32f4xx_hal_uart.c
FreeRTOS_Developer_Guide.pdf
board_schematic.pdf
BLE_demo_project.zip
```

The Skill then performs:

```text
Document recognition
  ↓
Knowledge-scope classification
  ↓
Vendor / family / exact MCU / SDK-version detection
  ↓
GPIO / UART / BLE / LCD / Flash ... module extraction
  ↓
API / macro / struct / enum / register / IRQ / config / path extraction
  ↓
Automatic storage routing
  ↓
Original file preservation
  ↓
.ai.md + .meta.json
  ↓
Document Card + Topic Cards
  ↓
AI searches indexes first, then verifies against the real SDK / official docs
```

## Classification model

The fixed knowledge-base root is:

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

> Folder names intentionally stay canonical and language-neutral from the Skill's perspective. Chinese and English queries point to the same physical knowledge base, so content is never duplicated into separate language trees.

Chip-specific material is routed by:

```text
Vendor → Family → Exact MCU → Document type
```

Examples:

```text
STM32F407
→ ST意法半导体_STM系列/STM32F4/STM32F407/

AC6966B
→ Jieli杰理/AC69xx/AC6966B/
```

## Why retrieval is fast

For every original file, the Skill creates three retrieval layers:

1. **`.ai.md`** — developer-oriented deep analysis.
2. **`.meta.json`** — structured metadata for MCU, version, APIs, macros, registers, source paths, and more.
3. **`__IDX__DOC__` / `__IDX__TOPIC__`** — small, search-friendly cards, usually only a few KB.

If a developer asks:

> How do I get RSSI while scanning BLE devices on AC6966B?

The AI first searches for a card similar to:

```text
__IDX__TOPIC__AC6966B__BLE__SCAN_RSSI__xxxx.md
```

instead of opening a hundreds-page PDF or an entire SDK. It then opens the linked `.ai.md`, and before emitting exact code it verifies the real SDK or matching official documentation.

## Quick start

### 1. Environment

- Node.js 16+
- For cloud-drive read/write: install the official Quark Cloud Drive Skill/CLI

Check the environment:

```bash
bash scripts/install.sh
```

If the Quark CLI is not in a default location:

```bash
export QUARK_DRIVE_CLI=/absolute/path/to/quark-drive.cjs
```

### 2. Initialize the knowledge-base directories

Preview only:

```bash
node scripts/mcu-kb-init.cjs --dry-run
```

Create directories on the cloud drive:

```bash
node scripts/mcu-kb-init.cjs \
  --session-input "Initialize MCU knowledge base" \
  --session-id "$(date +%s)-abc123"
```

### 3. Analyze a document or SDK

```bash
node scripts/mcu-kb-preflight.cjs --file ./AC6966B_SDK.zip > preflight.json
node scripts/mcu-kb-source-index.cjs --path ./AC6966B_SDK.zip > source-index.json
node scripts/mcu-kb-analysis-prompt.cjs --preflight preflight.json --filename "AC6966B_SDK.zip"
```

After the AI produces `analysis.json` that conforms to `references/mcu-analysis-schema.json`:

```bash
node scripts/mcu-kb-route.cjs --analysis analysis.json
node scripts/mcu-kb-sidecar.cjs \
  --file ./AC6966B_SDK.zip \
  --analysis analysis.json \
  --output-dir ./out
```

## SDK source indexing

For an SDK directory or ZIP:

```bash
node scripts/mcu-kb-source-index.cjs --path ./sdk
```

The fast static index extracts:

- MCU model clues
- GPIO/UART/BLE/LCD and other modules
- API/function names
- macros
- `struct`, `enum`, `typedef`
- IRQ handlers
- `CONFIG`, `TCFG`, and similar configuration symbols
- source paths
- example/demo paths

This index is designed for fast retrieval and does not replace a compiler or full AST. Exact signatures, conditional compilation behavior, and call relationships must be verified against the current SDK.

## Retrieval evidence priority

```text
Current SDK source
  > matching-version official documentation
  > same-family official documentation
  > engineering notes
  > other material
```

The Skill must not generate an API just because the model “remembers” it. If the knowledge base does not provide enough evidence, it should say so explicitly.

## Repository layout

```text
.
├── SKILL.md
├── README.md
├── README_EN.md
├── references/
│   ├── mcu-analysis-schema.json
│   ├── mcu-knowledge-base.md
│   ├── mcu-retrieval.md
│   └── mcu-vendor-taxonomy.json
├── scripts/
│   ├── mcu-kb-preflight.cjs
│   ├── mcu-kb-source-index.cjs
│   ├── mcu-kb-analysis-prompt.cjs
│   ├── mcu-kb-route.cjs
│   ├── mcu-kb-sidecar.cjs
│   ├── mcu-kb-query.cjs
│   ├── mcu-kb-init.cjs
│   └── quark-cli-resolver.cjs
└── tests/
```

## Supported MCU vendors / ecosystems

Current taxonomy covers ST/STM32/STM8, Jieli, Espressif, WCH, GD32, Nordic, NXP, TI, Microchip, Renesas, Infineon/Cypress, Bouffalo, Realtek, HC32, Nationstech, AT32, MM32, Silicon Labs, RP2040/RP2350, and can be extended through `references/mcu-vendor-taxonomy.json`.

## Language behavior

- Chinese user → answer and generated analysis in Chinese by default.
- English user → answer and generated analysis in English by default.
- Technical identifiers such as MCU model names, API names, macros, source paths, and register names are never translated.
- Chinese and English queries search the **same** indexes and original files.
- Retrieval cards may include bilingual aliases so either language can hit the same engineering topic.

## Third-party notice

This repository does **not** include or redistribute the official Quark `quark-drive.cjs`, credentials, cookies, tokens, or official Skill documentation. Install the official Quark Cloud Drive Skill/CLI separately when cloud-drive access is needed. This project only integrates with its local CLI interface.

## License

MIT. See [LICENSE](LICENSE).
