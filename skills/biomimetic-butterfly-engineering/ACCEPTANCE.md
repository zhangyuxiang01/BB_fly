# 目标验收表（ACCEPTANCE）

> 本表逐项对照 Skill 交付目标与仓库内可复现证据。状态仅允许：`待验` / `通过` / `未达`。当前：**8/8 通过**。

| 编号 | 目标 | 证据路径 | 判定方法 | 状态 |
|---|---|---|---|---|
| A1 | 把仿生蝴蝶工程 SOP 编译为渐进式 Skill（主入口 + 按需模块 + 回执门禁） | `SKILL.md`（§0 路由表 / Phase 0–4 / §2 红线 / §3 五级验证 / §4 只读审计）、`references/*.md`（7 篇）、`rules/butterfly-rules.md` | `SKILL.md` 含 7 条路由映射到 7 篇 references；人工红线 6 条 + 自动判据 17 条可一一对应 | 通过 |
| A2 | 机器可读判据与 4 个可运行闸门（仅标准库） | `rules/butterfly-rules.json`、`tools/deliverable_gate.py`、`tools/netlist_gate.py`、`tools/clearance_gate.py`、`tools/battery_gate.py`、`tools/audit_all.py` | `python tools/audit_all.py --root ../..` → exit 0，`summary={gates:4, gates_passed:4, checks:17, checks_passed:17}` | 通过 |
| A3 | 真实项目案例与黄金基线（防漂移） | `cases/case1_v7_board/README.md`、`cases/case1_v7_board/expected/{deliverable,netlist,clearance,battery}_gate.json`、`expected/audit_report.json` | 4 份闸门报告与 `expected/` 逐字段相等；数据来自 V7 终版 `hardware/`、`final-check/`、`firmware/main/bfly_config.h` | 通过 |
| A4 | 闸门“非恒真”负向验证 | `tests/test_gates.py::TestNegativeSamples`（6 个用例） | 篡改影子工程（Gerber 少条目 / BOM 数量 / 版本丝印 V1.0 / 网表删 C15-1 / U3 逼近 U1 / VBAT_FULL_V 改 4.25）后对应规则必须 fail | 通过 |
| A5 | 可运行测试 ≥3 个，命令与预期明确 | `tests/test_gates.py`（9 项）、`README.md`「测试案例与预期结果」、`cases/case1_v7_board/README.md` | `python -m unittest discover -s tests -v` → `Ran 9 tests ... OK`（约 7 s） | 通过 |
| A6 | 五级实机验证与故障排查可落地 | `references/bringup_5level.md`、`references/power_1s.md` §6、`DEBUG_OPERATION.md`（项目根） | 含 L1–L5 每级方法/判据、常见故障速查（3V3/V6/舵机/电压/电流/Wi-Fi/堵转 7 类） | 通过 |
| A7 | 与通用布板 Skill 分层衔接、不重复造轮子 | `SKILL.md` 定位、`README.md` 限制第 4 条、`references/pcb_4layer.md` | 本 Skill 只做整机门禁与验收；横平竖直/禁 T 型等通用布线规则明确交给 `lceda-layout-skill` | 通过 |
| A8 | 仓库规范：README / CHANGELOG / CI / 验收表 / 安装脚本 | `README.md`、`CHANGELOG.md`、`ACCEPTANCE.md`、`.github/workflows/ci.yml`、`scripts/install.ps1`、`scripts/install.sh`、`docs/prompts.md` | 文件齐全；CI 为 `unittest discover -s tests`（独立成仓后生效） | 通过 |

## 说明

- 本项目**未在本 Skill 内**执行任何实板焊接/飞行测试；`bringup_5level.md` 是验证方法规范，实板证据需另附测量记录。
- `A2/A3` 的通过以 V7 终版数据为前提；项目改版后需按 `README.md`「黄金报告重生成」更新 `expected/`，否则 `tests` 会失败（有意设计）。
