# MCU 知识库快速检索协议

该协议用于“根据知识库写代码 / 查芯片资料 / 查 SDK API / 查寄存器 / 查例程”。目标是先命中小索引，再读取真实原件，不让 AI 对整个网盘做盲搜。

## 一、知识分层

每份资料入库后形成：

1. **Original 原件**：PDF / SDK ZIP / C/H / 原理图 / 工程文件，作为最终事实来源。
2. **AI Sidecar**：`__AI__<docid>__<chip>__<type>.ai.md`，保存完整开发者摘要、API、寄存器、版本、源码路径等。
3. **Document Card**：`__IDX__DOC__<vendor>__<series>__<chip>__<type>__<docid>.md`，用于快速定位整份资料。
4. **Topic Card**：`__IDX__TOPIC__<chip>__<module>__<topic>__<docid>.md`，用于 GPIO/UART/BLE/LCD/Flash 等具体问题快速命中。
5. **Metadata**：`.meta.json`，供 Agent 做精确过滤、版本比较和去重。

原件只保存一份，索引卡片可以有多张，但都很小。

## 二、为什么 Topic Card 很重要

工程师通常会问 AC6966B RSSI、STM32F407 UART DMA、STM32H743 LTDC 双缓冲、ESP32-S3 USB CDC 等具体任务。因此索引必须按“芯片 + 模块 + 任务/概念 + 精确标识符”组织，而不能只按文档名组织。每份资料最多生成 12 张高价值主题卡。

## 三、检索词规范

Topic Card 和 Document Card 同时保存厂商中英文名、系列/完整型号、型号别名、SDK/文档版本、模块中英文名、API/宏/struct/enum/IRQ/寄存器、常见问题表述、文件/源码路径和页码/章节。

## 四、AI 查询流程

1. 解析用户问题，提取 chip/model、series、sdk_version、module、task/concept、exact_symbol。
2. 先搜索索引卡，不先搜大原件。顺序：精确 API/宏/寄存器/路径 → 具体型号+模块+任务 → 型号+任务别名/英文名 → 系列+模块+任务。允许最多 3 次确定性扩展检索，禁止无限改词。
3. 命中后按 `Topic Card → Document Card/.ai.md → 原始官方文档或当前 SDK 源码` 读取。
4. 写代码前必须核验至少一个真实来源：当前 SDK 头文件/源码，或对应版本官方 Reference Manual/Datasheet/App Note。
5. 多版本优先：用户当前SDK版本 > 同型号同版本官方资料 > 同型号其他版本 > 同系列资料 > 社区/个人笔记。不同版本 API 不得混用。
6. 证据不足时说明缺少当前 SDK、API 实现或型号兼容性证据，禁止虚构 API/宏/寄存器地址/路径。

## 五、索引卡命名

```text
__IDX__DOC__Jieli__AC69xx__AC6966B__sdk__573314ce3cef.md
__IDX__TOPIC__AC6966B__BLE__RSSI_SCAN__573314ce3cef.md
```

共享资料的原件只存系列公共目录；Topic Card 可带全部型号关键词，必要时为主要型号生成卡片，但不要复制原始大文件。

## 六、来源可信度

同等相关时优先 vendor_sdk、official_manual/official_datasheet、official_example/vendor_appnote、personal_note、community、unknown。寄存器事实通常 Reference Manual 更权威；API 是否存在通常当前 SDK 源码/头文件更权威。
