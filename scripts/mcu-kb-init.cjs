#!/usr/bin/env node
'use strict';

const { spawnSync } = require('child_process');
const { resolveQuarkCli } = require('./quark-cli-resolver.cjs');

function arg(name) { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined; }

const dryRun = process.argv.includes('--dry-run');
const sessionInput = arg('--session-input') || '初始化单片机知识库';
const sessionId = arg('--session-id') || `${Math.floor(Date.now()/1000)}-${Math.random().toString(36).slice(2,8).padEnd(6,'0')}`;

const dirs = [
  '单片机知识库','单片机知识库/00-待处理','单片机知识库/01-芯片厂商/ST意法半导体_STM系列','单片机知识库/01-芯片厂商/Jieli杰理','单片机知识库/01-芯片厂商/Espressif乐鑫','单片机知识库/01-芯片厂商/WCH沁恒','单片机知识库/01-芯片厂商/GigaDevice兆易创新_GD32','单片机知识库/01-芯片厂商/Nordic_nRF','单片机知识库/01-芯片厂商/NXP恩智浦','单片机知识库/01-芯片厂商/TI德州仪器','单片机知识库/01-芯片厂商/Microchip微芯','单片机知识库/01-芯片厂商/Renesas瑞萨','单片机知识库/01-芯片厂商/Infineon英飞凌_Cypress','单片机知识库/01-芯片厂商/Bouffalo博流','单片机知识库/01-芯片厂商/Realtek瑞昱','单片机知识库/01-芯片厂商/HDSC华大_HC32','单片机知识库/01-芯片厂商/Nationstech国民技术','单片机知识库/01-芯片厂商/Artery雅特力_AT32','单片机知识库/01-芯片厂商/MindMotion灵动_MM32','单片机知识库/01-芯片厂商/SiliconLabs芯科','单片机知识库/01-芯片厂商/RaspberryPi_RP系列','单片机知识库/01-芯片厂商/其他厂商','单片机知识库/02-通用技术/RTOS','单片机知识库/02-通用技术/通信协议','单片机知识库/02-通用技术/总线与外设','单片机知识库/02-通用技术/调试与工具链','单片机知识库/02-通用技术/Bootloader_OTA','单片机知识库/02-通用技术/图形与GUI','单片机知识库/02-通用技术/算法与通用组件','单片机知识库/03-开发板与模组','单片机知识库/04-项目模板与代码片段','单片机知识库/05-跨芯片踩坑与问题记录','单片机知识库/_AI索引/文档卡片','单片机知识库/_AI索引/主题卡片','单片机知识库/_AI索引/SDK索引','单片机知识库/_AI索引/型号索引','单片机知识库/_AI索引/分类规则','单片机知识库/99-无法识别_待确认'
];

if (dryRun) { process.stdout.write(JSON.stringify({ session_id: sessionId, directories: dirs }, null, 2) + '\n'); process.exit(0); }

const cli = resolveQuarkCli();
if (!cli) { console.error('未找到夸克网盘官方 CLI。请安装官方 Quark Cloud Drive Skill，或设置 QUARK_DRIVE_CLI。'); process.exit(2); }

let failed = false;
for (const dir of dirs) {
  const args = [cli, 'create-folder', '--dir-path', dir, '--parent-fid', '0', '--session-input', sessionInput, '--session-id', sessionId];
  const r = spawnSync(process.execPath, args, { encoding: 'utf8' });
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  if (r.status !== 0) { failed = true; process.stderr.write(`[mcu-kb-init] 创建失败: ${dir}\n`); }
}
process.exit(failed ? 1 : 0);
