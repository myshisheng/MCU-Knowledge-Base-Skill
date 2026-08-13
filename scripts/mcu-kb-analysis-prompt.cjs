#!/usr/bin/env node
'use strict';
const fs=require('fs');
function arg(name){const i=process.argv.indexOf(name);return i>=0?process.argv[i+1]:'';}
const preflightPath=arg('--preflight'); const filename=arg('--filename');
let preflight={}; if(preflightPath){try{preflight=JSON.parse(fs.readFileSync(preflightPath,'utf8'));}catch(e){console.error('Invalid --preflight JSON');process.exit(2);}}
const hint=Object.keys(preflight).length?`\n本地预检提示（只能作为线索，必须用正文复核）：\n${JSON.stringify(preflight,null,2)}\n`:'';
const prompt=`你是“单片机/嵌入式知识库自动入库分析器”。请分析当前文件${filename?`《${filename}》`:''}，目标是让后续 AI 能快速、可靠地用它进行 MCU 开发。\n\n不要只做普通摘要。你必须先回答“这是什么资料、适用于谁、应该怎么保存”，再提取可用于检索和写代码的知识。\n${hint}\n只输出一个 JSON 对象，不要代码围栏，不要解释文字。JSON 字段严格符合 references/mcu-analysis-schema.json。\n\n判断规则：\n1. 正文/源码/SDK目录树 > 版本页 > 文件名。不得仅凭文件名猜芯片。\n2. 判断 artifact_kind 和 knowledge_scope。FreeRTOS/LVGL/Modbus 等若核心内容不依赖具体芯片，应标为 generic_technology，不要因为示例里出现某型号就强行绑定。\n3. 提取 vendor/series/models/primary_model；不确定就留空或 unknown。\n4. 提取 document_type、authority、sdk_version、document_version。\n5. modules/concepts/use_cases 要面向嵌入式工程师真实问题，例如 GPIO中断、UART DMA、BLE扫描、RSSI、低功耗唤醒、LCD刷新。\n6. api_symbols/macros/registers/config_symbols/interrupts/source_paths/example_paths/source_pages 只能填资料里确实存在或能可靠定位的内容；禁止编造。\n7. warnings 重点记录版本差异、芯片限制、配置前置条件、容易踩坑的地方。\n8. search_terms 同时覆盖中文/英文/缩写/型号/API；retrieval_queries 写工程师可能直接问的问题。\n9. topics 最多12个，只保留真正高价值、可独立检索的主题。每个 topic 应尽量包含 module、keywords、实际 API/寄存器/源码路径/页码和一句用途摘要。\n10. confidence < 0.60 或厂商/型号有冲突时 needs_review=true。\n\n最终 JSON 必须可被脚本直接解析。`;
process.stdout.write(prompt+'\n');
