#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(dirname "$SCRIPT_DIR")"

if ! command -v node >/dev/null 2>&1; then echo "[error] Node.js 未安装；需要 Node.js 16+" >&2; exit 1; fi
MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$MAJOR" -lt 16 ]; then echo "[error] Node.js 版本过低：$(node -v)，需要 16+" >&2; exit 1; fi

echo "[ok] Node.js: $(node -v)"
if CLI="$(node "$ROOT/scripts/quark-cli-resolver.cjs" 2>/dev/null)"; then echo "[ok] Quark CLI: $CLI"; else echo "[warn] 未找到 Quark CLI。离线分析/路由/索引功能仍可使用；网盘读写前请安装官方 Quark Cloud Drive Skill 或设置 QUARK_DRIVE_CLI。"; fi
echo "[ok] MCU Knowledge Base Skill 环境检查完成"
