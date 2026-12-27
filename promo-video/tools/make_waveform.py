# -*- coding: utf-8 -*-
"""Parse real ngspice ASCII raw files -> JSON data + oscilloscope-style PNG assets."""
import json, os, math
from PIL import Image, ImageDraw, ImageFont

BASE = r"E:/work/Biomimetic_Butterfly/promo-video"
SIM = os.path.join(BASE, "work/sim")
OUT_IMG = os.path.join(BASE, "public/sim")
os.makedirs(OUT_IMG, exist_ok=True)
F_ZH = os.path.join(BASE, "public/fonts/NotoSansSC-VF.ttf")
F_MONO = os.path.join(BASE, "public/fonts/CascadiaCode-Regular.ttf")
F_NUM = os.path.join(BASE, "public/fonts/Barlow-SemiBold.ttf")


def parse_raw(path):
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        lines = f.read().splitlines()
    nv = 0
    names = []
    start = 0
    for i, l in enumerate(lines):
        if l.startswith("No. Variables:"):
            nv = int(l.split(":")[1])
        if l.startswith("Variables:"):
            for k in range(1, nv + 1):
                names.append(lines[i + k].split("\t")[2])
        if l.startswith("Values:"):
            start = i + 1
            break
    rows = []
    cur = []
    for l in lines[start:]:
        s = l.strip()
        if not s:
            continue
        # first line of each point is "<index>\t<value>"; following lines are "\t<value>"
        cur.append(float(s.split("\t")[-1]))
        if len(cur) == nv:
            rows.append(cur)
            cur = []
    return names, rows


def thin(rows, n=260):
    if len(rows) <= n:
        return rows
    return [rows[round(i * (len(rows) - 1) / (n - 1))] for i in range(n)]


names_t, rows_t = parse_raw(os.path.join(SIM, "vbat_adc_tran.raw"))
names_d, rows_d = parse_raw(os.path.join(SIM, "vbat_adc_dc.raw"))

tran = [{"t": r[0] * 1000, "vbat": r[1], "adc": r[2]} for r in thin(rows_t, 300)]  # ms, V
dc = [{"vbat": r[1], "adc": r[2]} for r in rows_d]

data = {
    "source": "ngspice 41 (real batch run) · VBAT_ADC divider from v7 netlist",
    "netlist": "V1 VBAT 0 PWL(3.0V..4.2V); R9 100k VBAT->VBAT_ADC; R10 100k VBAT_ADC->GND; C15 100nF to GND",
    "tranPoints": len(rows_t),
    "dcPoints": len(rows_d),
    "initialSolution": {"VBAT": 3.0, "VBAT_ADC": 1.5},
    "dc": dc,
    "tran": tran,
}
with open(os.path.join(BASE, "src/simdata.json"), "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
print("simdata.json", len(tran), len(dc), "tran peak", max(p["adc"] for p in tran), "dc last", dc[-1])

# ---------- oscilloscope waveform PNG ----------
W, H = 1600, 900
BG = (6, 11, 20)
GRID = (22, 34, 54)
GRID2 = (30, 46, 72)
CYAN = (53, 224, 194)
AMBER = (255, 178, 36)
TXT = (220, 231, 248)
DIM = (120, 138, 168)

fz = lambda s: ImageFont.truetype(F_ZH, s)
fm = lambda s: ImageFont.truetype(F_MONO, s)
fn = lambda s: ImageFont.truetype(F_NUM, s)


def draw_chart(d, box, pts, xkey, ykeys, xmin, xmax, ymin, ymax, ylabel, xticks, yticks, colors, glow=True):
    x0, y0, x1, y1 = box
    d.rectangle(box, fill=(8, 14, 25), outline=GRID2, width=2)
    # grid
    for i in range(1, 10):
        x = x0 + (x1 - x0) * i / 10
        d.line([(x, y0), (x, y1)], fill=GRID, width=1)
    for i in range(1, 8):
        y = y0 + (y1 - y0) * i / 8
        d.line([(x0, y), (x1, y)], fill=GRID, width=1)
    for i in range(0, 11):
        x = x0 + (x1 - x0) * i / 10
        d.line([(x, y1 - 5), (x, y1 + 5)], fill=GRID2, width=1)
    # ticks
    for v, lab in xticks:
        x = x0 + (x1 - x0) * ((v - xmin) / (xmax - xmin))
        d.text((x - 18, y1 + 12), lab, font=fm(17), fill=DIM)
    for v, lab in yticks:
        y = y1 - (y1 - y0) * ((v - ymin) / (ymax - ymin))
        d.text((x0 - 62, y - 11), lab, font=fm(17), fill=DIM)
        d.line([(x0 - 6, y), (x0, y)], fill=GRID2, width=1)
    # series
    for yk, col in zip(ykeys, colors):
        coords = []
        for p in pts:
            x = x0 + (x1 - x0) * ((p[xkey] - xmin) / (xmax - xmin))
            y = y1 - (y1 - y0) * ((p[yk] - ymin) / (ymax - ymin))
            coords.append((x, y))
        if glow:
            d.line(coords, fill=tuple(int(c * 0.22) for c in col), width=12, joint="curve")
            d.line(coords, fill=tuple(int(c * 0.4) for c in col), width=6, joint="curve")
        d.line(coords, fill=col, width=3, joint="curve")
    d.text((x0 + 14, y0 + 10), ylabel, font=fm(18), fill=DIM)


im = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(im)
# header
d.text((46, 30), "NGSPICE · 真实仿真波形", font=fz(34), fill=TXT)
d.text((48, 82), "", font=fm(20), fill=CYAN)
d.text((48, 80), "VBAT_ADC 分压", font=fz(21), fill=CYAN)
d.text((196, 82), "R9=100k  R10=100k  C15=100nF  ·  ngspice 41 batch run", font=fm(20), fill=CYAN)
d.rectangle([(46, 118), (W - 46, 120)], fill=GRID2)
# legend
d.rounded_rectangle([(W - 430, 34), (W - 46, 100)], radius=10, fill=(10, 18, 32), outline=GRID2, width=1)
d.line([(W - 408, 58), (W - 380, 58)], fill=AMBER, width=4)
d.text((W - 370, 45), "VBAT", font=fm(20), fill=TXT)
d.line([(W - 250, 58), (W - 222, 58)], fill=CYAN, width=4)
d.text((W - 212, 45), "VBAT_ADC", font=fm(20), fill=TXT)

# transient chart
draw_chart(d, (110, 168, 1540, 470), tran, "t", ["vbat", "adc"], 0.0, 75.0, 1.2, 4.5,
           "Transient Analysis · .tran 0.05m 75m   (1534 rows)",
           [(0, "0"), (15, "15m"), (30, "30m"), (45, "45m"), (60, "60m"), (75, "75ms")],
           [(1.5, "1.5"), (2.1, "2.1"), (3.0, "3.0"), (4.2, "4.2")],
           [AMBER, CYAN])
# dc chart
draw_chart(d, (110, 540, 760, 838), dc, "vbat", ["adc"], 3.0, 4.2, 1.4, 2.2,
           "DC Sweep · .dc V1 3.0 4.2 0.01   (121 rows)",
           [(3.0, "3.0"), (3.4, "3.4"), (3.8, "3.8"), (4.2, "4.2V")],
           [(1.5, "1.5"), (1.8, "1.8"), (2.1, "2.1")],
           [CYAN])
# readout card
d.rounded_rectangle([800, 540, 1540, 838], radius=12, fill=(9, 16, 29), outline=GRID2, width=2)
readouts = [
    ("初始瞬态解", "VBAT 3.0 V", "VBAT_ADC 1.5 V"),
    ("电池满充", "VBAT 4.2 V", "VBAT_ADC 2.1 V"),
    ("分压比", "R10 / (R9+R10)", "0.500"),
    ("RC 时间常数", "(R9//R10)*C15", "5.0 ms"),
]
for i, (a, b, c) in enumerate(readouts):
    yy = 566 + i * 66
    d.text((828, yy), a, font=fz(22), fill=DIM)
    d.text((1060, yy - 3), b, font=fm(22), fill=TXT)
    d.text((1300, yy - 3), c, font=fn(26), fill=CYAN if i < 2 else AMBER)
    if i < 3:
        d.line([(828, yy + 46), (1512, yy + 46)], fill=GRID, width=1)

d.text((46, H - 42), "真实数据：ngspice -b 批处理输出 ASCII raw · 电路参数取自 v7 导出网表", font=fz(19), fill=DIM)
im.save(os.path.join(OUT_IMG, "waveform_real.png"))
print("saved waveform_real.png", im.size)
