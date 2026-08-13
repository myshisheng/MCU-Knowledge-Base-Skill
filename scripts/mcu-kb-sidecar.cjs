#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

function arg(name) { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined; }
function sanitize(v, fallback = 'unknown', max=80) { const s = String(v ?? fallback).trim() || fallback; return s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/\s+/g, '_').slice(0, max); }
function sha256(file) { const h = crypto.createHash('sha256'); const fd = fs.openSync(file, 'r'); const buf = Buffer.allocUnsafe(1024 * 1024); let n; try { while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) h.update(buf.subarray(0, n)); } finally { fs.closeSync(fd); } return h.digest('hex'); }
function list(v) { if (!v) return []; return Array.isArray(v) ? v.filter(Boolean).map(String) : [String(v)]; }
function uniq(v) { return [...new Set(list(v).map(x=>x.trim()).filter(Boolean))]; }
function bullets(arr) { const a = uniq(arr); return a.length ? a.map(x => `- ${x}`).join('\n') : '- 未提取'; }
function slugTopic(t, i) { return sanitize(t.topic || t.title || `${t.module || 'TOPIC'}_${i+1}`, `TOPIC_${i+1}`, 55); }
function authorityRank(a) { const m={vendor_sdk:100,official_manual:95,official_datasheet:90,official_example:85,vendor_appnote:82,personal_note:55,community:45,unknown:20}; return m[String(a||'unknown')] ?? 20; }

const file = arg('--file'); const analysisFile = arg('--analysis'); const outDir = arg('--output-dir') || process.cwd();
if (!file || !analysisFile) { console.error('Usage: node scripts/mcu-kb-sidecar.cjs --file <original> --analysis <analysis.json> [--output-dir <dir>]'); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });
const a = JSON.parse(fs.readFileSync(analysisFile, 'utf8')); const st = fs.statSync(file); const hash = sha256(file); const docid = hash.slice(0, 12);
const chip = sanitize(a.primary_model || list(a.models)[0] || a.series || a.vendor || 'MCU'); const dtype = sanitize(a.document_type || 'other');
const prefix = `__AI__${docid}__${chip}__${dtype}`;
let route = null;
try { route = JSON.parse(execFileSync(process.execPath, [path.join(__dirname, 'mcu-kb-route.cjs'), '--analysis', analysisFile], { encoding: 'utf8' })); } catch (_) {}

const meta = {
  schema_version: '1.1', document_id: `mcu_${docid}`, original_file: path.basename(file), sha256: hash, file_size: st.size,
  file_mtime: new Date(st.mtimeMs).toISOString(), ingested_at: new Date().toISOString(),
  artifact_kind: a.artifact_kind || 'unknown', knowledge_scope: a.knowledge_scope || route?.knowledge_scope || 'unknown', generic_category: a.generic_category || null, board_name: a.board_name || null, project_name: a.project_name || null, authority: a.authority || 'unknown', authority_rank: authorityRank(a.authority),
  vendor_key: a.vendor_key || route?.vendor_key || null, vendor: a.vendor || a.vendor_name || route?.vendor_folder || null,
  series: a.series || route?.series || null, models: uniq(a.models), primary_model: a.primary_model || route?.primary_model || null,
  document_type: a.document_type || 'other', sdk_version: a.sdk_version || null, document_version: a.document_version || null,
  language: a.language || 'unknown', modules: uniq(a.modules), concepts: uniq(a.concepts), use_cases: uniq(a.use_cases),
  keywords: uniq(a.keywords), aliases: uniq(a.aliases), search_terms: uniq(a.search_terms), retrieval_queries: uniq(a.retrieval_queries),
  api_symbols: uniq(a.api_symbols || a.key_api), macros: uniq(a.macros), registers: uniq(a.registers), config_symbols: uniq(a.config_symbols),
  interrupts: uniq(a.interrupts), source_paths: uniq(a.source_paths), example_paths: uniq(a.example_paths), warnings: uniq(a.warnings), source_pages: uniq(a.source_pages),
  topics: Array.isArray(a.topics) ? a.topics.slice(0,12) : [], summary: a.summary || '',
  confidence: Number(a.confidence ?? route?.confidence ?? 0.5), needs_review: Boolean(a.needs_review ?? route?.needs_review),
  target_path: route?.target_path || a.target_path || null, card_path: route?.card_path || null, source_fid: a.source_fid || null
};

const md = `# ${a.title || path.basename(file)}\n\n` +
`> MCU AI 入库分析。原件：\`${path.basename(file)}\`  \n> Document ID：\`${meta.document_id}\`  \n> SHA-256：\`${hash}\`\n\n` +
`## 资料身份\n\n- 资料形态：${meta.artifact_kind}\n- 知识范围：${meta.knowledge_scope}\n- 通用分类：${meta.generic_category || '不适用'}\n- 来源可信类型：${meta.authority}\n- 厂商：${meta.vendor || '未确认'}\n- 系列：${meta.series || '未确认'}\n- 主要型号：${meta.primary_model || '未确认'}\n- 适用型号：${meta.models.join('、') || '系列通用/未确认'}\n- 资料类型：${meta.document_type}\n- SDK 版本：${meta.sdk_version || '未提取'}\n- 文档版本：${meta.document_version || '未提取'}\n- 分类置信度：${meta.confidence}\n- 需要人工复核：${meta.needs_review ? '是' : '否'}\n\n` +
`## 这份资料能帮工程师做什么\n\n${meta.summary || '未提取'}\n\n### 典型使用场景\n\n${bullets(meta.use_cases)}\n\n` +
`## 模块与概念\n\n### 模块\n${bullets(meta.modules)}\n\n### 概念/任务\n${bullets(meta.concepts)}\n\n` +
`## 精确开发标识符\n\n### API / struct / enum\n${bullets(meta.api_symbols)}\n\n### 宏\n${bullets(meta.macros)}\n\n### 寄存器\n${bullets(meta.registers)}\n\n### 配置项\n${bullets(meta.config_symbols)}\n\n### 中断/IRQ\n${bullets(meta.interrupts)}\n\n` +
`## SDK / 示例路径\n\n### 源码路径\n${bullets(meta.source_paths)}\n\n### 示例路径\n${bullets(meta.example_paths)}\n\n` +
`## 版本差异 / 限制 / 踩坑\n\n${bullets(meta.warnings)}\n\n` +
`## 快速检索词\n\n### 关键词\n${bullets(meta.keywords)}\n\n### 别名/缩写\n${bullets(meta.aliases)}\n\n### 搜索词\n${bullets(meta.search_terms)}\n\n### 工程师常见问法\n${bullets(meta.retrieval_queries)}\n\n` +
`## 原文定位\n\n${bullets(meta.source_pages)}\n\n` +
`## 主题索引\n\n${meta.topics.length ? meta.topics.map((t,i)=>`- ${t.title || t.topic || `Topic ${i+1}`}（${t.module || '未分类'}）：${t.summary || ''}`).join('\n') : '- 未生成独立主题'}\n`;

const vendorSlug=sanitize(meta.vendor_key || meta.vendor || 'vendor'); const seriesSlug=sanitize(meta.series || 'general');
const docCardName=`__IDX__DOC__${vendorSlug}__${seriesSlug}__${chip}__${dtype}__${docid}.md`;
const allSearch=uniq([meta.vendor,meta.vendor_key,meta.series,meta.primary_model,...meta.models,...meta.modules,...meta.concepts,...meta.keywords,...meta.aliases,...meta.search_terms,...meta.api_symbols,...meta.macros,...meta.registers,...meta.config_symbols,...meta.interrupts]);
const card = `# MCU 文档快速索引 ${meta.document_id}\n\n` +
`检索标签：${allSearch.join(' | ')}\n\n` +
`- 原文件：${meta.original_file}\n- Document ID：${meta.document_id}\n- 厂商：${meta.vendor || '未确认'}\n- 系列：${meta.series || '未确认'}\n- 型号：${meta.primary_model || meta.models.join('、') || '未确认'}\n- 类型：${meta.document_type}\n- 来源：${meta.authority}\n- SDK：${meta.sdk_version || '未提取'}\n- 模块：${meta.modules.join('、') || '未提取'}\n- 概念：${meta.concepts.join('、') || '未提取'}\n- API/宏/寄存器：${uniq([...meta.api_symbols,...meta.macros,...meta.registers]).slice(0,40).join('、') || '未提取'}\n- 原件归档路径：${meta.target_path || '待写入'}\n- Source FID：${meta.source_fid || '待写入'}\n\n` + `${meta.summary || ''}\n\n` +
`## 可能的查询\n${bullets(meta.retrieval_queries)}\n`;

const metaPath=path.join(outDir,`${prefix}.meta.json`), mdPath=path.join(outDir,`${prefix}.ai.md`), cardPath=path.join(outDir,docCardName);
fs.writeFileSync(metaPath, JSON.stringify(meta,null,2)+'\n','utf8'); fs.writeFileSync(mdPath,md,'utf8'); fs.writeFileSync(cardPath,card,'utf8');

const topicFiles=[];
for (let i=0;i<meta.topics.length;i++) {
  const t=meta.topics[i] || {}; const module=sanitize(t.module || 'GENERAL', 'GENERAL', 30); const topic=slugTopic(t,i);
  const topicName=`__IDX__TOPIC__${chip}__${module}__${topic}__${docid}.md`;
  const topicPath=path.join(outDir,topicName);
  const tokens=uniq([meta.vendor,meta.series,meta.primary_model,...meta.models,t.module,t.topic,t.title,...list(t.keywords),...list(t.api_symbols),...list(t.registers),...list(t.source_paths),...meta.aliases]);
  const body=`# ${t.title || t.topic || topic}\n\n`+
  `检索标签：${tokens.join(' | ')}\n\n`+
  `- Document ID：${meta.document_id}\n- 原文件：${meta.original_file}\n- 芯片：${meta.primary_model || meta.series || '未确认'}\n- SDK：${meta.sdk_version || '未提取'}\n- 模块：${t.module || '未分类'}\n- 主题：${t.topic || t.title || topic}\n- 来源：${meta.authority}\n- Source FID：${meta.source_fid || '待写入'}\n\n`+
  `## 用途\n\n${t.summary || '未提取'}\n\n## 关键词\n${bullets(t.keywords)}\n\n## API / 宏 / 结构体\n${bullets(t.api_symbols)}\n\n## 寄存器\n${bullets(t.registers)}\n\n## 源码路径\n${bullets(t.source_paths)}\n\n## 原文位置\n${bullets(t.source_pages)}\n\n`+
  `> 需要生成代码或给出精确配置时，继续读取 ${meta.document_id} 对应 .ai.md，并核验原件/当前 SDK。\n`;
  fs.writeFileSync(topicPath,body,'utf8'); topicFiles.push(topicPath);
}

process.stdout.write(JSON.stringify({code:0, document_id:meta.document_id, sha256:hash,
  files:{ai_markdown:mdPath, metadata:metaPath, document_card:cardPath, topic_cards:topicFiles},
  destinations:{original:route?.target_path||null, ai_markdown:route?.target_path||null, metadata:route?.target_path||null, document_card:route?.card_path||null, topic_cards:route?.topic_card_path||null}, route},null,2)+'\n');
