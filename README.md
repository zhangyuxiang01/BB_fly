# 仿生机械扑翼蝴蝶（Biomimetic Butterfly）

[![Unit Tests](https://github.com/zhangyuxiang01/BB_fly/actions/workflows/ci.yml/badge.svg)](https://github.com/zhangyuxiang01/BB_fly/actions/workflows/ci.yml)

> **最新版本 v7.0**（丝印 `BFLY-FCS V7.0` / `REV7.0 4L1.6`） · [技术记录](Agent.md) · [目标验收表](docs/ACCEPTANCE.md) · [工程级 Skill](skills/biomimetic-butterfly-engineering/SKILL.md)
>
> **硬件闭环**：30 × 80 mm 四层板 · 125 器件 · 96 网络 · 421 引脚 · 严格 DRC 0 error / 0 warning · 飞线 0 · 3D 本体碰撞 0 · 18 条目 Gerber / BOM / Pick&Place / Netlist 已定版，可直接打样。
>
> **开源交付**：中文 README、目标验收表、按真实工作日期保留的连续 Commit、以及 4 个可离线运行的项目测试 + 9 个 Skill 闸门回归测试。

## 一句话定位

本仓库是一套基于 **ESP32-S3** 的 **1S 供电仿生机械扑翼蝴蝶全栈工程**：把原理图设计、4 层 PCB 布局布线、ESP-IDF 飞控固件、3D 打印机械件、打样制造文件与验证测试完整闭环；同时把本项目踩过的工程约束沉淀为可执行的工程级 Skill（`skills/biomimetic-butterfly-engineering/`），让「改版 → 核查 → 打样」有机器可读的门禁与可复现证据。

## 全流程演示视频

<p align="center">
  <a href="https://github.com/zhangyuxiang01/BB_fly/blob/media/biomimetic-butterfly-cli-promo.mp4">
    <img src="docs/images/demo_cover.jpg" alt="仿生机械扑翼蝴蝶 V7 全流程宣发片封面" width="88%" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/zhangyuxiang01/BB_fly/blob/media/biomimetic-butterfly-cli-promo.mp4">
    <img src="https://raw.githubusercontent.com/zhangyuxiang01/BB_fly/media/demo_preview.webp" alt="宣发片动图预览：概念图 → 布局生长 → 严格 DRC 11→0（点击播放完整视频）" width="88%" />
  </a>
</p>

<p align="center">
  <sub>动图预览（约 16.7 秒）：概念图 → 125 器件布局生长 → 严格 DRC 11 → 0 · 点击观看完整 139.2 s 成片</sub>
</p>

<p align="center">
  <strong>▶ <a href="https://github.com/zhangyuxiang01/BB_fly/blob/media/biomimetic-butterfly-cli-promo.mp4">GitHub 在线播放</a></strong>
  &nbsp;·&nbsp;
  <strong><a href="https://raw.githubusercontent.com/zhangyuxiang01/BB_fly/media/biomimetic-butterfly-cli-promo.mp4">直接下载 MP4</a></strong>
  &nbsp;·&nbsp;
  <a href="promo-video/">宣发片源码</a>
</p>

<p align="center">
  <strong>嘉立创EDA CLI 能力宣发片（仿生蝴蝶 V7 为主角）</strong>
  &nbsp;·&nbsp; 1920×1080 / 30 fps / 139.2 s / 100 BPM
  &nbsp;·&nbsp; 成片约 68 MB，托管于 <code>media</code> 分支（不占用 <code>main</code> 体积）
</p>

> 视频以 V7 工程副本在 `lceda-pro` 4.1.140 上真实运行：CLI 安装与会话 → 文档提示词交接 → 两部分原理图 → NGspice 真实分压仿真（`VBAT_ADC` 100k/100k，1534 点瞬态）→ 125 器件布局与 3700 段走线 → 叠层/规则核对 → 严格 DRC（V7 历史真实修复 11 → 0）→ Gerber/BOM/坐标/网表导出 → 3D 光追七色阻焊 → 复刻 Prompt → 公开未登录下单页参数预填。渲染产物（MP4、素材）不纳入 `main` 分支；成片托管于 [`media` 分支](https://github.com/zhangyuxiang01/BB_fly/tree/media)（点击封面或上方链接即可播放/下载）。

<details>
<summary>展开完整视频章节时间轴（00:00 – 02:19）</summary>

| 时间 | 章节内容 |
|---|---|
| `00:00` | 一块会飞的板，AI 从需求做到打样（概念图示意 → EDA 光追渲染） |
| `00:04` | 先装好桌面客户端，CLI 直接内置（`lceda-pro doctor` → `connected: true`） |
| `00:09` | 把文档里的提示词交给 AI |
| `00:14` | 会话、调用、文档、MCP，一个 CLI 全接管（`session · invoke · doc api · --mcp stdio`） |
| `00:22` | 一句话，把整块板交给 AI（30×80 mm · 4 层 · 125 器件 · 96 网络） |
| `00:28` | 八个 Agent 光标，落下两张原理图（P1 主控·外设 / P2 电源·保护） |
| `00:40` | 先仿真再画板：电池采样 3.0–4.2 V → 1.5–2.1 V（NGspice 真实仿真） |
| `00:48` | 125 个器件各归其位，3700 段走线按连通顺序生长 |
| `01:10` | 四层叠起来看：叠层、规则、电源与去耦逐项核对（1.6 mm · 1 oz · 5/5 mil · 12/6 mil） |
| `01:26` | DRC 从 11 到 0，严格检查一个不留（0 error · 0 warning · 0 unrouted） |
| `01:30` | Gerber、BOM、坐标、网表，一次导出 |
| `01:37` | 翻到背面：版本、工艺、分区，板子自己会说话（`BFLY-FCS V7.0`） |
| `01:44` | 内置光追渲染器，板色与喷镀随手切换（`PCB_RayTracerEngine`） |
| `01:49` | 七色阻焊，按拍点换装 |
| `01:58` | 复刻这块板，只要一段 Prompt |
| `02:06` | 一行命令生成下单链接：参数已填好，只等你确认（`getPcbOrderUrl()`） |
| `02:16` | 嘉立创EDA CLI · 让 AI 把想法做成板（`lceda-pro --mcp stdio`） |

</details>

## v7.0 核查亮点

- **打样就绪**：严格 DRC `state: passed` / 0 error / 0 warning / 0 violation，飞线 0；3D 本体碰撞 0（U1/U3 间隙 44.194 mil = 1.1225 mm）；38 个空焊盘全部为芯片 NC 脚。
- **网表一致**：原理图两页（P1 / P2）与 PCB 逐引脚比对 **0 差异**（96 网络 / 421 引脚，`VBAT_ADC = {C15-1, R9-2, U1-4, R10-1}`）。
- **版本丝印**：`BFLY-FCS V7.0` / `REV7.0 4L1.6` 已写入并核对，防止丝印回退成 `V1.0`。
- **制造文件定版**：Gerber 18 条目、BOM 61 行 / 125 器件、Pick&Place 125 行、Protel2 网表；`hardware/` 仅保留最终版，旧版统一归档。
- **可执行门禁**：工程级 Skill 提供 4 个离线闸门 / 17 条判据（交付物、网表、3D 间隙、电池分压）与 9 个回归/负向测试，改版后一键复检。

## 仓库核心位置（一眼直达）

| 文件 / 目录 | 角色 | 涵盖内容 |
|---|---|---|
| **[`hardware/`](hardware/)** | **最终打样交付** | `Biomimetic_Butterfly_v7_FINAL_Gerber.zip`、BOM、Pick&Place、Netlist、`详细元器件表_最终版.docx`；`旧版归档/` 不纳入版本库 |
| **[`firmware/`](firmware/)** | **飞控固件** | ESP-IDF 工程（`main/`：ESP32-S3 飞控、Web 控制台、IMU、摄像头、舵机/灯带/电池管理）+ `cyberbrick_tx/` MicroPython 遥控中继 |
| **[`mechanical/`](mechanical/)** | **机械件** | 3D 打印 STL（`servo_mount.stl`、`battery_holder.stl`）与 `build_stl.py` 参数化生成脚本 |
| **[`tests/`](tests/)** | **项目测试案例** | 4 个 unittest 案例 + `run_all.py` 统一入口（仅标准库、离线） |
| **[`skills/biomimetic-butterfly-engineering/`](skills/biomimetic-butterfly-engineering/)** | **工程级 Skill** | 精简 `SKILL.md` + 7 篇按需 `references/` + `rules/` 17 条机读判据 + `tools/` 4 闸门 + `cases/` 黄金报告 + `tests/` 9 测试 |
| **[`tools/`](tools/)** | **调试与生成工具** | `bfly_debug.py`（Web 预览 / UDP 模拟 / 串口）、`build_master_table.py`、`build_bom_html.py` |
| **[`final-check/`](final-check/)** | **核查证据与测试数据源** | 三份网表、`component_master.json`、几何与 DRC/飞线核查 JSON |
| **[`docs/`](docs/)** | **文档与验收** | `ACCEPTANCE.md` 目标验收表、`PCB_ANNOTATION_SPEC.md` 丝印规范、`CAMERA_24P_PCB_AUDIT.md`、示意图与展示图 |
| **[`promo-video/`](promo-video/)** | **宣发片源码** | Remotion 4 + React 18 + TypeScript 工程（`src/timeline.json` 17 场景） |
| **[`Agent.md`](Agent.md)** | **技术记录** | 布局/布线决策、DRC 11→0、飞线 18→0、U1/U3 3D 重叠消除、历次修复与开源交付记录 |
| **[`DEBUG_OPERATION.md`](DEBUG_OPERATION.md)** | **调试手册** | 硬件接口、首装上电/充电测试、烧录、串口命令、故障排查 |

### 工程级 Skill 一键安装

```powershell
# Windows PowerShell（默认装入 ~/.workbuddy/skills/）
powershell -ExecutionPolicy Bypass -File skills/biomimetic-butterfly-engineering/scripts/install.ps1
```

```bash
# macOS / Linux
bash skills/biomimetic-butterfly-engineering/scripts/install.sh
```

不安装也可直接在项目内运行闸门：`python skills/biomimetic-butterfly-engineering/tools/audit_all.py --root .`。

## 实测工程效果展示

<table>
  <tr>
    <th width="33%" align="center">严格 DRC：v7 真实修复 11 → 0</th>
    <th width="33%" align="center">公开未登录下单页：参数预填</th>
    <th width="33%" align="center">嘉立创EDA CLI 4.1.140 光追 3D</th>
  </tr>
  <tr>
    <td width="33%" align="center"><a href="docs/images/drc_11_to_0.jpg"><img src="docs/images/drc_11_to_0.jpg" alt="严格 DRC 11 到 0" width="100%" /></a></td>
    <td width="33%" align="center"><a href="docs/images/order_link.jpg"><img src="docs/images/order_link.jpg" alt="下单链接参数预填" width="100%" /></a></td>
    <td width="33%" align="center"><a href="docs/images/cli_outro.jpg"><img src="docs/images/cli_outro.jpg" alt="lceda-pro CLI 与 3D 渲染" width="100%" /></a></td>
  </tr>
</table>

**V7 板卡参数**：30 × 80 mm · 4 层（Top / Inner1 / Inner2 / Bottom）· FR-4 1.6 mm · 1 oz · 5/5 mil 间距 · 12/6 mil 过孔 · 125 器件 / 467 焊盘 / 3515 走线 / 479 过孔 / 96 网络 / 2 覆铜。

**功能分区**：ESP32-S3-WROOM-1 主控 + MPU6050 IMU + CH9102X USB-UART；1S 720 mAh 100C 锂电 + LGS4056HEP-4.35 充电 + TPS61088 同步升压至 6.0 V（`V6`）；4 路舵机（左翼/右翼/尾舵）高边 P-MOS 使能 + INA180 电流采样；CyberBrick ESP-NOW / FlySky iBUS / Web 三源遥控；24P FPC 摄像头（DVP 8 位）；2 路 LED 灯带。

## 官方 CLI 接入与职责分工

本项目的 PCB 核查、导出与宣发片均基于 **立创EDA专业版 `lceda-pro` 4.1.140** 与 `E:/easyeda-gateway/bridge.mjs` 网桥自动化执行：

- **官方能力**：`eda.pcb_Primitive*` / `eda.pcb_Drc.check(true,false,true)` 严格 DRC、`eda.pcb_Document.getRatlines()` 飞线检查、`eda.pcb_PrimitivePour.rebuildAllCopperRegions()` 覆铜重建、`eda_export` 导出 Gerber / BOM / Pick&Place / Netlist、`PCB_RayTracerEngine.exportImage()` 光追渲染。
- **本仓库的职责**：把「DRC 0 / 飞线 0 / 网表一致 / 3D 净空 / 版本丝印 / 制造文件」固化为**离线可复现**的 `tests/` 与 `skills/.../tools/` 闸门；无需启动 EDA 即可验证交付质量。
- **底座 Skill**：通用布板铁律（横平竖直、禁 T 型、过孔预检、`route_score.py` 门槛等）仍由 [`lceda-layout-skill`](https://github.com/staystrongluo-eng/lceda-layout-skill) 负责；本仓库的 Skill 只管仿生蝴蝶整机工程门禁、打样交付与验收证据，二者边界清晰。

## 手动安装与环境依赖

| 用途 | 依赖 | 说明 |
|---|---|---|
| 运行全部测试（必需） | Python 3.10+ | **仅标准库**，无第三方依赖，离线可运行 |
| 固件编译烧录 | ESP-IDF v5.x | `cd firmware && idf.py build flash` |
| 重建机械 STL | `pip install numpy trimesh manifold3d` | `python mechanical/build_stl.py` |
| 重建宣发片 | Node.js 18+ | `cd promo-video && npm install && npm run build` |

```bash
# 克隆并确认仓库
git clone https://github.com/zhangyuxiang01/BB_fly.git
cd Biomimetic_Butterfly
python --version   # 期望 Python 3.10 或更高
```

## 使用方法：发给 AI 的工程约束提示词

加载工程级 Skill 后，在改板 / 重布 / 导出前可直接复制发送：

```text
请严格加载并执行 skills/biomimetic-butterfly-engineering/SKILL.md，按 Phase 0 → 4 推进，每完成一个 Phase 暂停并按 §0 模板输出回执。强制遵守：1) 基准唯一（hardware/ 只留 V7 FINAL 最终版，旧版进 旧版归档/）；2) 3D 本体净空优先（U1/U3 间隙 ≥ 1.12 mm）；3) 改线必重建覆铜并复验严格 DRC 0 / 飞线 0；4) 位号以 V7 BOM 为准；5) 丝印版本不可回退（BFLY-FCS V7.0 / REV7.0 4L1.6）；6) 原理图 / PCB / 导出网表三份一致；7) 导出后运行 python tools/audit_all.py --root ../.. 与 python tests/run_all.py，贴出真实输出前不得宣称可打样。
```

## 运行命令

```bash
# 1. 运行全部项目测试（4 个案例，离线）
python tests/run_all.py

# 2. 运行工程级 Skill 闸门（4 闸门 / 17 判据）与回归测试（9 项）
python skills/biomimetic-butterfly-engineering/tools/audit_all.py --root .
python -m unittest discover -s skills/biomimetic-butterfly-engineering/tests -v

# 3. 调试工具：离线 DEMO 模式 Web 控制台（无需硬件）
python tools/bfly_debug.py web            # 打开 http://127.0.0.1:8080

# 4. 重新生成元器件主表数据与 Word 用 HTML
python tools/build_master_table.py
python tools/build_bom_html.py

# 5. 宣发片渲染（需 Node.js 18+）
cd promo-video && npm install && npm run build && cd ..
```

> 在 Windows PowerShell 中如遇中文输出解码错误，可先执行 `$env:PYTHONUTF8 = "1"`。严格 DRC 与离线闸门通过不等于打样或量产认证，打样与装配请自行复核工艺参数。

## 测试案例与预期结果

| # | 案例 | 运行命令 | 预期结果 |
|---|---|---|---|
| 1 | 交付物完整性 | `python tests/test_01_deliverable_integrity.py` | Gerber 18 条目（4 铜层 + 丝印/阻焊/钢网/板框/钻孔/飞针），BOM 61 行 / 数量合计 125 器件，Pick&Place 125 行，三方位号集合一致 |
| 2 | 网表一致性 | `python tests/test_02_netlist_consistency.py` | 最终网表 96 网络 / 421 引脚；与原理图网表、PCB 网表逐引脚 **0 差异**；`VBAT_ADC = {C15-1, R9-2, U1-4, R10-1}` |
| 3 | 3D 本体间隙 | `python tests/test_03_3d_clearance.py` | U1/U3 同层不重叠，3D 碰撞 0；Y 向间隙 **44.194 mil（1.1225 mm）**；U3 坐标 `(19.304, 54.102) mm` / 180° |
| 4 | 电池分压与阈值 | `python tests/test_04_battery_divider.py` | BOM R9/R10 = 100 kΩ、C15 = 100 nF；固件分压比 2.0；满充 4.35 V → ADC 2.175 V；阈值 4.35 / 3.75 / 3.50 / 3.35 V 单调递减 |

统一入口预期输出：

```text
== 预期结果对照 ==
  test_01_deliverable_integrity: Gerber 18 条目 / BOM 61 行 125 器件 / 位号三方一致
  test_02_netlist_consistency: 96 网络 / 421 引脚，三份网表 0 差异
  test_03_3d_clearance: U1/U3 不重叠，Y 向间隙 44.194 mil = 1.1225 mm
  test_04_battery_divider: 分压比 2.0，满充 4.35V→ADC 2.175V，阈值递减

汇总: 4/4 通过
结果: ALL PASS
```

工程级 Skill 闸门与回归测试：

| 闸门 | 判据 | 结果 |
|---|---|---|
| `deliverable_gate.py` | BF-DLV-01..06 | Gerber 18 条目 / BOM 61 行 125 件 / PnP 125 / 主表 125 / 丝印 V7.0+REV7.0（禁 V1.0）/ NC 38 ✅ |
| `netlist_gate.py` | BF-NET-01..04 | 96 网络 421 引脚 / 原理图↔PCB 0 差异 / `VBAT_ADC` 四引脚拓扑 ✅ |
| `clearance_gate.py` | BF-CLR-01..03 | 碰撞 0 / 净空 44.194 mil = 1.1225 mm / U1、U3 坐标 ✅ |
| `battery_gate.py` | BF-PWR-01..04 | R9/R10 100k + C15 100nF / 分压比 2.0 / ADC 2.175 V / 阈值单调 ✅ |

> `python -m unittest discover -s skills/biomimetic-butterfly-engineering/tests -v` → `Ran 9 tests ... OK`（黄金报告比对 + CLI 汇总 + 6 个负向样本）。

## 硬件交付物

`hardware/` 仅保留最终版；历史版本已归档至 `旧版归档/`（不纳入版本库）。

| 文件 | 大小 | 说明 |
|---|---|---|
| `Biomimetic_Butterfly_v7_FINAL_Gerber.zip` | 320,800 B | 18 条目：Top/Bottom/Inner1/Inner2 + 顶底丝印/阻焊/钢网 + 板框 + 钻孔 + 飞针 |
| `Biomimetic_Butterfly_v7_FINAL_BOM.csv` / `_UTF8.csv` | 9,906 / 5,391 B | 61 行物料 / 125 器件（原生 UTF-16 LE TSV + UTF-8 逗号版） |
| `Biomimetic_Butterfly_v7_FINAL_PickAndPlace.csv` / `_UTF8.csv` | 50,950 / 21,514 B | 125 行贴装坐标 |
| `Biomimetic_Butterfly_v7_FINAL_Netlist.net` | 135,422 B | Protel2，96 网络 / 421 引脚 |
| `Biomimetic_Butterfly_v7_详细元器件表_最终版.docx` | 37,746 B | 125 器件详细主表（功能分区、料号、坐标、电路作用） |

打样参数：4 层 / FR-4 / 1.6 mm / 1 oz / 30 × 80 mm；表面工艺与阻焊颜色按常规工艺即可。焊盘网络经核验无遗漏，38 个空焊盘全部为芯片 NC 脚。

## 验收与实测

- 目标验收表见 [`docs/ACCEPTANCE.md`](docs/ACCEPTANCE.md)（四组「01 · 开源交付」验收项的现状、证据与状态）
- 工程级 Skill 验收表与更新日志：[`skills/biomimetic-butterfly-engineering/ACCEPTANCE.md`](skills/biomimetic-butterfly-engineering/ACCEPTANCE.md)（8/8）、[`CHANGELOG.md`](skills/biomimetic-butterfly-engineering/CHANGELOG.md)
- 实测结果：`python tests/run_all.py` → `4/4 通过 / ALL PASS`；`audit_all.py` → `passed: true`（4 闸门 / 17 判据）；Skill 单测 `Ran 9 tests ... OK`
- 迭代记录见 [`Agent.md`](Agent.md)：DRC 11→0、飞线 18→0、U1/U3 3D 重叠消除（44.194 mil 净空）、版本丝印修正、开源交付与 Skill 建立
- 开发记录：按文件真实修改时间与工作日志分组保留连续 Commit（2026-12-23 项目启动 → 2026-12-28），查看 `git log --date=short --format="%h %ad %s"`

## 文档索引

- [`Agent.md`](Agent.md)：项目技术要点、布局与布线决策、DRC/飞线收敛记录。
- [`DEBUG_OPERATION.md`](DEBUG_OPERATION.md)：接口说明、首装上电/充电测试、ESP-IDF 烧录、串口命令、故障排查。
- [`docs/PCB_ANNOTATION_SPEC.md`](docs/PCB_ANNOTATION_SPEC.md)：丝印与功能分区标注规范。
- [`docs/ACCEPTANCE.md`](docs/ACCEPTANCE.md)：开源交付目标验收表。
- [`skills/biomimetic-butterfly-engineering/`](skills/biomimetic-butterfly-engineering/README.md)：仿生扑翼蝴蝶工程级 Skill。
- `firmware/cyberbrick_tx/README.md`：CyberBrick 遥控中继（MicroPython）部署说明。

## 说明与限制

- `promo-video/` 只保留源码；`node_modules/`、渲染产物与字体/音频/图片素材不纳入版本库，成片可在 GitHub Releases 获取。
- 未附带 3D 模型库、EDA 工程在线依赖；制造文件与核查数据已固化在仓库内，测试可离线复现。
- 本项目为开源硬件/软件参考设计，打样与装配请自行复核工艺参数；按 MIT 许可证提供，不附带任何担保。

## 许可证

本项目采用 MIT 许可证，详见 [LICENSE](LICENSE)。
