# Biomimetic_Butterfly v7 详细元器件表

## 一、核查结论与制造数据

本表依据 2026-12-27 最终核查通过的在线工程 `X-Hub/Biomimetic_Butterfly v7`（工程 uuid `2c679fad7119476ea927c740ae70489d`）导出数据整理，来源为 `Biomimetic_Butterfly_v7_FINAL_BOM.csv`、`Biomimetic_Butterfly_v7_FINAL_PickAndPlace.csv`、`Biomimetic_Butterfly_v7_FINAL_Netlist.net`，以及原理图 P1 / P2_POWER_PROT 与 PCB1 的实时检查结果。

- 原理图与 PCB 位号一致：125 / 125（无重复、无缺漏）；网表逐引脚比对 421 引脚 / 96 网络，差异 0。
- 原理图 DRC：P1 与 P2 均为 0 error（175 条 warning 为网格与命名类提示）。
- PCB 严格 DRC：`passed`，0 error / 0 warning / 0 飞线；覆铜 2 处（Bottom 与 Inner1，均为 GND）；4 层板 Top / Inner1 / Inner2 / Bottom，1.6 mm，1 oz。
- 器件总数 125，焊盘 467，走线 3700，过孔 479，功能文字标注 20 条；顶层 Top 40 个、底层 Bottom 85 个；17 个功能分区；封装 31 种；器件型号 60 种（BOM 61 行物料）。
- 38 个空网络焊盘全部为芯片 NC 引脚：U1 4 个、U2 10 个、U3 16 个、U5 1 个、U6 2 个、U19 1 个、U20 1 个、J9 3 个。
- 本轮核查发现并修正：PCB 丝印版本文字由 `BFLY-FCS V1.0` / `REV1.0 4L1.6` 更新为 `BFLY-FCS V7.0` / `REV7.0 4L1.6`，修正后复验严格 DRC 0、飞线 0。
- 唯一遗留 3D 外形提示：U1（ESP32-S3-WROOM-1 模块外形包围盒）与 U3（CH9102X QFN 5×5 mm）同层投影重叠 10.81 mil（0.274 mm），焊盘无重叠、DRC 不报；贴片前以干摆 + 0.20 mm 塞尺确认金属罩与芯片实体间隙。

V7 实际位号与早期文档对照（早期 `Agent.md` / `DEBUG_OPERATION.md` 部分段落使用旧编号，采购与贴片以本表为准）：

| 电路功能 | V7 最终位号 | 早期文档位号 |
|---|---|---|
| 1S 线性充电管理 LGS4056HEP-4.35 | U17 | U14 |
| 四通道光耦 TLP281-4 | U18 | U13 |
| 整机高边负载开关 AO4407A | Q10 | Q8（网络名仍为 Q8_G） |
| 舵机电流采样 10mΩ 2512 | R46 | R31 |

## 二、功能分区统计

按 125 个器件的电路作用归类（统计来源：`summarize_data.py agg`，按「功能分区」分组 count）：

| 功能分区 | 数量 | 功能分区 | 数量 |
|---|---|---|---|
| 6V 升压 | 22 | 摄像头电源 | 16 |
| 主控与无线 | 12 | 电源转换 | 11 |
| 灯带与状态灯 | 10 | 舵机驱动 | 8 |
| 充电管理 | 7 | 姿态传感 | 5 |
| USB 转串口 | 5 | 电源与开关 | 5 |
| 信号隔离 | 5 | 电流检测 | 4 |
| 接口 | 4 | 舵机接口 | 4 |
| 电池检测 | 3 | 遥控接口 | 3 |
| 摄像头接口 | 1 | 合计 | 125 |

## 三、125 器件详细明细表

完整列出 125 个器件的位号、功能分区、型号、参数/值、封装、贴装层、中心坐标（mm，原点为板左下角，板框 30 × 80 mm）、旋转角、立创料号、主要网络与电路作用。数据来源：`component_master_utf8.csv`（由最终 BOM、Pick&Place 与网表合并生成）。

## 四、最终打样文件与关键器件资料

最终打样文件均位于 `E:\work\Biomimetic_Butterfly\hardware\`：

| 文件 | 大小 | 说明 |
|---|---|---|
| Biomimetic_Butterfly_v7_FINAL_Gerber.zip | 322,061 B | 18 条目，4 铜层 + 丝印/阻焊/钢网/板框/钻孔/飞针测试 |
| Biomimetic_Butterfly_v7_FINAL_BOM.csv | 9,906 B | 61 行物料 / 125 器件，EDA 原生 UTF-16 LE + TSV |
| Biomimetic_Butterfly_v7_FINAL_PickAndPlace.csv | 50,946 B | 125 行坐标，EDA 原生 UTF-16 LE + TSV |
| Biomimetic_Butterfly_v7_FINAL_Netlist.net | 135,422 B | Protel2，96 网络 / 421 引脚 |
| Biomimetic_Butterfly_v7_FINAL_BOM_UTF8.csv | — | 同上 BOM 的标准 UTF-8 逗号 CSV，便于 Excel 打开 |
| Biomimetic_Butterfly_v7_FINAL_PickAndPlace_UTF8.csv | — | 同上坐标的标准 UTF-8 逗号 CSV |

关键器件资料链接（来自最终 Pick&Place Datasheet 字段）：U15 TPS61088RHLR、L2 MWSA1004-1R0MT、U16 INA180A2IDBVT、U17 LGS4056HEP-4.35、U18 TLP281-4、C1 CL05A106MP5NUNC 等，详见数据源 `component_master_utf8.csv` 的 Datasheet 列。
