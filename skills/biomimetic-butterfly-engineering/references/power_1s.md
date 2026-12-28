# 1S 供电树与电池采样（power_1s）

> 适用：Biomimetic_Butterfly V7（1S 720 mAh / 3.8 V / 100C，PH2.0）。V7 位号与早期文档对照见 `manufacture_ccl.md`。

## 1. 电源树（单一事实来源）

```text
1S LiPo 720mAh 100C (PH2.0) ── U7 (BAT_RAW)
  ├─ Q1 AOD4185 P-MOS 防反接 ──► VBAT
  ├─ U17 LGS4056HEP-4.35 线性充电（VBUS 来自 U6 Type-C；R33 2k 设充电电流；CHRG/STBY→LED2/LED3）
  ├─ SW2 MK-12D18-G040（SPDT，pin1=GND / pin2=Q8_G / pin3=VBAT；R32 100k 上拉）
  │     └─ Q10 AO4407A 高边总开关（S=VBAT, D=VBAT_SW, G=Q8_G；网络名沿用 Q8_G）
  ├─ VBAT_SW ─► U15 TPS61088 同步升压（L2 1µH MWSA1004-1R0MT）──► V6 = 6.0V
  │     ├─ Q4 AOD4185 舵机高边（S=V6, D=VSERVO_RAW；Q5 SS8050 驱动；SERVO_EN=GPIO16）
  │     │     └─ R46 10mΩ 2W 2512 采样 ─► VSERVO ─► 4× 舵机（U8–U12）
  │     └─ U4 MT2492 Buck（V6→5V）─► CH9102X / iBUS 接收机 / U5 / 灯带 J7/J8 / U18 光耦集电极
  └─ U5 ME6211C33（5V→3V3）─► ESP32-S3 / MPU6050 / 上拉
```

**设计理由**

- 1S 电芯 3.0–4.35 V 低于舵机 6.0–7.4 V 工作区间 → TPS61088 升压到 6.0 V，兼顾效率与 4× CLS6336HV 堵转瞬态。
- 总开关 SW2 只切 Q8_G 弱电信号，8.55 mm 插件开关不承载舵机大电流；Q10 关断后 VBAT_SW 失电，升压与舵机全部掉电、静态电流极低。
- Type-C（U6）CC1/CC2 各 5.1 kΩ 下拉；VBUS 只供充电；D± 接 ESP32-S3 USB，CH9102X 另行桥接 UART0（GPIO43/44）。

## 2. 关键网络与线宽（4 层 1 oz）

| 网络 | 作用 | 布线要求 |
|---|---|---|
| `BAT_RAW` | 电池接口到防反接 | 10 mil（5 mil 起步后加宽，57 段） |
| `VBAT` | 防反接后主电池轨 | ≥10 mil，靠近 Q10/U15 |
| `VBAT_SW` | 经 Q10 后的受控主轨 | ≥10 mil，短直 |
| `VSERVO_RAW` / `VSERVO` | 舵机总电流路径（驱动 4× 舵机，堵转可达数 A） | 12 mil（13 段），采样电阻两端开尔文引出 |
| `V6` | 升压输出 | 短粗，L2→U15 SW 节点面积最小化 |
| `5V` / `3V3` | 数字与模拟供电 | 5 mil 密集区，去耦电容贴脚 |
| `VBAT_ADC` | 分压采样 | 远离 VSERVO/L2，C15 贴 GPIO4 |

## 3. 电池电压采样（BF-PWR-01..04）

- 拓扑：`VBAT ─ R9 100k ─┬─ VBAT_ADC(GPIO4, ADC1_CH3) ─ R10 100k ─ GND`，`C15 100 nF` 并联 R10 到地。
- 分压比 `(100+100)/100 = 2.0`；满充 4.35 V → ADC 2.175 V（<3.3 V 量程）；截止 3.35 V → 1.675 V。
- 固件：`VBAT_DIVIDER_TOP_K=100`、`VBAT_DIVIDER_BOT_K=100`、`VBAT_FULL_V=4.35`、`VBAT_WARN_V=3.75`、`VBAT_CRIT_V=3.50`、`VBAT_CUTOFF_V=3.35`、`VBAT_CELLS=1`。
- 改 R9/R10 或阈值后必跑 `python tools/battery_gate.py`：分压比、ADC 上限、阈值单调性三者联动校验。
- 实测校准：串口 `cal` / Web 整定可改 `vbat_gain`；分压电阻用 1% 精度，采样线远离 L2 与舵机线。

## 4. 舵机电流采样与堵转保护

- `R46`（早期 R31）10 mΩ 2 W 2512 串在 `VSERVO_RAW` 与 `VSERVO` 之间；`U16 INA180A2IDBVT` 增益 50 V/V → **0.5 V/A**（固件 `SERVO_CURR_A_PER_V = 2.0` 为 A/V 倒数）。
- 输出经 `R42 100 Ω + C38 100 nF` RC 滤波到 `GPIO1 (ADC1_CH0)`；ESP32 ADC 在约 **6.2 A** 饱和。
- 判据（`flight.c` 200 Hz 循环）：`servo_curr ≥ 4.50 A` 持续 `120 ms` → 过流，强制 `DISARMED`、`servo_power_enable(false)` 切 Q4，`stall_trips++`；电流 `<1.0 A` 持续 `500 ms` 才清除过流标志。
- 调试：串口 `curr` 实时读数；堵转测试用机械限位，不要用手抓舵机臂（齿轮易损）。
- 若实测误触发：优先提高 `SERVO_STALL_CURRENT_A` 或加长去抖，不要直接取消保护。

## 5. 保护与隔离

- `U18 TLP281-4` 四通道光耦：`OPTO_LED1..4` 经 `R17–R20 330 Ω` 限流；集电极接 5 V，发射极输出 `SERVO1..4`（射极跟随、非反相）。用于隔开 MCU 侧与舵机侧噪声。
- 330 Hz/1520 µs 下发射极上升沿需示波器确认；上升沿过慢可减小 R17–R20 或改推挽驱动（待实测项）。
- 灯带 `J7/J8`（1.25 mm 2P）：1 脚 5 V、2 脚 LED_A/B 低边受控；`Q6/Q7 AO3400`，`R27/R29 100 Ω` 栅极串阻、`R28/R30 10k` 下拉，PWM 5 kHz。
- 摄像头电源 `Q11 P-MOS + Q12 NPN` 开关（`CAM_PWR=GPIO19`）；J9 的 DVP 接口与 SCCB 共用 I²C（GPIO8/9）。

## 6. 上电前自检（与 bringup_5level L2/L3 配合）

1. 断电测 `VBAT`、`VBAT_SW`、`V6`、`5V`、`3V3`、`VSERVO` 对地电阻，任意 <10 Ω 即停止上电排查焊接。
2. 限流 0.3–0.5 A 上电：3V3≈3.3 V、5V≈5.0 V、V6≈6.0 V；VBAT_ADC 分压比实测 2.0±0.05。
3. 拨 SW2 观察 VBAT_SW 与 V6 通断；插 Type-C 观察充电 LED 与电池电压上升。
4. 上电顺序异常（先烧电流、后掉压）优先查 Q10/Q4/L2/U15 电源区连锡与反贴。
