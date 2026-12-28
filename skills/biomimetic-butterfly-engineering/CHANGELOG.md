# 更新日志（CHANGELOG）

## [v0.1.0] - 2026-12-28

首个版本：仿照 `lceda-layout-skill` 的仓库形态（精简 SKILL + references 按需加载 + rules 机读判据 + tools 闸门 + cases/expected + tests + ACCEPTANCE + CHANGELOG + CI + 安装脚本），为 `Biomimetic_Butterfly` V7 项目封装整机工程级 Skill。

### 新增
- `SKILL.md`：§0 逐阶段暂停纪律与回执模板、按需路由表（7 篇 references）、Phase 0–4 门禁表、§2 八条工程红线、§3 五级实机验证、§4 只读审计模式、§5 命令速查、§6 反例清单。
- `rules/butterfly-rules.json`（17 条可执行判据）+ `rules/butterfly-rules.md`（人工红线与实测反例）。
- `tools/`：`gate_common.py` + `deliverable_gate.py`（BF-DLV-01..06）、`netlist_gate.py`（BF-NET-01..04）、`clearance_gate.py`（BF-CLR-01..03）、`battery_gate.py`（BF-PWR-01..04）、`audit_all.py`；纯标准库、离线可跑。
- `cases/case1_v7_board/`：V7 终版案例说明与 5 份黄金 JSON（4 闸门 + 汇总）。
- `tests/test_gates.py`：9 项测试（黄金报告相等、汇总 CLI、规则覆盖、6 个负向样本）。
- `references/`：`power_1s.md`、`pcb_4layer.md`、`firmware_arch.md`、`mechanical_3d.md`、`manufacture_ccl.md`、`bringup_5level.md`、`repo_release.md`。
- `docs/prompts.md`：完整版/纠偏版/只读审计版提示词。
- `scripts/install.ps1` / `install.sh`：复制安装到 WorkBuddy / Claude Code / Codex / 本地 `.agents`。
- `.github/workflows/ci.yml`：`python -m unittest discover -s tests -v`。
- `ACCEPTANCE.md`（8/8 通过）、`README.md`、`.gitignore`。

### 实测
- `audit_all.py --root ../..`：`passed: true`，4 闸门 / 17 检查，exit 0。
- `python -m unittest discover -s tests -v`：`Ran 9 tests ... OK`。

### 说明
- 位于项目仓 `skills/biomimetic-butterfly-engineering/`；未安装到用户级 Skill 目录（按用户选择“仅项目内”）。如需全局调用可运行 `scripts/install.ps1`。
