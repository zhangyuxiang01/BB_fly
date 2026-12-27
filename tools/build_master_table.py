# -*- coding: utf-8 -*-
"""从 V7 最终 BOM / Pick&Place / Netlist 生成 125 器件详细主表（UTF-8 CSV + JSON）。"""
import csv, json, re, os

ROOT = 'E:/work/Biomimetic_Butterfly'
HW = ROOT + '/hardware'
OUT = ROOT + '/final-check'
os.makedirs(OUT, exist_ok=True)

def read_eda_csv(path):
    raw = open(path, 'rb').read()
    text = raw.decode('utf-16') if raw[:2] in (b'\xff\xfe', b'\xfe\xff') else raw.decode('utf-8-sig')
    rows = list(csv.reader(text.splitlines(), delimiter='\t'))
    hdr = rows[0]
    return [dict(zip(hdr, r)) for r in rows[1:] if any(x.strip() for x in r)]

bom_rows = read_eda_csv(HW + '/Biomimetic_Butterfly_v7_FINAL_BOM.csv')
pnp_rows = read_eda_csv(HW + '/Biomimetic_Butterfly_v7_FINAL_PickAndPlace.csv')
bom = {}
for r in bom_rows:
    for d in [x.strip() for x in r['Designator'].split(',') if x.strip()]:
        bom[d] = r
pnp = {r['Designator'].strip(): r for r in pnp_rows}

# 解析 Protel2 网表：net -> [DESIGNATOR-PIN]
net_txt = open(HW + '/Biomimetic_Butterfly_v7_FINAL_Netlist.net', encoding='utf-8-sig').read()
net_pins = {}
for blk in re.findall(r'\(\s*\r?\n(.*?)\r?\n\)', net_txt, re.S):
    ls = [x.strip() for x in blk.splitlines() if x.strip()]
    if not ls: continue
    net = ls[0]
    for item in ls[1:]:
        pin = item.split()[0]
        m = re.match(r'^([A-Za-z]+\d+)-(.+)$', pin)
        if m: net_pins.setdefault(m.group(1), set()).add(net)
# 排除 GND 用于「主要信号网络」展示，单独保留供电轨
POWER = {'GND', 'VBAT', 'BAT_RAW', 'VBAT_SW', 'V6', '5V', '3V3', 'VBUS', 'VSERVO', 'VSERVO_RAW', 'CAM_VIN', 'CAM_AVDD', 'CAM_DVDD'}

# 功能分区与电路作用（依据 V7 原理图/网表/BOM 位号）
FUNC = {
    'U1': ('主控与无线', 'ESP32-S3-WROOM-1 主控，运行飞控/Web/ESP-NOW/iBUS，天线伸出板顶'),
    'U2': ('姿态传感', 'MPU6050 六轴 IMU，I2C 400kHz @0x68'),
    'U3': ('USB 转串口', 'CH9102X，Type-C USB 转 UART0 调试与烧录'),
    'U4': ('电源转换', 'MT2492 降压，V6→5V，供 USB-UART/iBUS/灯带/光耦'),
    'U5': ('电源转换', 'ME6211C33 LDO，5V→3.3V，供 ESP32/IMU/上拉'),
    'U6': ('接口', 'Type-C 16P，5V 充电输入 + USB D± 通信，CC 5.1k 下拉'),
    'U7': ('接口', 'PH2.0 2P 1S 电池座（BAT_RAW，红正黑负）'),
    'U15': ('6V 升压', 'TPS61088RHLR 同步升压，1S→V6=6.0V 舵机电源'),
    'U16': ('电流检测', 'INA180A2 增益 50，配 10mΩ 分流输出 0.5V/A 至 GPIO1'),
    'U17': ('充电管理', 'LGS4056HEP-4.35，1S 线性充电 4.35V 截止'),
    'U18': ('信号隔离', 'TLP281-4 四通道光耦，4 路舵机 PWM 隔离与缓冲'),
    'U19': ('摄像头电源', 'ME6211C28，CAM_VIN→CAM_AVDD 2.8V'),
    'U20': ('摄像头电源', 'ME6211C12，CAM_VIN→CAM_DVDD 1.2V'),
    'L1': ('电源转换', '4.7µH 功率电感，U4 降压储能'),
    'L2': ('6V 升压', '1µH 功率电感 MWSA1004，TPS61088 储能；本体 11.5×10.5×4.0mm'),
    'D1': ('充电管理', 'SS34 肖特基二极管，USB/电池路径防倒灌'),
    'D2': ('USB 转串口', 'BZT52C3V3 3.3V 稳压管，iBUS 输入钳位保护'),
    'SW1': ('主控与无线', 'TS-1187A BOOT 按键，配合自动下载电路 Q2/Q3'),
    'SW2': ('电源与开关', 'MK-12D18-G040 SPDT 滑动总开关，仅切换 Q10 栅极弱电信号'),
    'Q1': ('电源与开关', 'AOD4185 P-MOS，电池输入防反接'),
    'Q2': ('主控与无线', 'SS8050，自动下载/复位控制电路'),
    'Q3': ('主控与无线', 'SS8050，自动下载/复位控制电路'),
    'Q4': ('舵机驱动', 'AOD4185 P-MOS，V6→VSERVO_RAW 舵机高边总开关（GPIO16）'),
    'Q5': ('舵机驱动', 'SS8050，驱动 Q4 栅极'),
    'Q6': ('灯带与状态灯', 'AO3400 N-MOS，J7 灯带低边 PWM（GPIO13）'),
    'Q7': ('灯带与状态灯', 'AO3400 N-MOS，J8 灯带低边 PWM（GPIO14）'),
    'Q9': ('舵机驱动', 'SS8050，舵机使能/驱动辅助三极管'),
    'Q10': ('电源与开关', 'AO4407A P-MOS，SW2 控制的整机高边负载开关'),
    'Q11': ('摄像头电源', 'AO3401A P-MOS，CAM_PWR(GPIO19) 高边开关'),
    'Q12': ('摄像头电源', 'SS8050，驱动 Q11 栅极'),
    'J7': ('灯带与状态灯', 'GH1.25-2P，灯带 A（5V / LED_A 低边 PWM）'),
    'J8': ('灯带与状态灯', 'GH1.25-2P，灯带 B（5V / LED_B 低边 PWM）'),
    'J9': ('摄像头接口', '24P 0.5mm FPC 翻盖下接座，OV3660 DVP 摄像头'),
    'LED1': ('灯带与状态灯', '状态指示灯（LED_STAT_A，与灯带解耦）'),
    'LED2': ('充电管理', '充电指示 LED（CHRG_LED_A）'),
    'LED3': ('充电管理', '待机/充满指示 LED（STBY_LED_A）'),
    'R46': ('电流检测', '10mΩ 2W 2512 采样电阻，舵机总电流检测'),
    'R9': ('电池检测', '100kΩ，VBAT→VBAT_ADC 分压上臂'),
    'R10': ('电池检测', '100kΩ，VBAT_ADC→GND 分压下臂（分压比 2.0）'),
    'R15': ('接口', '5.1kΩ，Type-C CC 下拉'),
    'R14': ('接口', '5.1kΩ，Type-C CC 下拉'),
    'R33': ('充电管理', '2kΩ，设置充电电流'),
    'R34': ('充电管理', '1kΩ，充电 LED 限流'),
    'R35': ('充电管理', '1kΩ，待机 LED 限流'),
    'R42': ('电流检测', '100Ω，INA180 输出 RC 滤波'),
    'C38': ('电流检测', '100nF，INA180 输出 RC 滤波'),
    'C15': ('电池检测', '100nF，VBAT_ADC 滤波'),
    'C1': ('6V 升压', '10µF/10V（CL05A106MP5NUNC），V6 输出去耦'),
    'C17': ('6V 升压', '2.2µF，TPS61088 BOOST_VCC 去耦'),
    'C31': ('6V 升压', '47nF，TPS61088 SS 软启动'),
    'C32': ('6V 升压', '100nF，TPS61088 BOOT-SW 自举'),
    'C35': ('6V 升压', '3.3nF，COMP 补偿'),
    'C39': ('6V 升压', '47pF，COMP 高频补偿'),
    'C3': ('电源转换', '100nF，MT2492 BUCK 自举/开关去耦'),
    'R1': ('电源转换', '73.2kΩ，BUCK_FB 反馈分压上臂'),
    'R2': ('电源转换', '10kΩ，BUCK_FB 反馈分压下臂'),
    'R16': ('电源转换', '100kΩ，BUCK_EN 使能上拉'),
    'C14': ('姿态传感', '100nF，MPU6050 IMU_REGOUT 去耦'),
    'C20': ('姿态传感', '2.2nF，MPU6050 电荷泵 CPOUT 滤波'),
    'R7': ('姿态传感', '4.7kΩ，I2C_SDA 上拉'),
    'R8': ('姿态传感', '4.7kΩ，I2C_SCL 上拉'),
    'C16': ('主控与无线', '1µF，ESP32 EN 复位滤波'),
    'R3': ('主控与无线', '10kΩ，EN 复位上拉'),
    'R4': ('主控与无线', '10kΩ，BOOT0 上拉'),
    'C18': ('USB 转串口', '100nF，CH9102X CH_V3 去耦'),
    'R5': ('USB 转串口', '10kΩ，自动下载 CH_RTS/Q2_B 偏置'),
    'R6': ('USB 转串口', '10kΩ，自动下载 CH_DTR/Q3_B 偏置'),
    'R11': ('灯带与状态灯', '1kΩ，状态灯 LED_STAT 限流'),
    'R12': ('遥控接口', '1kΩ，iBUS 输入串阻'),
    'R13': ('遥控接口', '100kΩ，iBUS 输入下拉'),
    'C36': ('电源与开关', '10µF，BAT_RAW 电池输入去耦'),
    'R43': ('电源与开关', '100kΩ，Q8_G 总开关栅极上拉（默认关断）'),
    'R44': ('充电管理', '1kΩ，CHRG_LED_A 充电指示限流'),
    'R45': ('充电管理', '1kΩ，STBY_LED_A 待机指示限流'),
}
PREFIX = [
    ('U8', '舵机接口', '3P 2.54mm 舵机排座 U8（VSERVO/GND/PWM）'),
    ('U9', '舵机接口', '3P 2.54mm 舵机排座 U9（VSERVO/GND/PWM）'),
    ('U10', '舵机接口', '3P 2.54mm 舵机排座 U10（VSERVO/GND/PWM）'),
    ('U11', '舵机接口', '3P 2.54mm 舵机排座 U11（VSERVO/GND/PWM）'),
    ('U12', '遥控接口', '3P 2.54mm iBUS 接收机接口（5V/GND/IBUS_RX）'),
]
def func_of(d):
    if d in FUNC: return FUNC[d]
    for k, g, desc in PREFIX:
        if d == k: return (g, desc)
    if d.startswith('U'): return ('集成电路', 'IC / 电源与信号器件')
    if d.startswith('C'):
        if int(d[1:]) >= 40: return ('摄像头电源', '0603 去耦/滤波电容（2.8V 与 1.2V 轨）')
        if d in ('C40','C42','C44','C46'): return ('摄像头电源', '10µF 0603 滤波')
        nets = net_pins.get(d, set())
        if 'V6' in nets or 'BOOST_SW' in nets or 'VBAT_SW' in nets: return ('6V 升压', '0402 电源去耦/储能电容')
        if '3V3' in nets or 'CAM_VIN' in nets: return ('主控与无线', '0402 3.3V 去耦/滤波电容')
        if '5V' in nets or 'VBUS' in nets: return ('电源转换', '0402 5V/VBUS 去耦滤波')
        return ('通用无源', '0402 滤波/去耦电容')
    if d.startswith('R'):
        n = int(d[1:])
        if 17 <= n <= 20: return ('信号隔离', '330Ω，TLP281-4 光耦 LED 限流')
        if 21 <= n <= 26: return ('舵机驱动', '舵机使能/光耦与驱动偏置电阻')
        if n in (27, 28, 29, 30): return ('灯带与状态灯', '灯带 MOS 栅极串阻/下拉')
        if 47 <= n <= 50: return ('摄像头电源', '摄像头 PWDN/RESET/偏置电阻')
        if n in (36, 37, 38, 39, 40, 41): return ('6V 升压', 'TPS61088 反馈/补偿/限流网络')
        return ('通用无源', '0402 上拉/下拉/限流电阻')
    return ('其他', '')

rows = []
for i, d in enumerate(sorted(pnp.keys(), key=lambda s: (re.match(r'^([A-Za-z]+)', s).group(1), int(re.search(r'\d+', s).group()), s)), 1):
    p, b = pnp[d], bom.get(d, {})
    nets = sorted(net_pins.get(d, set()))
    sig = [n for n in nets if n not in POWER]
    group, desc = func_of(d)
    layer = {'T': '顶层 Top', 'B': '底层 Bottom'}.get(p['Layer'], p['Layer'])
    rows.append({
        '序号': i,
        '位号': d,
        '功能分区': group,
        '器件/型号': b.get('Manufacturer Part') or p['Device'] or p['Comment'],
        '参数/值': b.get('Value') or p['Value'] or p['Comment'],
        '封装': p['Footprint'],
        '贴装层': layer,
        '中心X(mm)': p['Mid X'].replace('mm', ''),
        '中心Y(mm)': p['Mid Y'].replace('mm', ''),
        '旋转(°)': p['Rotation'],
        '引脚数': p['Pins'],
        '立创料号': b.get('Supplier Part', ''),
        '制造商': b.get('Manufacturer', ''),
        '主要网络': ', '.join(nets[:8]),
        '信号网络': ', '.join(sig[:6]),
        '电路作用': desc,
        'Datasheet': p.get('Datasheet', ''),
    })

fields = list(rows[0].keys())
with open(OUT + '/component_master_utf8.csv', 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, fieldnames=fields); w.writeheader(); w.writerows(rows)
with open(OUT + '/component_master.json', 'w', encoding='utf-8') as f:
    json.dump(rows, f, ensure_ascii=False, indent=2)

# 标准化 UTF-8 逗号 CSV（原名保留给嘉立创原生 UTF-16 TSV）
for src, dst in [
    (HW + '/Biomimetic_Butterfly_v7_FINAL_BOM.csv', HW + '/Biomimetic_Butterfly_v7_FINAL_BOM_UTF8.csv'),
    (HW + '/Biomimetic_Butterfly_v7_FINAL_PickAndPlace.csv', HW + '/Biomimetic_Butterfly_v7_FINAL_PickAndPlace_UTF8.csv'),
]:
    data = read_eda_csv(src)
    with open(dst, 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(data[0].keys())); w.writeheader(); w.writerows(data)

from collections import Counter
print('rows', len(rows), 'groups', dict(Counter(r['功能分区'] for r in rows)))
print('bom qty', sum(int(r['Quantity']) for r in bom_rows), 'pnp', len(pnp_rows))
