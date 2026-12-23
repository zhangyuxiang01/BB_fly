# CyberBrick 标准遥控器中继应用部署说明

> **重要：CyberBrick Core 的底层固件不支持第三方刷写。** 官方 Wiki 明确说明：使用第三方工具刷写可能永久损坏多功能核心板且无法恢复。因此本项目说的“刷新 CyberBrick 遥控器固件”**不是刷底层固件**，而是保留官方 Core 固件/引导程序，只通过官方文件传输/应用工作流替换上层 MicroPython 应用（`boot.py` + `main.py` + `config.py`）。参考：  
> - 官方组件 Wiki：https://wiki.bambulab.com/zh/cyberbrick/components/component-list  
> - 官方 ESP-NOW API：https://makerworld.com/en/cyberbrick/api-doc/library/espnow.html  
> - 官方控制器仓库：https://github.com/CyberBrick-Official/CyberBrick_Controller_Core

## 控制链路

```
CyberBrick 标准遥控器 (Core ESP32-C3 + XA005 摇杆扩展板)
        │  50 Hz / 22 字节自定义 ESP-NOW 广播包 (magic "CB", v1, CRC16/CCITT-FALSE)
        ▼
仿生蝴蝶 ESP32-S3 (SoftAP 信道 1，rc_espnow.c 接收)
        │  rc.c 源优先级：ESP-NOW > iBUS > Web
        ▼
飞控混控 / 舵机 / LED
```

代码使用官方固件自带的 **`espnow.ESPNow()`** 标准 MicroPython 接口，不依赖任何第三方 `AsyncESPNow` 库。`main.py` 以 `sync=False` 非阻塞方式广播，包格式与 `firmware/main/rc_espnow.c` 完全一致（22 字节，CRC-16/CCITT-FALSE，前 18 字节参与校验）。

## 部署步骤

1. 保持 CyberBrick Core 官方固件为最新版（通过 Bambu Lab 官方工具升级，不要用 esptool 刷第三方固件）。
2. 用 USB‑C 连接装有 XA005 标准发射扩展板的 CyberBrick Core。
3. 按官方 `CyberBrick_Controller_Core` 的 MicroPython 文件传输流程，将本目录的 `boot.py`、`main.py`、`config.py` 写入 Core 当前应用目录/根目录，替换默认 RC 应用入口。
4. 复位遥控器：串口应打印 `CyberBrick relay TX ready, ch 1 ...`。
5. 打开蝴蝶飞控（SoftAP 信道固定为 1），串口应打印 `ESP-NOW ready on channel 1`。Web 页面顶部 `SOURCE` 显示 `ESPNOW` 即链路生效。
6. 若需私有链路，把 `config.py` 的 `RECEIVER_MAC` 从广播地址 `b'\xff'*6` 改为蝴蝶飞控 MAC（可在串口日志或 Web 控制台查看）。

## 摇杆/开关映射

| CyberBrick 输入 | 通道 | 功能 |
|---|---|---|
| L3 左摇杆上下 | throttle | 油门 → 扑翼频率和幅度 |
| L2 左摇杆左右 | yaw | 偏航 → 左右翼相位差 |
| R2 右摇杆左右 | roll | 横滚 / 差动转向 |
| R3 右摇杆上下 | pitch | 尾舵俯仰 |
| R1 右侧滑块 | amp_trim | 扑翼振幅微调 |
| L1 三档开关 | arm | 上 = 解锁，中 = 保持，下 = 锁定 |
| K1 按键 | kill | 紧急停机（立即锁定、切断舵机输出） |

## 校准

首次使用建议在串口 REPL 中观察各 ADC 原始值（`read_adc(adc_l2)` 等），把摇杆中位与两端原始值写入 `config.py` 的 `CAL` 表；`DEADZONE` 默认 0.05。不同遥控器个体可能有 ±100~200 的 ADC 偏差。

## 回滚

把官方仓库 `CyberBrick_Controller_Core/src/app_rc` 的 `boot.py`、`main.py` 和配套文件重新复制回 Core 即可恢复官方遥控器行为；本流程不修改引导程序或 Flash 分区。