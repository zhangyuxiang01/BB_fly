# 仿生扑翼蝴蝶工程级 Skill（Biomimetic Butterfly Engineering Skill）

> **v0.1.0** · 面向「1S 锂电 + ESP32-S3 + 4 路舵机」仿生扑翼飞行器的工程级全流程规范、可运行闸门与只读审计工具。
>
> 配套项目：[`Biomimetic_Butterfly`](../../README.md)（30 × 80 mm 四层板，125 器件 / 96 网络，严格 DRC 0 / 飞线 0）

## 一句话定位

把仿生扑翼飞行器从方案到打样的资深工程师 SOP（1S 供电树与分压、4 层叠层与 3D 装配净空、ESP32-S3 飞控状态机、嘉立创导出防坑、五级实机验证、开源交付纪律）编译为 **AI 可执行的 Phase 0–4 门禁、BF-* 机器可读判据、4 个可运行闸门（17 条检查）与 9 个回归测试**，解决“DRC 0 但贴不了片”“丝印版本被回退”“导出静默失败”“网表少一个引脚”这类只靠肉眼看不出的工程陷阱。

## Skill 核心位置与结构

本 Skill 采用 **“精简主入口 + 按需加载模块”** 的渐进式结构：日常只加载 `SKILL.md` 核心门禁与红线，遇到具体环节再按路由表读 `references/` 下对应文档。

| 路径 | 角色 | 涵盖内容 |
|---|---|---|
| `SKILL.md` | **主入口（常驻加载）** | YAML Frontmatter、§0 纪律与回执模板、Phase 0–4 门禁、§2 八条工程红线、§3 五级实机验证、§4 只读审计、§5 命令、§6 反例 |
| `rules/butterfly-rules.json` | **机器可读判据** | 17 条 BF-* 阈值，供 4 个闸门读取；与 `references/` 一致 |
| `rules/butterfly-rules.md` | 人工规范全文 | BF-* 规则说明、人工红线（BF-BASE / BF-PCB / BF-DOC / BF-DLV-07 / BF-CLR-04）与历史反例 |
| `references/power_1s.md` | 按需模块 · 电源 | 1S 供电树、充电/升压/高边/电流采样、分压比 2.0 与阈值联动 |
| `references/pcb_4layer.md` | 按需模块 · PCB | 4 层叠层、布局禁区、加宽、A* 重布、DRC/飞线收敛、U1/U3 净空、丝印锚点 |
| `references/firmware_arch.md` | 按需模块 · 固件 | 模块表、引脚表、状态机/混控、遥控源仲裁、串口命令、构建烧录 |
| `references/mechanical_3d.md` | 按需模块 · 机械 | 舵机支架/电池仓 STL、参数化重建、打印参数、装配间隙 |
| `references/manufacture_ccl.md` | 按需模块 · 制造 | 嘉立创打样参数、Gerber 18 条目、UTF-16/SAVE_FAILED 坑、V7 位号对照、Word 表链路 |
| `references/bringup_5level.md` | 按需模块 · 实机 | L1 目视 → L2 断电阻 → L3 首次上电 → L4 烧录通信 → L5 执行器系留 |
| `references/repo_release.md` | 按需模块 · 交付 | 开源交付四组要求、README/验收表、连续 Commit、匿名公开性检查 |
| `tools/gate_common.py` | 公共库 | 规则加载、BOM/网表/宏解析、结果结构（仅标准库） |
| `tools/deliverable_gate.py` | 闸门 | BF-DLV-01..06：Gerber/BOM/PnP/主表/版本丝印/NC 焊盘 |
| `tools/netlist_gate.py` | 闸门 | BF-NET-01..04：规模、原理图/PCB 逐引脚 0 差异、VBAT_ADC 拓扑 |
| `tools/clearance_gate.py` | 闸门 | BF-CLR-01..03：3D 碰撞 0、净空 44.194 mil、U1/U3 坐标 |
| `tools/battery_gate.py` | 闸门 | BF-PWR-01..04：BOM 参数、分压比 2.0、ADC 2.175 V、阈值单调 |
| `tools/audit_all.py` | 汇总 | 4 闸门 → `audit_report.json`，全过退出 0 |
| `cases/case1_v7_board/` | 真实案例 | 输入路径、复现命令、`expected/*.json` 黄金报告 |
| `tests/test_gates.py` | 回归测试 | 9 项：黄金报告比对 + 汇总 + 6 类负向样本（改 BOM/Gerber/网表/间隙/阈值/丝印） |
| `docs/prompts.md` | 实战提示词 | 开局必发完整版 / 中途纠偏版 / 只读审计版 |
| `scripts/install.ps1` `.sh` | 安装脚本 | 复制到本机 Skill 目录（WorkBuddy / Claude Code / Codex / 本地） |
| `.github/workflows/ci.yml` | CI | 独立成仓后 `unittest discover` |
| `ACCEPTANCE.md` | 验收表 | A1–A8 目标与证据 |
| `CHANGELOG.md` | 更新日志 | 版本迭代 |

## 安装

无需第三方依赖，仅 Python 3.10+（标准库）。**两种方式任选：**

**A. 直接使用（本仓库内已就位，零安装）**

```bash
cd E:/work/Biomimetic_Butterfly
python skills/biomimetic-butterfly-engineering/tools/audit_all.py --root .
```

**B. 安装到宿主 Skill 目录（可选）**

```powershell
# 默认装入 WorkBuddy (~/.workbuddy/skills)；可选 workbuddy / claude / codex / local
powershell -ExecutionPolicy Bypass -File skills/biomimetic-butterfly-engineering/scripts/install.ps1
```

```bash
# macOS / Linux
bash skills/biomimetic-butterfly-engineering/scripts/install.sh
```

## 运行命令

```bash
cd skills/biomimetic-butterfly-engineering

# 1. 全部闸门（4 组 17 条，PASS 退出 0）——写报告到项目 final-check/
python tools/audit_all.py --root ../.. --out ../../final-check/skill_audit.json

# 2. 单个闸门
python tools/deliverable_gate.py --root ../..
python tools/netlist_gate.py     --root ../..
python tools/clearance_gate.py   --root ../..
python tools/battery_gate.py     --root ../..

# 3. 回归测试（9 项）
python -m unittest discover -s tests -v

# 4. 黄金报告重生成（改版后必须，且同步 references/）
python tools/audit_all.py --root ../.. --out cases/case1_v7_board/expected/audit_report.json
for g in deliverable netlist clearance battery; do
  python tools/${g}_gate.py --root ../.. --out cases/case1_v7_board/expected/${g}_gate.json
done
```

## 测试案例与预期结果

| # | 用例 | 命令 | 预期 |
|---|---|---|---|
| 1 | Case 1 四闸门黄金比对 | `python -m unittest tests.test_gates.TestGoldenReports -v` | 4 份报告与 `expected/*.json` 完全一致；`audit_all` 退出 0、`summary={gates:4, gates_passed:4, checks:17, checks_passed:17, failed_gates:[]}` |
| 2 | 规则与实现一一对应 | 同上 | 17 条规则各被检查一次，集合相等 |
| 3 | 负向：Gerber 少条目 | `tests/test_gates.py::test_gerber_missing_entry` | BF-DLV-01 拦截 |
| 4 | 负向：BOM 数量篡改 | `::test_bom_qty_tampered` | BF-DLV-02 拦截 |
| 5 | 负向：版本丝印回退 V1.0 | `::test_version_silk_rolled_back` | BF-DLV-05 拦截 |
| 6 | 负向：网表删 C15-1 | `::test_netlist_pin_removed` | BF-NET-04 拦截 |
| 7 | 负向：U3 逼近 U1 | `::test_clearance_regressed` | BF-CLR-02 拦截 |
| 8 | 负向：满充阈值改 4.25 V | `::test_battery_threshold_swapped` | BF-PWR-03/04 拦截 |

预期汇总：`Ran 9 tests ... OK`（实测 7.4 s）。

## 验收与实测

- 目标验收表见 [`ACCEPTANCE.md`](ACCEPTANCE.md)（**8/8 通过**）。
- 实测记录（2026-12-28，`Biomimetic_Butterfly` V7）：
  - `audit_all.py` → `passed: true`，4 闸门 / 17 检查全过；`metrics`：Gerber 18 条目、BOM 61 行 125 件、PnP/主表 125 行、NC 38、网表 96/421、间隙 44.194 mil (1.1225 mm)、分压比 2.0、ADC 2.175 V。
  - 单元测试 9/9 通过（含 6 个负向样本，证明闸门非恒真）。
- Skill 内不修改项目工程文件；`--out` 仅写报告 JSON。

## 说明与限制

- 闸门是**离线几何/数据一致性**检查，不替代嘉立创 EDA 的在线严格 DRC 与实板测试；EDA 侧证据来自 `final-check/*.json` 的最终复验归档，证据缺失时闸门会 fail 而非放过。
- 丝印/版本检查依赖 `final-check/fix_verify.json`（EDA 内 `BString` 查询结果）；换工程改版需重新归档该文件。
- 不含 3D 模型库、EDA 工程文件、Gerber 在线依赖；`hardware/` 文件即全部制造输入。
- 不替代 `lceda-layout-skill`：通用布板规则（横平竖直、禁 T 型等）仍由 lceda-layout-skill 管；本 Skill 专管仿生蝴蝶整机工程门禁与验收。
- 按仓库根 `LICENSE`（MIT）提供，不附带任何担保。
