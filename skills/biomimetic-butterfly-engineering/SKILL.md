---
name: biomimetic-butterfly-engineering
description: 仿生扑翼蝴蝶工程级 Skill（渐进式按需加载版）：覆盖 1S 供电 4 层 30×80 mm PCB、ESP32-S3 飞控固件、3D 打印机械件与嘉立创打样交付。Phase 0-4 强制暂停门禁与回执模板、BF-* 机器可读判据与 4 个可运行闸门（交付物/网表/3D 间隙/电池分压）、5 级实机验证、打样导出防坑与只读审计模式。
---

# SKILL: 仿生扑翼蝴蝶工程级全流程规范（v0.1.0 精简核心）

> 定位：面向「1S 锂电 + ESP32-S3 + 4 路舵机扑翼」的仿生扑翼飞行器，把硬件方案 / 4 层 PCB / 固件 / 机械件 / 打样交付 / 实机验证编译为 AI 可执行的工程门禁、可运行闸门与只读审计。人工规范见 `rules/butterfly-rules.md`，机器判据见 `rules/butterfly-rules.json`。

## 0. AI 强制执行纪律与回执模板（最高优先级）

1. **逐阶段暂停**：严格按 `Phase 0 → 1 → 2 → 3 → 4` 推进，**每完成一个 Phase 必须暂停**并输出下方回执，等用户确认后才进下一阶段；严禁跨阶段自动改布局、布线、导出制造文件或改写原理图。
2. **禁止口头宣称通过**：任何“DRC 0 / 飞线 0 / 可打样 / 通过验收”的结论，**必须贴出工具真实输出**（`tools/audit_all.py --out` 的 `passed` 与 `summary`，或 `gate_common` 对应闸门 JSON）；未贴输出视为未完成。
3. **按需加载参考模块（省 Token、零遗漏）**：执行对应环节前先读下表对应文档，无需一次加载全部长细则。

| 触发场景 | 必读模块 | 涵盖内容 |
|---|---|---|
| 改电源树、充电/升压/高边/电流采样、算分压与阈值、调堵转保护 | `references/power_1s.md` | 1S 720mAh 100C、LGS4056HEP-4.35 充电、TPS61088→6.0V、Q4 舵机总开关、INA180 采样、R9/R10 分压比 2.0、固件电流常数 |
| 布局、布线、铺铜、改器件坐标、修 DRC/飞线、核对 U1/U3 间隙 | `references/pcb_4layer.md` | 30×80 mm / 4 层 1.6 mm 1 oz、5 mil 规则、12/6 mil 过孔、A* 重布、3D 本体间隙、版本丝印、丝印锚点 |
| 改固件、加串口命令、调状态机/混控、接遥控源、改 Web 控制台 | `references/firmware_arch.md` | ESP-IDF 模块表、引脚表、200 Hz 主循环、DISARMED→ARMED→FLYING→FAILSAFE、ESP-NOW>iBUS>WEB、串口命令表 |
| 改 3D 打印件、调 STL 尺寸、算装配净空、选打印参数 | `references/mechanical_3d.md` | 舵机支架 40.5×20.2×40 mm、电池仓 66×18×7.3 mm、trimesh 参数化、PETG/PLA+ 打印参数 |
| 导出 Gerber/BOM/PnP/网表、写丝印、上传嘉立创下单、生成 Word 元件表 | `references/manufacture_ccl.md` | 18 条目 Gerber、UTF-16 TSV 坑、SAVE_FAILED 绕行、位号 V7 对照、NC 焊盘、打样参数与下单检查 |
| 实板上电、烧录、地面测试、排障、首飞前检查 | `references/bringup_5level.md` | L1 目视 → L2 断电测阻 → L3 首次上电电压 → L4 烧录与通信 → L5 执行器/系留联调，含通过判据与常见故障 |
| 整理仓库、写 README/验收表、连续 Commit、发公开仓库 | `references/repo_release.md` | 四组开源交付要求、中文 README 必备段落、≥3 可运行测试、按真实时间回填提交、匿名公开性校验 |
| 只看不改：审板 / 查错 / 评估能否打样 / 复核网表一致性 | 本文件 §4「只读审计模式」 | 闸门命令行、P0/P1/P2 结论分级、每条的位号/网络/坐标 + 整改动作 |

```markdown
### [Phase X 完成回执]
- 核心动作：<已完成事项、关键位号/网络/文件>
- Gate 核对：<逐项 PASS / FAIL 及依据>
- 工具实测（Phase 4 必填）：<audit_all.py 的 passed / summary；或单闸门 JSON 关键字段>
- 阻塞/待确认：<无 / 具体项>
- 状态：已暂停，等待确认进入下一阶段。
```

## 1. Phase 0–4 主流程与强制退出门禁

先区分任务：只要求“审板/核对/评估能否打样”时走 §4 只读模式，**不**改工程；要求“改板/布线/导出”才进主流程。改板以 `Agent.md` 最新章节 + `hardware/` 实际 BOM 位号为准，避免带入 v2 优化分支或早期文档的旧位号（U14/U13/Q8/R31）。

| 阶段 | 核心动作 | 退出门禁（未通过禁入下阶段） |
|---|---|---|
| **Phase 0 方案锁定与防呆** | 锁定 1S 供电拓扑（充电→开关→升压→舵机/5V→3V3）、板框 30×80 mm、接口定义、V7 位号表；核对寄存器/分压/阈值、极性器件（Type-C CC 5.1k、光耦方向、MOS 管 S/D）；确认基准工程为 `Biomimetic_Butterfly`（uuid `8a24ffd44fd7491a951bb7fb77aced13`）而非 v2 | 供电树与 96 网络命名无歧义？分压比/ADC 量程已算并写入 `bfly_config.h`？位号与 BOM 对照无冲突？基准工程已确认？ |
| **Phase 1 布局（禁画线）** | 结构件（U6 Type-C、U7 PH2.0、SW1/SW2、U8–U12 舵机排座、J9 摄像头、U1 天线出板）→ 功率（L2/U15/U17/Q4/Q10）→ U1 → U3/IMU/光耦 → 0402 簇；器件四向旋转消交叉，功率电感四周留装配净空 | 2D 焊盘无同层重叠？3D 本体碰撞 0（U1/U3 ≥0.20 mm 净空）？L2 本体下方无 0402？天线/接口未出框？ |
| **Phase 2 叠层与地孔** | 锁定 4 层：Top / Inner1 / Inner2 / Bottom，1.6 mm 1 oz；Inner1 + Bottom 全板 GND 覆铜；过孔 12/6 mil；板边 ≥10 mil；Type-C/光耦/舵机/电源各自扇出与回流孔就位 | 叠层与地平面已定？高电流网络（BAT_RAW/VSERVO_RAW）已加宽到 10–12 mil？过孔未压异网焊盘？ |
| **Phase 3 布线** | 先电源（VBAT/BAT_RAW/VSERVO_RAW/V6/5V/3V3）再 USB/IMU/光耦/舵机/灯带；执行 §2 红线；改线后**必须** `rebuildAllCopperRegions()` 再跑 DRC；A* 辅助后人工复核锐角与碎段 | 飞线 0？换层点已做净距预检？未出现穿过阻容本体的走线？ |
| **Phase 4 清理、铺铜与交付** | 丝印批量复核（位号 0 压焊盘/0 互叠/0 出框/0 镜像，版本丝印 `BFLY-FCS V7.0` / `REV7.0 4L1.6`）→ 重铺铜 → 严格 DRC → 导出 Gerber/BOM/PnP/Netlist → 更新 `hardware/` 与 Word 元件表 → 绿灯放行 `tools/audit_all.py` | 严格 DRC 0 error / 0 warning / `state=passed`？飞线 0？`audit_all.py` 17/17 PASS 并贴输出？导出文件与 BOM 位号一致？ |

## 2. 全局工程红线（常驻，违反即返工）

1. **基准唯一**：打样只认 `Biomimetic_Butterfly` 工程与 `hardware/Biomimetic_Butterfly_v7_FINAL_*`；`v2` 是未收敛优化分支，禁止把 v2 数据当打样依据（`BF-BASE`）。
2. **3D 本体净空优先于 DRC**：焊盘间距合规≠能贴片。改布局后必须按 `3D Model Transform` 包围盒复核同层器件碰撞（`BF-CLR-01/02`），U1/U3 净空下限 0.20 mm（当前 1.1225 mm）；功率电感 L2 本体下方禁止摆 0402（`BF-CLR-04`）。
3. **改线必重铺铜再查 DRC**：任何走线/过孔/坐标改动后，先 `eda.pcb_PrimitivePour.rebuildAllCopperRegions()` 再 `run_drc` / `get_unrouted`，否则会出现假性 Safe Spacing 违规（`BF-PCB-01`）。
4. **位号以最终 BOM 为准**：充电 `U17`、光耦 `U18`、高边 `Q10`（网络仍 `Q8_G`）、舵机采样 `R46`；早期文档的 U14/U13/Q8/R31 仅作历史对照，改板/写文档/采购前必须核对 `hardware/*_BOM_UTF8.csv`（`BF-DOC-01`）。
5. **导出先落临时目录再复制**：EDA 直写 `E:` 盘常报 `SAVE_FAILED`；必须先导出到 `C:/Users/28584/AppData/Local/Temp/bfly_export/` 再复制进 `hardware/` 并逐项校验大小/条目（`BF-DLV-07`）。
6. **丝印版本号不可回退**：每轮最终版丝印必须是 `BFLY-FCS V7.0` / `REV7.0 4L1.6`；用户手工移动器件后曾出现版本号被恢复成 V1.0 的情况，交付前用闸门复核（`BF-DLV-05`）。
7. **网表三方一致**：原理图网表 `final-check/sch_netlist.net`、PCB 网表 `final-check/pcb_netlist.net`、最终 Protel2 网表三者 96 网络 / 421 引脚逐引脚 0 差异；`VBAT_ADC = {C15-1, R9-2, U1-4, R10-1}`（`BF-NET-01..04`）。
8. **不可宣称“可打样”的情形**：DRC ≠ 0、飞线 ≠ 0、未重铺铜、丝印旧版本、BOM/坐标未重新导出、`audit_all.py` 未通过——任一命中即禁止宣称。

## 3. 五级实机验证（L1 → L5，逐级放行）

| 级别 | 内容 | 通过判据 |
|---|---|---|
| **L1 目视与装配** | 核对丝印版本、位号、极性：Q10/L2/U17/U18 方向、Type-C、J9 针序；U1/U3 间隙目视（干摆 + 0.20 mm 塞尺） | 与 `PickAndPlace_UTF8.csv` 坐标/旋转一致，无压焊盘、无镜像 |
| **L2 断电测阻** | 万用表二极管/电阻档：VBAT-GND、V6-GND、5V-GND、3V3-GND、VSERVO-GND 无短路；采样点对地不为 0 Ω | 各轨对地电阻 >100 Ω（电容充电后稳定），无 <10 Ω 短路点 |
| **L3 首次上电** | 限流 0.3–0.5 A 直流源接 VBAT：测 3V3≈3.3 V、5V≈5.0 V、V6≈6.0 V；测 `VBAT_ADC` 分压比 2.0（4.35 V→≈2.175 V）；SW2 开/关观察 Q10 后 VBAT_SW 通断；插 Type-C 观察充电指示与截止 4.35 V | 三轨在 ±5%，分压比 2.0±0.05，空载电流符合预期，无发烫 |
| **L4 烧录与通信** | `idf.py build flash monitor`（CH9102X 115200）；串口 `help/status/batt/curr/imu`；I2C 扫到 MPU6050 @0x68；WiFi `Butterfly-XXXX` + `http://192.168.4.1` | `status` 正常输出、电压/电流读数合理、Web 遥测 20 Hz 更新 |
| **L5 执行器与系留** | `servo 0 1520` 中位、四路舵机逐路 900–2100 µs 限幅；`arm` 后油门加至 1.5 Hz 低频扑翼；人为堵转触发 `curr≥4.5 A 持续 120 ms` → 断电并锁定；遥控源 ESP-NOW/i6X/Web 切换 | 四舵机方向正确、堵转 1 s 内断电、`stall_trips` 递增、失控保护收油门；L5 通过后方可外场试飞 |

详细步骤、常见故障与回退见 `references/bringup_5level.md`。

## 4. 只读审计模式（Audit Mode，不改图、不改文件）

当用户只说「**审板 / 查错 / 核对一遍 / 能否打样 / 验收**」时：

1. **只读执行**：`python tools/audit_all.py --root <项目>`（或分项 `deliverable_gate.py` / `netlist_gate.py` / `clearance_gate.py` / `battery_gate.py`）→ 输出 `passed`、`summary`、逐条 `checks`；`--out` 只写报告文件，不改工程与 `hardware/`。
2. **证据优先**：闸门读取 `hardware/*`、`final-check/*`、`firmware/main/bfly_config.h`；证据文件缺失或与 EDA 实时不一致时，明确写“证据缺口”，不得脑补通过。
3. **三级结论**：每条问题必须带 **规则号 + 位号/网络/坐标 + 整改动作**：
   - **P0 必改（放行阻断）**：DRC≠0 / 飞线≠0 / 3D 碰撞 / 旧版本丝印 / 网表不一致 / 无网表封装 / 3D 重叠导致无法贴片。
   - **P1 工艺与可靠风险**：未重铺铜、功率走线未加宽、电感下方摆件、采样 RC 缺失、V1 位号混用、导出绕行缺失。
   - **P2 优化与文档**：锐角/碎段清理、丝印美观、文档旧位号对照、README 证据补齐。

## 5. 交付闸门与命令速查

```bash
# 全部闸门（4 组 17 条，PASS 退出 0）
python tools/audit_all.py --root E:/work/Biomimetic_Butterfly --out final-check/skill_audit.json

# 单个闸门
python tools/deliverable_gate.py --root E:/work/Biomimetic_Butterfly   # BF-DLV-01..06
python tools/netlist_gate.py     --root E:/work/Biomimetic_Butterfly   # BF-NET-01..04
python tools/clearance_gate.py   --root E:/work/Biomimetic_Butterfly   # BF-CLR-01..03
python tools/battery_gate.py     --root E:/work/Biomimetic_Butterfly   # BF-PWR-01..04

# 回归测试（9 项：4 份黄金报告 + 汇总 + 6 个负向样本）
cd skills/biomimetic-butterfly-engineering && python -m unittest discover -s tests -v
```

对应关系：`BF-DLV` 交付物完整性；`BF-NET` 网表一致性；`BF-CLR` 装配间隙；`BF-PWR` 电池采样与固件阈值；`BF-PCB` / `BF-DOC` / `BF-BASE` 为人工复核红线（见 `rules/butterfly-rules.md`）。

## 6. 反例清单（实测踩过，禁止重犯）

- **DRC 0 但不可贴片**：U1/U3 3D 本体重叠 10.81 mil、R27–R30 被 4 mm 高电感 L2 压住 19.7 mil——焊盘不重叠所以 DRC 不报，必须靠 3D 包围盒检查。
- **丝印版本被回退**：移动 U3 后版本丝印从 V7.0 回到 V1.0；交付前必须复核（`BF-DLV-05`）。
- **改线后不重铺铜**：直接跑 DRC 会报大量假性 Safe Spacing，先 `rebuildAllCopperRegions()`。
- **EDA 直写 E 盘失败**：`SAVE_FAILED` 静默返回 false，文件没落盘；必须走临时目录再复制。
- **原理图/PCB 网表看似一致但引脚漏**：需按网络逐引脚比对，不能只比网络名数量；`VBAT_ADC` 缺一个引脚会让分压读数整体偏大。
- **分压比与固件阈值不联动**：改了 R9/R10 或 `VBAT_FULL_V` 必须同步改阈值与 ADC 上限校验，否则满电超 3.3 V 量程或提前截止。
- **v2 分支文件混入交付**：v2 117 器件、未收敛，禁止把 v2 的 Gerber/BOM/坐标当最终版。
