# 4 层板布局布线与装配间隙（pcb_4layer）

> 适用：30 × 80 mm 圆角板（圆角 45 mil）、4 层 1.6 mm 1 oz、125 器件 / 467 焊盘 / 96 网络；基准工程 `Biomimetic_Butterfly`（EDA PCB 文档 `7e2079b300ee5610`）。

## 1. 叠层与工艺参数

| 层 | 层 ID | 用途 |
|---|---|---|
| Top | 1 | 走线 + 接口/主控/功率/连接器（约 39 个） |
| Inner1 | 15 | 信号 + **全板 GND 覆铜** |
| Inner2 | 16 | 信号（A* 重布线主用层） |
| Bottom | 2 | 走线 + **全板 GND 覆铜** + 0402 无源簇（约 86 个） |

- 规则：设计线宽/间距 5 mil、焊盘间距 6 mil、板边 ≥10 mil；过孔统一 **12/6 mil（0.30/0.15 mm）** 通孔（嘉立创 4 层标准工艺）。
- 地：GND 只靠 Inner1/Bottom 双面主覆铜 + 过孔回流；不要为 GND 重复拉线。
- 嘉立创 4 层面经济工艺：1 oz 外层/内层、最小线宽 5 mil、最小过孔 0.3/0.6 mm、喷锡/沉金按需，避免盘中孔不加价。

## 2. 布局要点

- **结构件优先**：U6 Type-C 在底边居中（X=15 mm）；U7 PH2.0、SW2 贴板边便于插拔；U8–U12 舵机排座成排靠边；J9 摄像头 2×9P 直插竖放板右上；U1 天线伸出板顶约 100 mil（2.5 mm）净空。
- **功率区集中**：L2 (625,810) 底层 180°、U15、U17、Q1/Q4/Q10 靠近电池入口；功率环路（L2→U15 SW→V6 电容）面积最小。
- **L2 本体禁布区**：MWSA1004-1R0MT 投影 (398.6,603.3)–(851.4,1016.7) mil，下方/周边禁止摆 0402（R27–R30 必须移到电感右侧 930/1010 mil 一带，距本体 ≥58.9 mil）。
- **背面 0402 功能簇**：电源/充电/升压/采样簇 → LED 灯带簇（J7/J8 旁）→ 光耦/舵机簇 → IMU/CH9102 簇 → U1 去耦簇；禁止再摆均匀 8×10 网格。
- **U1/U3 间隙**：U3 CH9102X 现坐标 `(760, 2130) mil = (19.304, 54.102) mm`、旋转 180°、Top 层；U1 本体内边 `y=2238.013 mil`，U3 外边 `y=2193.819 mil` → **Y 向净空 44.194 mil = 1.1225 mm**，3D 碰撞 0。改布局后必须重算并跑 `tools/clearance_gate.py`（也可看 `final-check/u3_recheck_summary.json`）。
- 丝印锚点：顶层（layer 3）文字锚点是包围盒左上角，底层（layer 4）是右上角；批量移动坐标时按层区分，且 rot=0、mirror=false。

## 3. 布线策略（实测收敛路径）

1. **先电源再信号**：`BAT_RAW`、`VSERVO_RAW` 优先加宽到 10–12 mil；`V6/5V/3V3` 短直；右侧大面积 Top/Bottom 走线区留给电源汇流。
2. **层分工**：Top/Bottom 走本地短连线与扇出；跨区长线放 Inner2；Inner1 除少量信号外保持完整 GND。
3. **换层预检**：过孔按 12/6 mil 外径 + 5–6 mil 净距在网格上预检，不把过孔当点；靠近焊盘的过孔位置手工微调，避免压异网焊盘（`过孔 0 处压异网焊盘`）。
4. **改线必重铺**：任何 `PrimitiveLine.create/delete`、`Via`、`Component` 坐标改动之后，先 `eda.pcb_PrimitivePour.rebuildAllCopperRegions()`，再 `eda_check.run_drc` + `get_unrouted`，否则会出现假性 Safe Spacing。
5. **A* 重布线流程（U3 移动后实操）**：
   - 删除受影响旧线/过孔 → 用 `tools/u3_autoroute.py` 类 A* 在 5 mil 网格上生成路径 → 逐条校验净距 → 写入 → 重铺 → DRC；
   - 残余：重复过孔、GND 断头、端点到焊盘的短桩需手工清；
   - 目标：DRC 0 error / 0 warning，飞线 0；接受少量 A* 微折角（历史遗留 66 处小锐角，未改为避免破坏 DRC=0）。
6. **高电流网络历史**：`BAT_RAW` 57 段 5→10 mil，`VSERVO_RAW` 13 段 5→12 mil；其余密集区 5 mil。

## 4. DRC / 飞线判定与收敛

- 严格 DRC：`eda.pcb_Drc.check(true, false, true)` + `checkDetailed()` → `state: passed`、`totalCount: 0`、`violations: []`。
- 飞线：`get_unrouted`（或 `pcb_Document.getRatlines`）返回 0。
- 本板历史：DRC 11 → 0；飞线 18 → 0；U3 移动后出现 DRC 78（59 间距 + 19 连接）/ 飞线 10，重布后归零。
- 常见假性间距：铺铜未重算（先 rebuild 再查）；过孔贴焊盘（挪过孔或用 Inner2 绕行）；NC 焊盘间距（保留合理 6 mil 规则即可）。
- 空焊盘（无网络）共 38 个：U1×4、U2×10、U3×16、U5/U6/U19/U20/J9 若干，**全部为 NC 脚**，不是漏连（`BF-DLV-06`）。

## 5. 交付前复核清单

- [ ] 严格 DRC 0 error / 0 warning，`state=passed`，飞线 0（贴真实输出）。
- [ ] 同层 3D 本体碰撞 0；U1/U3 净空 ≥0.20 mm（当前 1.1225 mm）。
- [ ] 丝印 125 位号 0 压焊盘 / 0 互叠 / 0 出框 / 0 镜像；版本丝印 `BFLY-FCS V7.0` / `REV7.0 4L1.6`。
- [ ] Gerber 18 条目；BOM/PnP/Netlist 与工程同步导出并复制到 `hardware/`。
- [ ] `python tools/audit_all.py` → 4/4 闸门、17/17 检查通过。
- [ ] 若改过位号/坐标：`final-check/component_master.json`、Word 表、`PickAndPlace_UTF8.csv` 三者一致。
