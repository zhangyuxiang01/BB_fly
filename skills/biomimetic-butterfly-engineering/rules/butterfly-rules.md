# BF-* 工程规范（人工版）

> 机器可读阈值见 `butterfly-rules.json`。`BF-DLV / BF-NET / BF-CLR / BF-PWR` 由 `tools/*_gate.py` 自动检查（17 条）；`BF-BASE / BF-PCB / BF-DOC` 为人工复核红线，不在闸门脚本内。

## 一、人工复核红线

| 编号 | 规则 | 判定 | 依据 |
|---|---|---|---|
| `BF-BASE` | 唯一打样基准为 `Biomimetic_Butterfly`（uuid `8a24ffd44fd7491a951bb7fb77aced13`）与 `hardware/Biomimetic_Butterfly_v7_FINAL_*`；`v2`（117 器件）是未收敛优化分支，不得作为打样依据 | 交付目录/文件前缀 | `Agent.md` §10.5/§12 |
| `BF-PCB-01` | 任何走线/过孔/坐标改动后，必须先 `eda.pcb_PrimitivePour.rebuildAllCopperRegions()` 再跑 `run_drc`/`get_unrouted` | 重新铺铜后严格 DRC `state=passed`、`totalCount=0` | `Agent.md` §10.5 |
| `BF-DOC-01` | 文档/采购/调试中的位号一律以最终 BOM 为准：`U17` 充电、`U18` 光耦、`Q10` 高边（网络 `Q8_G`）、`R46` 采样；早期 `U14/U13/Q8/R31` 只作历史对照 | 交叉核对 `hardware/*_BOM_UTF8.csv` | `Agent.md` §14.3 |
| `BF-DLV-07` | 导出先落 `C:/Users/28584/AppData/Local/Temp/bfly_export/` 再复制到 `hardware/`，逐项校验大小与条目数 | 复制后文件存在且大小 >0 | `Agent.md` §14.2 |
| `BF-CLR-04` | 功率电感 `L2` 本体投影 (398.6,603.3)–(851.4,1016.7) mil 周边禁止摆 0402；R27–R30 与本体间距 ≥58.9 mil | 3D 包围盒 + 手工复核 | `Agent.md` §10.1 |
| `BF-PCB-02` | 严禁在 DRC≠0 或飞线≠0 时宣称可打样；不得直写 `E:` 盘后未校验即交付 | 交付前复验 | §2 红线 |

## 二、自动闸门规则（与 `butterfly-rules.json` 同步）

### BF-DLV 交付物完整性（`tools/deliverable_gate.py`）

| 编号 | 规则 | 阈值 | V7 实测 |
|---|---|---|---|
| `BF-DLV-01` | Gerber 18 条目，含 4 铜层 / 丝印 / 阻焊 / 钢网 / 板框 / 钻孔 / 飞针 | 18，必需 10 项 | 18 ✓ |
| `BF-DLV-02` | BOM 行数、数量合计、位号唯一 | 61 / 125 / 125 | 61 / 125 / 125 ✓ |
| `BF-DLV-03` | Pick&Place 125 行且位号集合 = BOM | 125 | 125 ✓ |
| `BF-DLV-04` | 元器件主表 125 行且位号集合 = BOM | 125 | 125 ✓ |
| `BF-DLV-05` | 版本丝印 `BFLY-FCS V7.0` / `REV7.0 4L1.6`，无 `V1.0` / `REV1.0` | 存在/禁止列表 | ✓ |
| `BF-DLV-06` | NC 空焊盘数量 | 38 | 38 ✓ |

### BF-NET 网表一致性（`tools/netlist_gate.py`）

| 编号 | 规则 | 阈值 | V7 实测 |
|---|---|---|---|
| `BF-NET-01` | 最终 Protel2 网表规模 | 96 网络 / 421 引脚 | ✓ |
| `BF-NET-02` | 与原理图网表逐引脚差异 | 0 | 0 ✓ |
| `BF-NET-03` | 与 PCB 网表逐引脚差异 | 0 | 0 ✓ |
| `BF-NET-04` | `VBAT_ADC = {C15-1, R9-2, U1-4, R10-1}`；`R9-1∈VBAT`；`R10-2, C15-2∈GND` | 拓扑 | ✓ |

### BF-CLR 装配间隙（`tools/clearance_gate.py`）

| 编号 | 规则 | 阈值 | V7 实测 |
|---|---|---|---|
| `BF-CLR-01` | U1/U3 同层且 3D 碰撞 0 | 0 | 0 ✓ |
| `BF-CLR-02` | Y 向净空 44.194 mil = 1.1225 mm，且 ≥0.20 mm | 44.194 mil / 0.20 mm | ✓ |
| `BF-CLR-03` | U3 `(19.304,54.102)` mm 180° Top；U1 `(14.605,69.596)` mm Top | 坐标 | ✓ |

### BF-PWR 电池采样（`tools/battery_gate.py`）

| 编号 | 规则 | 阈值 | V7 实测 |
|---|---|---|---|
| `BF-PWR-01` | BOM R9/R10 `100kΩ`、C15 `100nF` | 值 | ✓ |
| `BF-PWR-02` | 固件 `(TOP+BOT)/BOT` | 2.0 | ✓ |
| `BF-PWR-03` | 满充 4.35 V → ADC 2.175 V 且 <3.3 V | 2.175 V | ✓ |
| `BF-PWR-04` | 阈值 4.35 / 3.75 / 3.50 / 3.35 V 严格单调递减 | 单调 | ✓ |

## 三、历史反例（实测）

1. **U1/U3 重叠 10.81 mil（0.274 mm）**：DRC 不报（焊盘无重叠），但外壳干涉；通过 U3 下移 20 mil + 重布解决，最终 1.1225 mm。
2. **R27–R30 被 L2 本体压住 19.7 mil（0.50 mm）**：电感中部无焊盘，DRC 不报；整体右移至 930/1010 mil 一带后间距 58.9–138.9 mil。
3. **版本丝印回退**：U3 手动移动后丝印回到 `V1.0`，交付前闸门 `BF-DLV-05` 拦截并改回 `V7.0`。
4. **改线后 DRC 假阳性**：未 `rebuildAllCopperRegions()` 导致 Safe Spacing 报 78 项；重铺后归零。
5. **导出 `SAVE_FAILED`**：直写 E 盘静默失败；改临时目录 + 复制后 4 件文件大小可校验。
6. **VBAT_ADC 缺引脚**：网表只比网络名会漏；逐引脚比对抓到 `U1-4` 等 4 引脚拓扑。
