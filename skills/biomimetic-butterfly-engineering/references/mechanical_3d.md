# 机械件与 3D 打印（mechanical_3d）

> 文件：`mechanical/servo_mount.stl`、`mechanical/battery_holder.stl`、`mechanical/butterfly_brackets.scad`、`mechanical/build_stl.py`。

## 1. 件清单

| 文件 | 对象 | 关键尺寸 | 数量 |
|---|---|---|---|
| `servo_mount.stl` | CLS6336HV 舵机支架 | 舵机 40.5 × 20.2 × 40 mm；壁厚 2.5 / 底 2.0；含线窗、散热槽、M3 安装耳 | 4 |
| `battery_holder.stl` | 1S 720 mAh 电池仓 | 内腔 66 × 18 × 7.3 mm（单边 0.4 mm 间隙）；壁厚 2.2 / 底 1.8；总约 70.4 × 38.4 × 11.1 mm，体积约 6.0 cm³ | 1 |
| `butterfly_brackets.scad` | 对应 OpenSCAD 源码 | 参数化 66 × 18 × 7.3 mm + PH2.0 出线缺口 | — |

电池仓细节：+X 侧 PH2.0 出线缺口 8.4 × 6.8 mm，−X 侧线材让位槽；两条 20 mm 魔术贴穿带槽；M3 侧耳；四角加强筋。

## 2. 参数化重建

```bash
pip install numpy trimesh manifold3d   # 仅重建 STL 时需要
python mechanical/build_stl.py         # 重新生成 servo_mount.stl / battery_holder.stl
```

- 改电池或舵机型号时只改 `build_stl.py` 顶部尺寸常量，保持内腔 = 实物外形 + 单边 0.4 mm。
- 生成后检查水密性与体积（`trimesh.load(...).is_watertight`）。

## 3. 打印参数（推荐）

- 材料：PETG 或 PLA+；层高 0.2 mm；壁 4 圈；填充 25%；支撑按需（舵机支架散热槽处）。
- 电池仓需按实际机架孔位试配；伺服支架与机架用 M3 螺丝 + 螺母，预攻牙或自攻。

## 4. 装配顺序与间隙

1. 先装 `U1/U3` 侧 PCB 到机架，目视并用 **0.20 mm 塞尺** 确认 U1/U3 金属罩间隙（设计净空 1.1225 mm）。
2. 舵机装入 `servo_mount`，确认线窗不夹线、散热槽不堵；舵机臂在 1500 µs 中位时左右对称。
3. 电池装入 `battery_holder`，PH2.0 出线走缺口；魔术贴穿带固定；接 `U7` 时注意极性（防反接 Q1 只保护电气，不防机械反插）。
4. 舵机线与 J9 摄像头排线走线避开 L2、U15 磁场与舵机大电流回路。

## 5. 常见问题

- **舵机支架开裂**：壁 2.5 mm 偏薄处改 3.0 mm，或加 M3 金属螺母嵌件。
- **电池仓紧**：优先改长/宽 0.2 mm 而非一次性改大；实测 1S 720 mAh 实际外廓与标称可能差 ±0.3 mm。
- **打印件与 PCB 干涉**：对照 `final-check/component_master.json` 中 U1/U3/L2 的坐标与高度；L2 高 4.0 mm、U1 模组高约 3.1 mm。
