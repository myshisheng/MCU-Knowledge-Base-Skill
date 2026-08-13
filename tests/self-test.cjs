#!/usr/bin/env node
'use strict';
const fs = require('fs'); const os = require('os'); const path = require('path'); const { spawnSync } = require('child_process'); const root = path.resolve(__dirname, '..');
function run(script, args=[]) { const r = spawnSync(process.execPath, [path.join(root, 'scripts', script), ...args], {encoding:'utf8'}); if (r.status !== 0) throw new Error(`${script} failed:\n${r.stderr}\n${r.stdout}`); return r.stdout.trim(); }
function assert(cond, msg) { if (!cond) throw new Error(msg); }
const init = JSON.parse(run('mcu-kb-init.cjs', ['--dry-run']));
assert(init.directories.includes('单片机知识库/01-芯片厂商/ST意法半导体_STM系列'), 'STM root missing');
assert(init.directories.includes('单片机知识库/01-芯片厂商/Jieli杰理'), 'Jieli root missing');
const stm = JSON.parse(run('mcu-kb-route.cjs', ['--analysis', path.join(__dirname,'fixtures','stm32f407-analysis.json')]));
assert(stm.target_path.includes('ST意法半导体_STM系列/STM32F4/STM32F407'), `bad STM route: ${stm.target_path}`);
const jl = JSON.parse(run('mcu-kb-route.cjs', ['--analysis', path.join(__dirname,'fixtures','ac6966b-analysis.json')]));
assert(jl.target_path.includes('Jieli杰理/AC69xx/AC6966B'), `bad Jieli route: ${jl.target_path}`);
const q = JSON.parse(run('mcu-kb-query.cjs', ['--model','AC6966B','--module','BLE','--query','扫描 RSSI']));
assert(Array.isArray(q.queries) && q.queries.length > 0 && q.queries.length <= 3, 'query generator invalid');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'mcu-kb-test-')); const src = path.join(tmp,'dummy.bin'); fs.writeFileSync(src, 'MCU KB test fixture\n');
const side = JSON.parse(run('mcu-kb-sidecar.cjs', ['--file',src,'--analysis',path.join(__dirname,'fixtures','ac6966b-analysis.json'),'--output-dir',tmp]));
assert(fs.existsSync(side.files.ai_markdown), 'ai markdown missing'); assert(fs.existsSync(side.files.metadata), 'metadata missing'); assert(fs.existsSync(side.files.document_card), 'document card missing'); assert(side.files.topic_cards.length === 1 && fs.existsSync(side.files.topic_cards[0]), 'topic card missing');
console.log('All MCU Knowledge Base Skill tests passed.');
