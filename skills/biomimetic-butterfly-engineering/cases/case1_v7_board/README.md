# Case 1 · Biomimetic_Butterfly V7 终版板

> 真实项目案例：30 × 80 mm 四层仿生扑翼蝴蝶飞控板（V7 终版）。本 Skill 的 4 个闸门与 17 条判据全部以本案例为基准，预期报告归档在 `expected/`。

## 输入（项目仓库内）

| 数据 | 路径 | 用途 |
|---|---|---|
| 最终 Gerber | `hardware/Biomimetic_Butterfly_v7_FINAL_Gerber.zip` | 18 条目检查 |
| 最终 BOM（UTF-8） | `hardware/Biomimetic_Butterfly_v7_FINAL_BOM_UTF8.csv` | 61 行 / 125 器件 / R9·R10·C15 参数 |
| 最终 Pick&Place（UTF-8） | `hardware/Biomimetic_Butterfly_v7_FINAL_PickAndPlace_UTF8.csv` | 125 行位号一致性 |
| 最终网表 | `hardware/Biomimetic_Butterfly_v7_FINAL_Netlist.net` | 96 网络 / 421 引脚 |
| 原理图 / PCB 网表 | `final-check/sch_netlist.net`、`final-check/pcb_netlist.net` | 逐引脚比对 |
| 3D 间隙总结 | `final-check/u3_recheck_summary.json` | U1/U3 碰撞与间隙 |
| 元器件主表 | `final-check/component_master.json` | 位号 / 坐标 / 旋转 |
| 最终 EDA 复验记录 | `final-check/fix_verify.json` | 版本丝印、NC 焊盘数 |
| 固件配置 | `firmware/main/bfly_config.h` | 分压比与电量阈值 |

## 复现命令

```bash
cd skills/biomimetic-butterfly-engineering
python tools/audit_all.py --root ../..            # 期望 exit 0，4 闸门 / 17 检查全过
python -m unittest discover -s tests -v           # 期望 Ran 9 tests ... OK
```

## 预期结果（`expected/`）

| 文件 | 闸门 | 检查 | 关键字段 |
|---|---|---|---|
| `deliverable_gate.json` | BF-DLV | 6 | `entries=18`、BOM 61 行 / qty 125、PnP 125、主表 125、版本 `BFLY-FCS V7.0` / `REV7.0 4L1.6`、NC 38 |
| `netlist_gate.json` | BF-NET | 4 | `nets=96`、`pins=421`、sch/pcb diff 0、`VBAT_ADC=[C15-1,R10-1,R9-2,U1-4]` |
| `clearance_gate.json` | BF-CLR | 3 | `gap_mil=44.194`、`gap_mm=1.1225`、`collisions=0`、U3 `(19.304,54.102)` 180° Top |
| `battery_gate.json` | BF-PWR | 4 | `ratio=2.0`、`adc_full_v=2.175`、阈值 4.35/3.75/3.5/3.35 |
| `audit_report.json` | 汇总 | 17 | `passed=true`、`checks_passed=17`、`failed_gates=[]` |

## 案例的工程含义

- 该板在 V7 收尾阶段经历过：DRC 11→0、飞线 18→0、U3 手动移动后 DRC 78/飞线 10→0、U1/U3 3D 重叠 10.81 mil→净空 1.1225 mm、版本丝印 V1.0→V7.0 回退再修复。`SKILL.md §6 反例清单` 即来自本案例。
- 预期 JSON 是**黄金基线**：若项目后续改版（器件/坐标/阈值变化），必须同步重生成 `expected/*.json` 并更新本 README 与 `references/`，否则 `tests/test_gates.py` 的黄金比对会失败——这是有意的防漂移设计。
