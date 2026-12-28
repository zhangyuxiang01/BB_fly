# Biomimetic_Butterfly — 仿生机械扑翼蝴蝶

> 基于 ESP32-S3 的 1S 供电仿生扑翼蝴蝶：四层 PCB（30 × 80 mm）+ ESP-IDF 飞控固件 + 3D 打印机械件 + 可复现测试。

本项目从原理图、PCB、固件、机械件到制造文件完整闭环：**125 个器件 / 96 个网络 / 421 个引脚，严格 DRC 0 error / 0 warning、飞线 0**，Gerber / BOM / Pick&Place / Netlist 已定版，可直接打样。

## 项目简介

- **飞控**：ESP32-S3-WROOM-1（Wi-Fi SoftAP + Web 控制台 + 遥测），MPU6050 六轴 IMU，CH9102X USB‑UART 调试/烧录。
- **电源**：1S 720 mAh 100C 锂电；LGS4056HEP‑4.35 线性充电；TPS61088 同步升压至 6.0 V（`V6` 轨）；`VBAT` 经 R9/R10 100 kΩ 分压 + C15 100 nF 滤波送 `VBAT_ADC`（分压比 2.0）。
- **执行**：4 路舵机（`SERVO1~4`，左翼/右翼/尾舵），高边 P‑MOS 使能，INA180 电流采样 + 10 mΩ 分流电阻做堵转保护；2 路 LED 灯带（J7/J8，低边 MOS 驱动）。
- **遥控**：CyberBrick ESP‑NOW / FlySky iBUS / 手机 Web 三种输入源，按优先级切换。
- **视觉**：24P FPC 摄像头接口（DVP 8 位并行，`CAM_D0~D7` + PCLK/VSYNC/HREF/XCLK，独立电源开关）。
- **机械**：3D 打印伺服座 `servo_mount.stl`、电池托盘 `battery_holder.stl`，参数化生成脚本可改尺寸重出。
- **PCB**：4 层板（Top / Inner1 / Inner2 / Bottom），1.6 mm，1 oz，30 × 80 mm 圆角板框；GND 主覆铜（Bottom + Inner1）；125 器件 / 467 焊盘 / 479 过孔。
- **版本**：`BFLY-FCS V7.0` / `REV7.0 4L1.6`（丝印已核对）。

## 仓库结构

```text
Biomimetic_Butterfly/
├── firmware/                  ESP-IDF 飞控固件（main）+ CyberBrick MicroPython 遥控中继
├── hardware/                  最终打样文件：Gerber / BOM / Pick&Place / Netlist / Word 元件表
├── mechanical/                3D 打印 STL + trimesh 参数化生成脚本
├── tools/                     调试工具（Web 预览 / UDP 模拟 / 串口）、BOM 与主表生成脚本
├── tests/                     4 个可运行测试案例 + 统一入口 run_all.py
├── final-check/               核查证据：网表、几何、验收 JSON（测试数据源）
├── docs/                      设计文档、丝印规范、目标验收表 ACCEPTANCE.md
├── promo-video/               CLI 能力宣发片 Remotion 源码（素材/成片见 GitHub Releases）
├── skills/                    项目内工程级 Skill：biomimetic-butterfly-engineering（4 闸门 17 判据 + 9 测试）
├── Agent.md                   技术要点、布局决策与历次修复记录
├── DEBUG_OPERATION.md         硬件接口、烧录、串口命令与排障手册
├── README.md
└── LICENSE
```

## 安装步骤

**测试与工具（必需）**：Python 3.10+，全部测试案例仅用标准库，无第三方依赖，离线可运行。

```bash
# 1. 克隆仓库
git clone https://github.com/<owner>/Biomimetic_Butterfly.git
cd Biomimetic_Butterfly

# 2. 确认 Python 版本
python --version          # 期望 Python 3.10 或更高

# 3. 确认测试数据齐全（应输出 4/4 通过）
python tests/run_all.py
```

**可选环境**（仅在需要重建对应产物时安装）：

| 用途 | 依赖 | 说明 |
|---|---|---|
| 固件编译烧录 | ESP-IDF v5.x | `cd firmware && idf.py build flash` |
| 重建机械 STL | `pip install numpy trimesh manifold3d` | `python mechanical/build_stl.py` |
| 重建宣发片 | Node.js 18+ | `promo-video/` 下 `npm install && npm run build` |

## 运行命令

```bash
# 全部测试（4 个案例）
python tests/run_all.py

# 单个案例
python tests/test_01_deliverable_integrity.py
python tests/test_02_netlist_consistency.py
python tests/test_03_3d_clearance.py
python tests/test_04_battery_divider.py

# 调试工具：离线 DEMO 模式 Web 控制台（无需硬件）
python tools/bfly_debug.py web            # 打开 http://127.0.0.1:8080

# 重新生成元器件主表数据与 Word 用 HTML
python tools/build_master_table.py
python tools/build_bom_html.py
```

## 测试案例与预期结果

| # | 案例 | 运行命令 | 预期结果 |
|---|---|---|---|
| 1 | 交付物完整性 | `python tests/test_01_deliverable_integrity.py` | Gerber 18 个条目（4 铜层+丝印/阻焊/钢网/板框/钻孔/飞针），BOM 61 行 / 数量合计 125 器件，Pick&Place 125 行，三方位号集合一致 |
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

## 目标验收表

四组「01 · 开源交付」验收项的现状、证据与状态见 [`docs/ACCEPTANCE.md`](docs/ACCEPTANCE.md)。

## 开发记录

项目按真实工作日期保留连续 Commit（2026‑12‑23 项目启动 → 当前），不是临近截止一次性上传。查看方式：

```bash
git log --date=short --format="%h %ad %s"
```

提交按文件真实修改时间与工作日志分组，覆盖硬件方案、PCB 收敛、固件、机械、宣发片、最终核查与开源交付文档等阶段。逐步修复记录（DRC 11→0、飞线 18→0、U1/U3 3D 重叠消除等）见 `Agent.md`。

## 硬件交付物

`hardware/` 仅保留最终版；历史版本已归档至 `旧版归档/`（不纳入版本库）。

| 文件 | 大小 | 说明 |
|---|---|---|
| `Biomimetic_Butterfly_v7_FINAL_Gerber.zip` | 320,800 B | 18 条目：Top/Bottom/Inner1/Inner2 + 顶底丝印/阻焊/钢网 + 板框 + 钻孔 + 飞针 |
| `Biomimetic_Butterfly_v7_FINAL_BOM.csv` / `_UTF8.csv` | 9,906 / 5,391 B | 61 行物料 / 125 器件（原生 UTF‑16 LE TSV + UTF‑8 逗号版） |
| `Biomimetic_Butterfly_v7_FINAL_PickAndPlace.csv` / `_UTF8.csv` | 50,950 / 21,514 B | 125 行贴装坐标 |
| `Biomimetic_Butterfly_v7_FINAL_Netlist.net` | 135,422 B | Protel2，96 网络 / 421 引脚 |
| `Biomimetic_Butterfly_v7_详细元器件表_最终版.docx` | 37,746 B | 125 器件详细主表（功能分区、料号、坐标、电路作用） |

打样参数：4 层 / FR‑4 / 1.6 mm / 1 oz / 30 × 80 mm；表面工艺与阻焊颜色按常规工艺即可。焊盘网络经核验无遗漏，38 个空焊盘全部为芯片 NC 脚。

## 文档索引

- [`Agent.md`](Agent.md)：项目技术要点、布局与布线决策、DRC/飞线收敛记录。
- [`DEBUG_OPERATION.md`](DEBUG_OPERATION.md)：接口说明、首装上电/充电测试、ESP‑IDF 烧录、串口命令、故障排查。
- [`docs/PCB_ANNOTATION_SPEC.md`](docs/PCB_ANNOTATION_SPEC.md)：丝印与功能分区标注规范。
- [`docs/ACCEPTANCE.md`](docs/ACCEPTANCE.md)：开源交付目标验收表。
- [`skills/biomimetic-butterfly-engineering/`](skills/biomimetic-butterfly-engineering/README.md)：仿生扑翼蝴蝶工程级 Skill（SKILL.md + 7 篇 references + 4 个闸门 17 条判据 + 9 个回归测试 + 案例）。
- `firmware/cyberbrick_tx/README.md`：CyberBrick 遥控中继（MicroPython）部署说明。

## 说明与限制

- `promo-video/` 只保留源码；`node_modules/`、渲染产物与字体/音频/图片素材不纳入版本库，成片可在 GitHub Releases 获取。
- 未附带 3D 模型库、EDA 工程在线依赖；制造文件与核查数据已固化在仓库内，测试可离线复现。
- 本项目为开源硬件/软件参考设计，打样与装配请自行复核工艺参数；按 MIT 许可证提供，不附带任何担保。

## 许可证

本项目采用 MIT 许可证，详见 [LICENSE](LICENSE)。
