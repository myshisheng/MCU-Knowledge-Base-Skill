#!/usr/bin/env node
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

function candidates() {
  const home = os.homedir(); const here = path.resolve(__dirname, '..');
  return [process.env.QUARK_DRIVE_CLI,path.join(here, 'vendor', 'quark-drive.cjs'),path.join(here, '..', 'quarkclouddrive', 'scripts', 'quark-drive.cjs'),path.join(home, '.openclaw', 'skills', 'quarkclouddrive', 'scripts', 'quark-drive.cjs'),path.join(home, '.openclaw', 'skills', 'quarkclouddrive-1.0.11', 'scripts', 'quark-drive.cjs')].filter(Boolean);
}
function resolveQuarkCli() { for (const p of candidates()) { try { const abs = path.resolve(p); if (fs.statSync(abs).isFile()) return abs; } catch (_) {} } return null; }
if (require.main === module) { const found = resolveQuarkCli(); if (!found) { console.error('未找到夸克网盘官方 CLI。请先安装官方 Quark Cloud Drive Skill，或设置 QUARK_DRIVE_CLI=/absolute/path/quark-drive.cjs'); process.exit(2); } process.stdout.write(found + '\n'); }
module.exports = { resolveQuarkCli, candidates };
