# ESP32-S3 飞控固件架构（firmware_arch）

> 代码位置：`firmware/main/`（ESP-IDF v5.x，CMake 工程根在 `firmware/`）；遥控中继在 `firmware/cyberbrick_tx/`（MicroPython）。

## 1. 模块表

| 文件 | 职责 | 关键点 |
|---|---|---|
| `bfly_config.h` | 引脚、常量、枚举、共享类型 | 改阈值/引脚只改这里；本文件同时被 `tools/battery_gate.py` 解析 |
| `main.c` | 启动、NVS、串口命令、主循环入口 | 200 Hz 循环在 `flight.c` |
| `flight.c` | 状态机、混控、堵转保护、失控保护 | `LOOP_HZ=200`，`TELEM_HZ=20` |
| `rc.c` / `rc_espnow.c` / `rc_ibus.c` | 遥控源解析与仲裁 | 优先级 ESP-NOW > iBUS > WEB |
| `imu.c` | MPU6050 初始化与姿态 | I2C 400 kHz，地址 0x68 |
| `servo.c` | LEDC 330 Hz / 16 bit / 1520 µs 中位 | 限幅 900–2100 µs |
| `battery.c` | VBAT 采样、舵机电流采样 | ADC1_CH3/CH0，16/8 次平均 |
| `led.c` | 状态灯 + J7/J8 灯带 PWM | 5 kHz / 10 bit |
| `camera.c` | OV3660 DVP 图传 | 640×480，SCCB 复用 I2C |
| `web.c` + `www/` | SoftAP、Web 控制台、WS 遥测、UDP 4210 | 静态资源 `EMBED_TXTFILES` |

## 2. 引脚分配（`bfly_config.h`，与硬件一致）

| 功能 | GPIO | 说明 |
|---|---|---|
| I2C SDA / SCL | 8 / 9 | MPU6050 @0x68，R7/R8 4.7k 上拉 |
| IMU_INT | 10 | 数据就绪（当前轮询） |
| VBAT_ADC | 4 | ADC1_CH3，分压 100k/100k，ratio=2.0 |
| SERVO_CURR | 1 | ADC1_CH0，INA180A2 + 10 mΩ，0.5 V/A |
| SERVO1..4 | 5, 6, 7, 15 | 左翼 / 右翼 / 尾俯仰 / 尾滚转 |
| SERVO_PWR_EN | 16 | Q4 高边（经 Q5 驱动，高有效） |
| IBUS_RX | 18 | UART1 RX 115200 8N1（R12 1k + D2 3.3V 钳位 + R13 100k 下拉） |
| STATUS_LED | 12 | 状态指示 |
| BOOT | 0 | SW1 + 自动下载 Q2/Q3；C16 1 µF + R16 100k |
| UART0 TX/RX | 43 / 44 | CH9102X 调试串口 115200 |
| LED_STRIP1/2 | 13 / 14 | J7/J8 低边 Q6/Q7，PWM 5 kHz |
| CAM_PWR | 19 | Q12 NPN + Q11 P-MOS 高边 |
| CAM_XCLK/PCLK/VSYNC/HREF/PWDN/RESET | 38/17/11/46/2/3 | D7/HREF 用 strapping 脚 GPIO45/46，模组须插紧 |
| CAM_D0..D7 | 39,40,41,42,47,48,21,45 | DVP 8 位并行 |

## 3. 状态机与飞行包线

- 状态：`DISARMED → ARMED → FLYING → FAILSAFE → DISARMED`，另有 `CALIBRATING`。
- 解锁条件：遥控请求 arm、油门 <5%、`Vbat > 3.35 V`、无过流锁定。
- 失控保护：飞行中丢信号 `RC_TIMEOUT_MS=350` → 收油门并锁定。
- 混控：油门映射扑翼频率 `1.5–11.0 Hz`；`roll` 差动、`yaw` 相位偏移、`pitch/roll` 尾翼；IMU 增稳 `assist` 可调；振幅上限 `62°`。
- 舵机：`SERVO_PWM_HZ=330`、`SERVO_NEUTRAL_US=1500`、`SERVO_MIN/MAX_US=600/2500`、安全限幅 `900–2100`。
- NVS 保存 trim/参数；`save` 命令写入。

## 4. 遥控源仲裁

| 源 | 文件 | 说明 |
|---|---|---|
| CyberBrick（默认） | `rc_espnow.c` | 22 字节 CB 包；WiFi AP 固定 channel 1 与 ESP-NOW 匹配；遥控器需刷 `firmware/cyberbrick_tx/` |
| FlySky i6X | `rc_ibus.c` | FS-iA6B/iA10B iBUS 32 字节帧，UART1 115200；遥控器设 IBUS 输出 |
| 手机 Web / UDP | `web.c` | SoftAP `Butterfly-XXXX` / 密码 `butterfly123` / `http://192.168.4.1`；WS `/ws` 20 Hz；UDP 4210 ASCII |

优先级：ESP-NOW > iBUS > WEB；切源需在 350 ms 内连续有效帧。

## 5. 串口调试命令（CH9102X 115200）

`help / status / arm / disarm / kill / cal / trim <ch 0-3> <us> / save / servo <ch> <us> / neutral / batt / curr / imu / reboot`

- 首板上电建议顺序：`status` → `batt` → `curr` → `imu` → `neutral` → `servo 0 1520`（逐路）→ `arm` 前确认螺旋桨/翼面已卸下或系留。
- `kill` 立即锁定并关舵机电源；测试堵转保护时可用 `curr` 观察阈值。

## 6. 构建与烧录

```bash
cd firmware
idf.py set-target esp32s3
idf.py build
idf.py -p <COM口> flash monitor      # 退出 Ctrl+]
```

- `sdkconfig.defaults` 已含目标与分区配置；`partitions.csv` 定义 NVS/OTA 布局。
- 修改 `bfly_config.h` 的 `VBAT_*` 常量后同步跑 `tools/battery_gate.py`。
- 固件改完若涉及引脚/网络，同步核对 `final-check` 网表与 `Agent.md` 引脚表。

## 7. 测试与限制

- 地面测试与 DEMO：`python tools/bfly_debug.py web`（无硬件时为本地 DEMO 数据，不代表真实飞行）。
- Web 静态页面可离线预览：`tools/bfly_debug.py` 内置静态服务；主色电光蓝、皮肤 A/B/C 见 `docs/web_preview.png`。
- 已知待实测：TLP281-4 330 Hz 上升沿、ESP-NOW 丢包、iBUS 通道反向、Web 80 ms 延迟与 4 客户端上限。
