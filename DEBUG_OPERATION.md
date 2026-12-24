# Biomimetic_Butterfly 调试与操作手册

> 适用版本：30 × 80 mm 双面贴装 PCB（1S 720mAh / PH2.0 / Type‑C 充电 / 开关 + 防反插 + 光耦隔离 + 防堵转）
> 固件：ESP32‑S3‑WROOM‑1（ESP‑IDF 5.x）；舵机：PTK 7465 Plus MG‑D 9g 金属舵机（V6=6.0V，中位 1500µs）；遥控：CyberBrick 标准遥控器（默认）/ FlySky i6X（iBUS）/ 手机 Web WiFi。
> 项目根目录：`E:\work\Biomimetic_Butterfly`

---

## 1. 安全须知（通电前必读）

1. **禁止直连 2S 或更高电压**：本板按 1S 锂电（3.0–4.35V）设计，TPS61088 仅升压至 6.0V 给舵机；装错电池会损坏 U14/U15 后级。
2. 电池插头为 **PH2.0 2P**，注意红正黑负；板载 Q1/Q8 防反接，但严禁强行反插。
3. 首次上电建议使用**限流 0.5A 的可调电源**（设为 3.8V）从电池座供电，观察无短路/发烫再接入电池。
4. 舵机功耗大：四颗 PTK 7465 Plus 同时堵转也可能拉高升压输入电流，**调试时务必拆下桨叶/翼片**，防止误动作伤人。
5. Type‑C 充电时请使用 5V/1A 以上适配器；充电管理与电池均无温度保护，充电时不要离开，电池鼓包立即停用。
6. 滑动开关 SW2 只控制 Q8 栅极弱电信号，不要在带电时反复热插拔电池。

---

## 2. 硬件与接口速查

### 2.1 电源与接口

| 项目 | 规格 / 说明 |
|---|---|
| 电池 | 1S 720mAh / 3.8V / 100C，约 16.5g，7.3×18×66mm |
| 电池座 | U7 PH2.0 2P |
| 总开关 | SW2 MK‑12D18‑G040（插件 SPDT 8.55mm）；ON=接入 VBAT，OFF=断开 Q8 负载 |
| Type‑C | U6 16P 贴片；充电 + USB 通信；给 1S 充电截止 4.35V（U14 LGS4056HEP‑4.35） |
| 升压 | U15 TPS61088 + L2 10µH → V6 = 6.0V |
| 舵机供电开关 | Q4 AOD4185 高边，GPIO16 使能（SERVO_EN） |
| 防反接 | Q1 AOD4185（电池输入防反接） |
| 高边负载开关 | Q8 AO4407A（SW2 控制栅极，R32 100k 上拉默认关断） |
| 舵机电流采样 | R31 10mΩ 2W（2512）+ U16 INA180A2（50V/V，0.5V/A → GPIO1 ADC1_CH0） |
| 光耦隔离 | U13 TLP281‑4 四通道，R17–R20 330Ω 限流 |
| 灯带接口 | J7 / J8 1.25mm 2P（GH1.25‑2P），5V 输出，低边 PWM；SW2 断开时无输出 |
| 状态/充电灯 | LED1 状态指示；LED2/LED3 充电/待机指示 |
| 调试串口 | CH9102X（U3）USB 虚拟串口，115200 8N1 |
| 航模接收机 | U12 / iBUS 3P 座（5V/GND/IBUS_RX→GPIO18） |
| 舵机座 | U8–U11 3P 2.54mm 排针（VSERVO 6.0V / GND / PWM 信号，JR 3Pin 直插） |

> 注意：四路舵机接口供电为 **VSERVO = 6.0V**（由 TPS61088 提供，不是 5V）。PTK 7465 Plus 工作电压 5.0–8.4V、支持 333Hz/500–2500µs、中位 1500µs，6.0V 下约 5.2 kg·cm，无需调压；舵机支架 `mechanical\servo_mount.stl` 已按 23.7×12×26.6mm 新尺寸更新。

### 2.2 引脚分配（ESP32‑S3）

| 功能 | GPIO | 备注 |
|---|---|---|
| I2C SDA / SCL | 8 / 9 | MPU6050 @0x68，400kHz |
| IMU_INT | 10 | 数据就绪（预留） |
| VBAT_ADC | 4 | ADC1_CH3，R9/R10 100k 分压，比例 2.0 |
| SERVO_CURR | 1 | ADC1_CH0，INA180A2，0.5V/A，约 6.2A 饱和 |
| SERVO1..4 | 5, 6, 7, 15 | 左翼 / 右翼 / 尾俯仰 / 尾滚转，LEDC 330Hz 16bit |
| SERVO_PWR_EN | 16 | Q4 高边使能（高有效） |
| IBUS_RX | 18 | UART1 RX，115200 8N1 |
| STATUS_LED | 12 | 状态灯 |
| BOOT0 / EN | 0 / — | BOOT 按键 SW1、自动下载 Q2/Q3 |
| UART0 TX/RX | 43 / 44 | CH9102X 调试串口 |
| LED_STRIP1 / 2 | 13 / 14 | J7/J8 低边 PWM（5kHz 10bit） |
| USB D−/D+ | 19 / 20 | ESP32‑S3 原生 USB（预留） |

### 2.3 PCB 物理说明（本轮改版）

- 板框尺寸：**30 × 80 mm**（1181 × 3150 mil），圆角 45mil；PCB 为双面板。
- **正面（Top，30 个器件）**：ESP32‑S3 模块 U1、Type‑C U6、PH2.0 U7、开关 SW2、升压/充电/保护 IC（U14/U15/U16/U13）、电感 L1/L2、MOS、舵机排座 U8–U12、大功率电阻 R31 等。
- **反面（Bottom，86 个器件）**：全部 0402 阻容（R1–R30/R32–R42 与 C1–C39，80 颗）、U3 CH9102X、SW1 BOOT 按键、Q6/Q7 灯带驱动、J7/J8 灯带座（J7 0° / J8 180° 背对放置）。
- **居中**：ESP32 模块 U1 与 Type‑C U6 均位于板子 X 方向中心线（X≈590 mil / 15 mm）；U1 天线端伸出板顶约 100mil，禁止在伸出区域下方铺铜或放金属件。
- 最新布线/DRC 状态：已升级为 **4 层板（Top / Inner1 / Inner2 / Bottom）**，两轮自动布线后生成 **1472 条走线 / 196 个过孔**；DRC 剩余 **80 errors = 44 条 No Connection + 36 条 Safe Spacing**，尚未达到直接打样标准，打样前需补齐 44 条飞线（集中在 GND/V6/VBUS/USB_CC/BOOT/USB_TXD/USBD_N/升压反馈等 20 个网络）并修复 U15 QFN 中央焊盘周边的 36 条间距冲突。参考图见 `docs/pcb_4layer_routed.png`，P2 电源原理图见 `docs/p2_power_prot.png`。
- 3D 打印件：`mechanical/battery_holder.stl`（1S 电池仓）、`mechanical/servo_mount.stl`（CLS6336HV 舵机支架）。

---

## 3. 首次装配与上电检查

### 3.1 焊接/贴片

1. 按 `hardware/BOM_Biomimetic_Butterfly.csv` 备料；阻容为 0402，建议钢网 + 回流焊或热风台。
2. **先焊电源部分**：U6 Type‑C、U14 充电、U15 升压、L2、Q1/Q4/Q8、U7 PH2.0、SW2、R31/U16；再焊主控/外设。
3. 注意极性：D1/D2/LED1/LED2/LED3、U14、U13、Q1/Q4/Q8、U1 的天线朝向。
4. 背面阻容焊接后检查无连锡/立碑；U3 CH9102X QFN 底部散热焊盘要上锡。
5. U1 模块天线超出板边，装配时应位于机架最外侧，周围避免碳纤维/金属遮挡。

### 3.2 不通电静态检查

- 万用表二极管档测 `VBAT → GND`、`5V → GND`、`3V3 → GND`、`V6 → GND` 均无短路（阻值不应接近 0Ω）。
- 检查 `VBAT_SW` 在 SW2 关断时与 `VBAT` 不导通、导通时导通；Q8 栅极 `Q8_G` 在 OFF 时为高（被 R32 拉至 VBAT）。
- 确认 U7 PH2.0 极性：1 脚 VBAT（红线），2 脚 GND（黑线）。

### 3.3 首次限流上电（不接舵机、不接电池）

1. 可调电源设 **3.8V / 0.3A** 限流，接 U7 电池座（或用 Type‑C 5V 仅测试充电）。
2. SW2 拨到 ON：测 `VBAT_SW ≈ 3.8V`、`V6 ≈ 6.0V`、`5V ≈ 5.0V`、`3V3 ≈ 3.3V`；静态电流应较小（几十 mA 内）。
3. 若 V6 无输出：检查 U15 焊接、L2 极性/虚焊、U15 反馈/使能网络以及 Q8 是否导通（SW2 拨动时测 Q8_G 电压）。
4. 按下 BOOT(SW1) + 复位可进入下载模式；连接电脑应识别 CH9102X USB 串口。

### 3.4 Type‑C 充电测试

1. SW2 可保持 OFF（充电电路接在 VBAT 侧，不经 Q8）。
2. 接入 5V Type‑C，先空载测 `VBAT` 端电压上升趋势；再接 1S 电池，串入电流表观察充电电流。
3. 充电电流由 R33（2kΩ）设定，设计约 0.5A 左右（以 LGS4056HEP‑4.35 规格为准）；`VBAT` 应逐步充至 **4.35V 截止**，之后电流趋近 0。
4. LED2/LED3 指示：充电中与充满/待机状态相反；若灯不亮检查 R34/R35 1k、LED 方向及 U14 焊接。
5. 注意：电池为 4.35V 高压锂电，禁用 4.2V 截止的普通充电管理替代。

---

## 4. 固件编译与烧录（ESP‑IDF）

### 4.1 环境

- ESP‑IDF **v5.x**（建议 5.1+），目标芯片 `esp32s3`。
- Python 3.10+、Git、USB 数据线；CH9102X 驱动（Win10+ 通常自带）。

### 4.2 编译

```powershell
cd E:\work\Biomimetic_Butterfly\firmware
idf.py set-target esp32s3
idf.py build
```

- 配置要点：`bfly_config.h` 已设 1S 阈值、GPIO1 电流检测、330Hz/1520µs 舵机、4.5A 堵转保护。
- Web 资源 `main/www/index.html|style.css|app.js` 通过 CMake `EMBED_TXTFILES` 嵌入固件；修改网页后重新 `idf.py build`。
- 若需要更详细日志：`idf.py menuconfig` → Component config → Log output → Default log level 设为 Info/Debug。

### 4.3 烧录与串口监视

- 手动下载：按住 **SW1 BOOT**，复位或重新上电，释放后执行：

```powershell
idf.py -p COMx flash monitor
```

- 正常运行时也可直接 `idf.py -p COMx flash monitor`（DTR/RTS 自动下载电路 Q2/Q3 会自动进入下载）。
- 串口参数：**115200 8N1**，无流控。串口日志出现 `Brownout detector` 多为舵机瞬间大电流导致电源跌落，应检查电池电量与升压输出。
- 板载 Type‑C 同时用于充电与 CH9102X 串口；烧录时建议电池已接或由 USB 5V 给系统供电（注意：仅 USB 5V 时电池侧充电电路不会给系统升压供电，V6 由 VBAT 提供，因此调试舵机必须接电池且 SW2=ON）。

> 重要：Type‑C 5V 仅通过 U14 给电池充电，**不会直接给 V6/舵机供电**；如需不带电池调试舵机，请从 U7 接入 3.8V 限流电源。

### 4.4 串口控制台命令

连接 USB 串口（115200），发送以下行命令（回车结束）：

| 命令 | 作用 |
|---|---|
| `help` | 显示全部命令 |
| `status` | 显示状态、信号源、电压、舵机电流、过流标志、跳闸次数、姿态 |
| `batt` | 显示电池电压与 1S 阈值（4.35/3.75/3.50/3.35V） |
| `curr` | 显示当前舵机电流、过流标志、跳闸次数、4.5A 阈值 |
| `arm` / `disarm` / `kill` | 解锁 / 锁定 / 紧急停止 |
| `cal` | IMU 校准（保持静止） |
| `trim <ch 0-3> <us>` | 设置某通道微调脉宽 |
| `save` | 保存参数/配平到 NVS |
| `servo <ch> <us>` | 直接输出舵机脉宽（调试用，拆翼片！） |
| `neutral` | 四路回中位 1520µs |
| `imu` | 打印 MPU6050 数据 |
| `reboot` | 重启 |

---

## 5. 遥控器配置与操作

### 5.1 CyberBrick 标准遥控器（默认）

1. 硬件：Bambu Lab CyberBrick 官方标准遥控器 + 配套接收/扩展板（参考官方组件手册）。
2. 刷写中继固件：将 `firmware/cyberbrick_tx/boot.py`、`config.py`、`main.py` 拷贝到 CyberBrick 遥控器（MicroPython 盘/UAPI 工具，具体步骤见 `firmware/cyberbrick_tx/README.md`），重启后自动运行。
3. 对频/通信：蝴蝶端 ESP32 SoftAP 固定在 **WiFi 信道 1**；CyberBrick 中继通过 ESP‑NOW 与蝴蝶通信，遥控器与蝴蝶需在同一信道与配置的 MAC/通道下（`config.py` 可改）。
4. 通道：油门→扑翼频率；横滚→差动；俯仰/偏航→尾翼；ARM 开关→解锁/锁定；KILL→紧急停机。首次使用请拆翼片，逐通道确认方向与行程。
5. 若无法连接：检查 `rc.c` 的仲裁优先级（ESP‑NOW > iBUS > Web），确认遥控器固件已实际运行（串口有 `ESPNOW` 日志）。

### 5.2 FlySky i6X 航模遥控器（iBUS）

1. 接线：i6X 配 FS‑iA6B/FS‑iA10B 接收机，iBUS 输出口接板载 **U12 3P 座**：5V、GND、iBUS（RX→GPIO18）。注意接收机电源取自板载 5V，勿接反。
2. 遥控器设置：i6X 菜单选择 **AFHDS 2A** 与接收机对频；接收机输出模式设为 **iBUS**（部分固件需在 receiver 设置中开启 iBUS，而非 PPM）。
3. 通道映射（按 `rc_ibus.c` 默认）：
   - CH1 横滚 / CH2 俯仰 / CH3 油门 / CH4 偏航 / CH5 模式(ARM) / CH6 KILL。
   - 若方向相反，在 i6X 的 Reverse 菜单反向对应通道；行程设为 100%，中点微调归零。
4. 调试：串口 `status` 查看 `src` 是否切到 iBUS；或 `tools/bfly_debug.py` 监视 `src=1`（iBUS）。iBUS 帧率约 7ms/143Hz，协议 115200 8N1。
5. 失控保护：i6X 设置 Failsafe，油门回中/低，飞控检测到 0.6s 无有效帧会收油门并锁定。

### 5.3 手机 Web / WiFi 控制

1. 上电后 ESP32 开启 SoftAP：SSID `Butterfly-XXXX`（XXXX 为 MAC 后四位），密码 **`butterfly123`**，网关 `http://192.168.4.1`。
2. 手机连接该 WiFi，浏览器打开 `http://192.168.4.1`；页面自动通过 WS `/ws` 以 20Hz 接收遥测/发送控制。
3. 页面功能：
   - 左侧虚拟摇杆：上下=油门/扑翼频率，左右=横滚/差动；下方 PITCH/YAW/AMP TRIM 滑杆。
   - ARM 解锁 / DISARM 锁定 / KILL SWITCH 紧急停止。
   - 中央电子仿生蝴蝶三皮肤：A 蓝图电路装甲、B 碳纤蜂巢机甲、C 双模融合；右上角 `WING SKIN` 或按钮切换（也可 URL `?skin=0/1/2`）。
   - 右侧遥测：电压/电量环、姿态球、四路舵机条、**SERVO CURRENT / STALL TRIPS / PROTECT OK**。
   - 底部灯带矩阵：STRIP A/B 模式 OFF/常亮/呼吸/频闪/翼律动/流水 + 亮度滑杆；下方飞控参数整定。
4. 无飞控热点时页面自动进入 **DEMO** 模式（本地模拟数据，仅供界面预览）。
5. 多客户端：WebSocket 最多允许 4 个客户端；UDP 4210 也可直接发送 ASCII 控制 `thr,roll,pitch,yaw,trim,arm,kill\n`。

---

## 6. 灯带接口与使用

- J7/J8 为 1.25mm 2P 座：1 脚 = 5V，2 脚 = LED 低边控制；建议使用 5V WS2812/普通 LED 灯带（若为可寻址灯带需确认本板低边 PWM 驱动方式匹配；当前硬件为 2 线低边 PWM，不输出数据协议）。
- 也可接两路普通 5V LED 灯带（共阳接 5V，负极接 J7/J8 控制脚），由 Q6/Q7 AO3400 低边 PWM 调光。
- PWM 频率 5kHz、10bit；对应 GPIO13（J7）、GPIO14（J8）。
- Web 灯带页模式：OFF / 常亮 / 呼吸 / 频闪 / 翼律动 / 流水；亮度 0–100%。
- 若灯带不亮：确认 SW2=ON（5V 由升压/降压链提供）、J7/J8 线序、Q6/Q7 栅极电阻 R28/R30 10k 下拉、R27/R29 100Ω。

---

## 7. IMU 校准与扑翼调参

1. 将蝴蝶水平静置（拆下翼片更安全），上电等待 IMU 初始化；串口发送 `cal`，保持静止 2 秒完成零偏校准。
2. `status` 查看 roll/pitch 应接近 0°；若漂移，检查 MPU6050 焊接、I2C 上拉 R7/R8 4.7k、电源 3V3 纹波。
3. 通过 Web 飞控参数整定（或 UDP/串口）调整：
   - `flap_f_min` / `flap_f_max`：扑翼频率范围（默认 1.5–11Hz）。
   - `amp_base_deg`：基础振幅（默认 46°）。
   - `imu_assist`：IMU 增稳强度（默认 0.35）。
4. 舵机方向/中位：拆翼片后用 `servo <ch> 1520` 检查中位，再用 `trim` 微调并 `save`；限幅 900–2100µs 为软件安全范围。

---

## 8. 电流采样 / 防堵转保护调试

1. 硬件：R31 10mΩ（2512 2W）+ U16 INA180A2（增益 50，输出 0.5V/A）+ R42 100Ω + C38 100nF → GPIO1。
2. 固件：`battery_read_servo_current()` 8 次 ADC 平均、×2.0 换算安培；仅 Q4 舵机电源开启时采样。
3. 保护逻辑：电流 ≥ **4.5A** 持续 **120ms** → 立即 `DISARMED`、关闭 Q4、`stall_trips++`，串口日志 `STALL ... -> servo power cut`；电流降到 **<1.0A** 持续 **500ms** 后自动清除过流锁定，允许重新解锁。
4. 测试方法：
   - 拆下翼片，机械卡住任意舵机摇臂（模拟堵转），Web 摇杆给油门/`arm` 观察 `curr` 是否上升并触发保护。
   - 串口 `curr` 应显示实时电流、`overcurrent` 标志、跳闸次数和 4.5A 阈值。
   - 若正常飞行误触发：在 `bfly_config.h` 调高 `SERVO_STALL_CURRENT_A` 或延长 `SERVO_STALL_DEBOUNCE_MS`（需评估舵机堵转电流）。
   - 若堵转不触发：检查 ADC 饱和（约 6.2A）、U16 VOUT 焊接、R31 阻值/方向、确认 SW2=ON 且 Q4 使能。
5. 光耦 U13 TLP281‑4：四路 PWM 经 R17–R20 330Ω 驱动 LED，发射极输出 SERVO1..4。若 330Hz 下舵机抖动，用示波器检查发射极上升沿；必要时减小 R17–R20 或改推挽驱动（实机验证项）。

---

## 9. 调试工具 `tools/bfly_debug.py`

```powershell
cd E:\work\Biomimetic_Butterfly
python tools\bfly_debug.py --help
```

常见用途：
- `--host 192.168.4.1`：连接飞控 Web API（HTTP）和 WebSocket `/ws`，实时打印状态。
- 发送 `arm` / `disarm` / `kill` / 参数调整；发送 `/api/led?strip=0&mode=2&bright=60` 测试灯带。
- 串口模式（`--port COMx --baud 115200`）交互发送 `status/batt/curr/servo/...`。
- 离线模式可打开 `firmware/main/www/index.html` 本地 DEMO 预览 UI（需浏览器）。
- 详细参数请以 `--help` 实际输出为准（脚本可扩展）。

---

## 10. 故障排查表

| 现象 | 可能原因 | 排查 |
|---|---|---|
| 上电无 3V3 | SW2 在 OFF、Q8 未导通、U5 虚焊、电池无电 | 测 Q8_G、VBAT_SW、V6、5V、3V3 |
| V6 无输出或偏低 | U15/L2 焊接、反馈网络、负载短路 | 断开 Q4（不接舵机）先空载测 V6=6.0V |
| USB 不识别 CH9102X | U3 虚焊、USB D±、5V 未到、驱动 | 测 U3 3V3/VIO、换数据线、设备管理器查看端口 |
| 无法下载程序 | 未进 BOOT、Q2/Q3 自动下载异常 | 按住 SW1 点击复位再试；检查 EN/BOOT0 |
| 舵机不动 | Q4 未使能、光耦方向/限流、PWM 通道错 | `servo 0 1520` 测 U13 输出、GPIO5 波形、VSERVO=6.0V |
| 舵机抖动/发热 | 330Hz 信号上升沿过慢、电源跌落、机械卡阻 | 示波器看光耦输出；限流电源看 V6 跌落；拆翼片排查 |
| 解锁失败 | 油门不在低位、电压低、过流锁定、遥控未 fresh | `status` 查看 vbat/overcurrent/src，先 `disarm` 再 `arm` |
| 电量显示不准 | 分压电阻误差/未校准 | 万用表实测电池电压对比 `batt`，调节校准系数 |
| 充电异常 | U14 焊接/LED 反接/R33 电流设置 | 测 VBUS=5V、VBAT 是否上升、充电电流，检查 4.35V 截止 |
| 灯带不亮 | SW2 OFF、J7/J8 线序、Q6/Q7 驱动 | 测 J7 1 脚 5V、GPIO13/14 PWM、Q6/Q7 栅极 |
| CyberBrick 无反应 | 未刷中继固件、信道/配置不符 | 查 `cyberbrick_tx/README.md`，串口确认 ESP‑NOW 日志 |
| i6X 无反应 | 接收机未设 iBUS、接错 U12 线序、通道反向 | 检查 iBUS 接 GPIO18、5V/GND，串口 `status` 看 src |
| Web 打不开 | 未连 Butterfly‑XXXX、IP 不是 192.168.4.1 | 手机 WiFi 列表确认热点，浏览器访问网关地址 |

---

## 11. 生产文件与重新导出（立创 EDA）

- 工程：立创 EDA 专业版 `Biomimetic_Butterfly`（项目 uuid `8a24ffd44fd7491a951bb7fb77aced13`；P1 主控/外设、P2 `P2_POWER_PROT` 电源保护、PCB1 `7e2079b300ee5610`）。
- PCB：30×80mm 四层板（Top / Inner1 / Inner2 / Bottom），正面/背面器件见 `docs/pcb_layout_map.png`（更新版）。
- 制造文件目录 `hardware/`：
  - `BOM_Biomimetic_Butterfly.csv`（含新器件 SW2、U7 PH2.0、U14 4.35V 充电、U15 升压、U13 光耦、U16 INA180、R31 10mΩ）
  - `PickAndPlace_Biomimetic_Butterfly.csv`（最新 30×80 双面布局，Top 30 / Bottom 86，顶层/底层坐标与旋转角）
  - `Biomimetic_Butterfly_Gerber.zip`、`Netlist_Biomimetic_Butterfly.net`（**仍为上一轮旧文件，布线完成并复检 DRC 后需重新导出覆盖**）
- 若修改原理图：保存 P1/P2 → 在 PCB 执行 **设计 → 更新/导入更改**（或网关 `import_changes`）→ 重新布局/布线 → DRC → 导出 Gerber/BOM/坐标/网表。
- 双面板注意：背面阻容和 U3/SW1/Q6/Q7/J7/J8 需要底层钢网与贴片；J7/J8 在背面，结构装配时注意灯带出线方向。
- 天线：U1 模块天线伸出板顶，外壳/机架请留出净空区。

---

## 12. 交付清单

| 路径 | 说明 |
|---|---|
| `Agent.md` | 项目技术总纲（架构、引脚、模块、待办） |
| `DEBUG_OPERATION.md` | 本调试与操作手册 |
| `firmware/main/` | ESP32‑S3 固件源码（含 `www/` 三皮肤 Web 控制台） |
| `firmware/cyberbrick_tx/` | CyberBrick 遥控器中继 MicroPython 固件及刷写说明 |
| `tools/bfly_debug.py` | 调试工具 |
| `mechanical/battery_holder.stl` | 1S 720mAh 电池仓（66×18×7.3mm，PH2.0） |
| `mechanical/servo_mount.stl` | CLS6336HV 舵机支架 |
| `hardware/` | BOM、SMT 坐标、Gerber、网表（按需重新导出） |
| `docs/web_preview.png`、`docs/web_skin_0/1/2.png` | Web 三皮肤预览 |
| `docs/pcb_layout_map.png` | 30×80 双面布局器件点位图（Top 30 / Bottom 86） |
| `docs/pcb_2d_30x80.png` | 上一版 30×80 PCB 2D 画面（旧 2 层自动布线，供对比） |
| `docs/pcb_4layer_routed.png` | 当前四层板两轮自动布线后的 PCB 画面（1472 走线 / 196 过孔） |
| `docs/p2_power_prot.png` | P2 电源与保护原理图（5 个功能分区与文字标注） |

---

*本手册随工程迭代更新；实机参数（充电电流、升压负载瞬态、光耦 330Hz 响应、堵转阈值）请以实测为准并在 `Agent.md` 待办中记录结果。*
---

## 13. 2026-12-24 增补：OV3660 摄像头 / Web 图传 / 新版布局

### 13.1 接线与接口

- 摄像头接口 **J9**：2×9P 2.54 mm 直插座，位于板右上边缘（竖放）。引脚：
  1=3V3、2=GND、3=I2C_SDA、4=I2C_SCL、5=VSYNC、6=HREF、7=PCLK、8=XCLK、9–16=D0–D7、17=PWDN、18=RESET。
- GPIO：XCLK=38、PCLK=17、VSYNC=11、HREF=46、PWDN=2、RESET=3、D0..D7=39/40/41/42/47/48/21/45。
- 摄像头模组须为 **3.3V DVP 8-bit OV3660 模组**（若模组自带 LDO 可接 3V3；裸 FPC 模组需另配 2.8V/1.5V 电源，不要直接接 J9）。
- GPIO45/46 为 strapping 引脚，作为 D7/HREF 输入；上电时保持 J9 模组插好，避免悬空导致启动模式异常。

### 13.2 固件与 Web 操作

1. 编译并烧录：`cd firmware && idf.py set-target esp32s3 && idf.py build flash monitor`（首次会拉取 `espressif/esp32-camera`）。
2. 串口日志出现 `camera ready, frame=640x480, fb=2` 表示 OV3660 初始化成功；出现 `esp_camera_init failed 0x...` 检查 J9 供电、FPC 方向及 SCCB 上拉。
3. 手机连接 `Butterfly-XXXX`（密码 `butterfly123`），打开 `http://192.168.4.1/`。
4. 在「OV3660 图传」面板点击 **开启图传**，页面加载 `/stream`（MJPEG，约 20 fps 上限）；点击 **停止** 结束流；点击 **抓拍** 下载单帧 JPEG。
5. 也可直接用浏览器访问 `http://192.168.4.1/capture`（单帧）或 `http://192.168.4.1/stream`（MJPEG）；`http://192.168.4.1/api/camera?cmd=status` 返回 `{"ok":true,"ready":true,...}`。
6. 若图传卡顿：先把分辨率降到 QVGA（`camera.c` 中 `FRAMESIZE_QVGA`）或把 `jpeg_quality` 调大（如 16），并确保手机离 AP 近、周围 2.4GHz 干扰小。

### 13.3 本轮 PCB 布局改动

- 删除 8 颗冗余 0402 去耦：C10、C12、C13、C17、C31、C32、C35、C39；器件总数 109，0402 无源件 72。
- 背面阻容从 8×10 均匀网格改为 **功能簇布局**：电源/充电/升压在板底 y≈220–672 mil；LED 在 J7/J8 附近；光耦/舵机在 U13 周边；IMU/CH9102 在 x≈420–740、y≈1600–1972；U1 去耦在 x≈250–650、y≈2600–2672。
- J9 竖放在板右上，U8 从 x=1080 移到 x=950，Q6/Q7 移到 (950,1080)/(950,1260)，避免焊盘/器件间距冲突。
- U15 已改用新建干净封装 `VQFN-20_L4.6-W3.6-P0.50-CLEAN2`（21 焊盘、中央焊盘 2.6×1.6 mm、无幽灵过孔），LED1/2/3 统一为 **LED0603-RD**；默认规则改为 5 mil 线宽、18/8 mil 过孔、Track-Pad 6 mil。
- ULTRA_FAST（底层 cost=8）全量重布：**3080 tracks / 347 vias / 1 个底层 GND 覆铜框**；最新 DRC `failed`，**200 个 No Connection、0 个 Spacing**，仍不能导出 Gerber 打样。剩余主要是底层 0402 焊盘到内层缺少过孔的零长度飞线（约 82 条）及 GND/3V3/升压网络。
- 下一步：按功能簇将部分底层 0402 移到顶层或为 0.5mm 区域设置专用过孔/线宽规则，逐网消除剩余 200 条飞线后再导出 Gerber。
- 已按当前布局重新生成 BOM（53 行/109 器件）与 Pick&Place；旧 Gerber/Netlist 文件未更新，不要用于打样。流程截图：`docs/pcb_auto_route_20261224.png`、`docs/pcb_clean_20261224.png`。

---

## 14. 2026-12-24 增补：J9 改 24P 0.5 mm FPC + 摄像头独立电源

> 本节取代第 13.1 节关于“J9 为 2×9P 2.54 mm 排针、摄像头直接 3V3”的描述。第 13 节其余 Web 图传操作仍然有效。

### 14.1 新 J9（24P FPC）接线

- J9 为 **FPC 0.5 mm 间距 24P 翻盖下接座**，位于板右上边缘，插口朝板外；FPC 排线从板右侧弯出。
- 引脚：1=NC、2=AGND、3=SDA、4=AVDD(2.8V)、5=SCL、6=RST、7=VSYNC、8=PWDN、9=HREF、10=DVDD(1.2V)、11=DOVDD(2.8V)、12=XCLK、13=D9(NC)、14=D8(NC)、15=DGND、16=D7、17=PCLK、18=D6、19=D2、20=D5、21=D3、22=D4、23=D1、24=D0；25/26 固定焊盘接 GND。
- 信号映射（已与固件一致）：XCLK=GPIO38、PCLK=GPIO17、VSYNC=GPIO11、HREF=GPIO46、PWDN=GPIO2、RESET=GPIO3、D0..D7=GPIO39/40/41/42/47/48/21/45；SCCB 与 MPU6050 共用 I2C_SDA=GPIO8 / I2C_SCL=GPIO9。

### 14.2 摄像头电源与开关

- 3V3 → **Q11 AO3401A（P-MOS 高边开关）** → CAM_VIN → **U19 ME6211C28M5G-N（2.8 V）** → CAM_AVDD（供 24P pin4 AVDD 与 pin11 DOVDD）；CAM_VIN → **U20 ME6211C12M5G-N（1.2 V）** → CAM_DVDD（供 pin10 DVDD）。
- **CAM_PWR = GPIO19**：高电平 → R48(1 kΩ) → Q12 S8050 导通 → Q11 栅极被拉低 → Q11 导通，摄像头得电；GPIO19 低电平 → Q12 截止 → R47(10 kΩ) 将 Q11 栅极上拉到 3V3 → 摄像头断电。
- 去耦：C40–C47 均为 0603（10 µF + 0.1 µF，2.8 V 与 1.2 V 输入/输出各一组）；R49 10 kΩ 为 PWDN 下拉，R50 10 kΩ 为 RESET 上拉至 CAM_AVDD。
- 摄像头电源器件全部在 **PCB 背面（Bottom）** y≈2620–2960 mil、x≈680–1017 mil 区域，避开正面 24P 座体和 ESP32 天线。

### 14.3 首次上电检查顺序

1. 不插摄像头 FPC，限流 0.5 A / 3.8 V 从电池座供电；测 3V3、CAM_VIN、CAM_AVDD（2.8 V ±2%）、CAM_DVDD（1.2 V ±3%）。
2. GPIO19 拉低时 CAM_VIN 应为 0 V；拉高（或固件启动 `camera_init()` 后）CAM_VIN ≈ 3.3 V、CAM_AVDD ≈ 2.8 V、CAM_DVDD ≈ 1.2 V。
3. 断电插 FPC，确认模组 pin1 与 J9 pin1 对齐；用万用表通断档确认 pin4/11 对 AVDD、pin10 对 DVDD、pin2/15 对 GND，无相邻脚短路。
4. 上电看串口日志：`OV3660 detected (PID=0x...)` 与 `camera ready, frame=640x480`；再按第 13.2 节打开 Web 图传。

### 14.4 本轮 PCB 状态（重要）

- 原理图 P1 已完成替换，网表核对通过；PCB 已导入 24P 座、Q11/Q12、U19/U20、R47–R50、C40–C47 并完成底层布局。
- 旧板遗留 211 条飞线；两轮保留式自动布线后降至 46 条（其中多条为旧板 0 长度飞线），最新 DRC 仍为 `failed`：Clearance Error 5、Connection Error 19，共 141 项。**当前不能导出打样 Gerber，旧 Gerber 仍不可用**。

