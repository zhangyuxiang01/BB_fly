# 嘉立创打样与制造文件交付（manufacture_ccl）

> 目标：`hardware/` 只留最终版；每轮导出后跑 `tools/deliverable_gate.py` 复核。

## 1. 打样参数（下单页照填）

| 项 | 值 |
|---|---|
| 层数 | 4 |
| 板尺寸 | 30 × 80 mm（圆角 45 mil） |
| 板材 / 厚度 | FR-4 / 1.6 mm |
| 铜厚 | 1 oz |
| 最小线宽 / 间距 | 5 mil / 5 mil（焊盘间距 6 mil） |
| 过孔 | 0.3 / 0.6 mm（12/6 mil）通孔 |
| 表面工艺 / 阻焊 | 常规喷锡 / 绿色（或按需） |
| 电子档 | `Biomimetic_Butterfly_v7_FINAL_Gerber.zip` |

## 2. 最终交付文件（`hardware/`）

| 文件 | 大小 | 说明 |
|---|---|---|
| `Biomimetic_Butterfly_v7_FINAL_Gerber.zip` | 320,800 B | 18 条目：Top/Bottom/Inner1/Inner2 + 丝印/阻焊/钢网 + 板框 + 钻孔 + 飞针 + 下单必读 |
| `..._FINAL_BOM.csv` / `_BOM_UTF8.csv` | 9,906 / 5,391 B | 61 行物料 / 125 器件 |
| `..._FINAL_PickAndPlace.csv` / `_UTF8.csv` | 50,950 / 21,514 B | 125 行贴装坐标 |
| `..._FINAL_Netlist.net` | 135,422 B | Protel2，96 网络 / 421 引脚 |
| `Biomimetic_Butterfly_v7_详细元器件表_最终版.docx` | 37,746 B | 125 器件主表（功能分区/料号/坐标/电路作用） |

Gerber 18 条目清单：`Gerber_TopLayer.GTL`、`Gerber_BottomLayer.GBL`、`Gerber_InnerLayer1.G1`、`Gerber_InnerLayer2.G2`、`Gerber_TopSilkscreenLayer.GTO`、`Gerber_BottomSilkscreenLayer.GBO`、`Gerber_TopSolderMaskLayer.GTS`、`Gerber_BottomSolderMaskLayer.GBS`、`Gerber_TopPasteMaskLayer.GTP`、`Gerber_BottomPasteMaskLayer.GBP`、`Gerber_BoardOutlineLayer.GKO`、`Gerber_DocumentLayer.GDL`、`Gerber_DrillDrawingLayer.GDD`、`Drill_PTH_Through.DRL`、`Drill_NPTH_Through.DRL`、`Drill_PTH_Through_Via.DRL`、`FlyingProbeTesting.json`、`PCB下单必读.txt`。

## 3. 导出流程与坑

1. **EDA 直写 `E:` 盘失败**：`saveFileToFileSystem` / 语义 `eda_export` 直写项目盘常返回 `false / SAVE_FAILED`。绕行：先导出到 `C:/Users/28584/AppData/Local/Temp/bfly_export/`，再复制到 `hardware/`，逐项核对文件大小与条目数。
2. **BOM / Pick&Place 编码坑**：EDA 原生导出是 **UTF-16 LE + Tab 分隔**，扩展名却是 `.csv`；不要直接 Excel 双击乱码。统一另生成 `_UTF8.csv`（UTF-8 BOM + 逗号）供测试与阅读。
3. **导出后必须改名**：语义导出默认文件名 `Export_BOM.csv`、`Pick_Place.csv`、`netlist.net`、`Gerber_PCB1_<日期>.zip`，统一改为 `Biomimetic_Butterfly_v7_FINAL_*`。
4. **Word 表数据链**：`final-check/component_master.json` ← `tools/build_master_table.py`（从 BOM/PnP/Netlist 生成）→ `tools/build_bom_html.py` → HTML → docx。任何位号/坐标变更后重跑前两步再转 Word。
5. **`.docx` 被 WPS 占用**：无法覆盖时输出到新文件名（如 `_最终版.docx`），或关闭 WPS 后重试。

## 4. 位号对照（V7 最终 BOM 为准）

| 功能 | V7 位号 | 早期文档 |
|---|---|---|
| 1S 充电 LGS4056HEP-4.35 | `U17` | U14 |
| 四通道光耦 TLP281-4 | `U18` | U13 |
| 整机高边开关 AO4407A | `Q10`（网络仍 `Q8_G`） | Q8 |
| 舵机电流采样 10 mΩ 2512 | `R46` | R31 |

采购、贴片、调试、写文档一律以 `hardware/Biomimetic_Butterfly_v7_FINAL_BOM_UTF8.csv` 为准。

## 5. 丝印与版本

- 版本丝印：`BFLY-FCS V7.0`、`REV7.0 4L1.6`（不可回退为 V1.0 / REV1.0）。
- 21 条功能分区/接口标注 + 125 位号丝印：0 压焊盘 / 0 互叠 / 0 出框 / 0 镜像；0402/0603 字号 32 mil、线宽 5 mil，其余 45/6 mil。
- J9 旁两行 DVP 引脚说明保留；丝印规范详见 `docs/PCB_ANNOTATION_SPEC.md`。

## 6. 空焊盘（NC）与飞针

- 38 个空焊盘全部是芯片 NC 脚：U1×4（14/28/29/30）、U2×10、U3×16、U5/U6/U19/U20/J9 若干。**不要为了“全部连上”去补网络**。
- `FlyingProbeTesting.json` 随 Gerber 一起上传即可，嘉立创默认飞针测试。
- 下单前最后三件事：① Gerber 解压看一眼顶/底铜与丝印版本；② 确认板框 30×80 mm；③ 表面工艺与层数 Copper 1 oz 不被默认改掉。

## 7. 交付闸门

```bash
python skills/biomimetic-butterfly-engineering/tools/deliverable_gate.py --root .
```

期望：BF-DLV-01..06 全绿（18 条目 / BOM 61 行 125 件 / PnP 125 行 / 主表 125 行 / 版本 V7.0 / NC 38 个）。
