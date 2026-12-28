# 仓库整理与开源交付（repo_release）

> 对齐四组「01 · 开源交付」要求：GitHub 公开仓库 / 开源材料（中文 README + 目标验收表）/ 开发记录（连续真实 Commit）/ 复现说明（安装步骤 + 运行命令 + ≥3 测试案例与预期结果）。项目级验收表见 `docs/ACCEPTANCE.md`。

## 1. 仓库必备文件

| 文件 | 要求 |
|---|---|
| `README.md` | 中文；含项目简介、仓库结构、**安装步骤**、**运行命令**、**测试案例与预期结果**、硬件交付物、文档索引、许可证 |
| `docs/ACCEPTANCE.md` | 目标验收表：编号 / 目标 / 证据路径 / 判定方法 / 状态（`待验`/`通过`/`未达`） |
| `LICENSE` | MIT（或明确声明的开源协议） |
| `.gitignore` | 排除 `node_modules/`、`promo-video/{work,out,public}`、`hardware/旧版归档/`、`_ref_butterfly/`、`build/`、`*.log` |
| `tests/` | ≥3 个可运行测试案例 + 统一入口 `run_all.py`；断言要落在可复现文件与数值上 |
| `docs/` | 丝印规范、PIN 表、验收表、设计图等 |

## 2. 测试案例形态（本项目 4 例）

| 案例 | 断言要点 |
|---|---|
| `test_01_deliverable_integrity` | Gerber 18 条目 / BOM 61 行 125 件 / PnP 125 行 / 主表 125 行 / 位号集合一致 |
| `test_02_netlist_consistency` | 96 网络 / 421 引脚；三份网表逐引脚 0 差异；`VBAT_ADC` 四引脚拓扑 |
| `test_03_3d_clearance` | U1/U3 同层不重叠；间隙 44.194 mil = 1.1225 mm；U3 `(19.304,54.102)` 毫米 180° |
| `test_04_battery_divider` | R9/R10=100kΩ、C15=100nF；分压比 2.0；4.35 V→2.175 V；阈值单调递减 |

运行：`python tests/run_all.py` → 预期 `汇总: 4/4 通过`、`结果: ALL PASS`。

本 Skill 自带 9 个单测（4 份黄金报告比对 + 汇总 + 4 类负向样本），用于验证闸门不是恒真：`cd skills/biomimetic-butterfly-engineering && python -m unittest discover -s tests -v`。

## 3. 连续 Commit（不得一次性上传成品）

- 用文件真实修改时间（mtime）或工作日志把文件分成若干天，逐日提交，提交信息按 `feat:/docs:/fix:/test:/chore:` 前缀写清阶段。
- 参考 `git log --date=short --format="%h %ad %s"`：2026-12-23 项目启动 → 12-24 固件/手册/PCB → 12-25 丝印规范 → 12-27 V7 终版/打样/宣发片 → 12-28 开源交付。
- 提交前：`git status` 干净、测试通过；不要 `--amend` 已推送历史，不要跳过钩子。
- `hardware/旧版归档/` 只在本地保留，不入库（`.gitignore` 已排除）。

## 4. 发布到 GitHub 的检查

1. 新建 Public 仓库，`git remote add origin <url> && git push -u origin main`。
2. README 中的 `<owner>` 占位替换为实际账号；更新仓库内部链接。
3. 匿名访问验证：未登录 `curl -sI https://github.com/<owner>/<repo>` 返回 200；`git ls-remote` 可读；Release 资产可下载。
4. 大文件检查：单文件 <50 MB、仓库 <1 GB；成片/素材放 Releases 或独立分支。
5. 可选：CI（`.github/workflows/ci.yml`，`python -m unittest discover`）保持绿色。

## 5. 文档同步纪律

- 任何位号/坐标/阈值/测试数变化，同步更新：`Agent.md` 对应章节、`README.md` 测试表、`docs/ACCEPTANCE.md`、本 Skill 的 `references/*` 与 `cases/case1_v7_board/expected/*`。
- 引用第一人称/第二人称与日期要自洽；不要保留“待办”已完成却未更新的表述。
