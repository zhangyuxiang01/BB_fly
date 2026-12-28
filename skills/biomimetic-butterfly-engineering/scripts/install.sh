#!/usr/bin/env bash
# 安装「仿生扑翼蝴蝶工程级 Skill」到本机 Skill 目录（默认 WorkBuddy）。
# 用法: bash scripts/install.sh [workbuddy|claude|codex|local]
set -euo pipefail

TARGET="${1:-workbuddy}"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NAME="biomimetic-butterfly-engineering"

case "$TARGET" in
  claude)    DEST="$HOME/.claude/skills/$NAME" ;;
  codex)     DEST="$HOME/.codex/skills/$NAME" ;;
  local)     DEST="$PWD/.agents/skills/$NAME" ;;
  workbuddy) DEST="$HOME/.workbuddy/skills/$NAME" ;;
  *) echo "未知目标: $TARGET (可选 workbuddy|claude|codex|local)" >&2; exit 2 ;;
esac

mkdir -p "$(dirname "$DEST")"
echo "[安装] 复制 Skill 到：$DEST"
rm -rf "$DEST"
cp -R "$SRC" "$DEST"
echo "[完成] 核心入口：$DEST/SKILL.md"
echo "自检命令：python \"$DEST/tools/audit_all.py\" --root \"$PWD\""
