# -*- coding: utf-8 -*-
"""Full-film contact sheet from representative stills."""
from PIL import Image, ImageDraw, ImageFont
import os, json

BASE = r"E:/work/Biomimetic_Butterfly/promo-video"
F = os.path.join(BASE, "public/fonts/NotoSansSC-VF.ttf")
FM = os.path.join(BASE, "public/fonts/CascadiaCode-Regular.ttf")
timeline = json.load(open(os.path.join(BASE, "src/timeline.json"), encoding="utf-8"))
PICK = [80, 240, 385, 531, 747, 1100, 1323, 1773, 2349, 2646, 2817, 3033, 3213, 3429, 3672, 3933, 4131]
frames = [(s["id"], PICK[i], s["zh"]) for i, s in enumerate(timeline["scenes"])]

TW, TH = 480, 270
COLS = 4
PAD = 12
TOP = 86
CAP = 44
ROWS = (len(frames) + COLS - 1) // COLS
W = PAD + COLS * (TW + PAD)
H = TOP + ROWS * (TH + CAP + PAD) + 20
sheet = Image.new("RGB", (W, H), (5, 9, 16))
d = ImageDraw.Draw(sheet)
ft = ImageFont.truetype(F, 30)
fs = ImageFont.truetype(F, 18)
fc = ImageFont.truetype(F, 17)
fm = ImageFont.truetype(FM, 16)

d.text((PAD + 4, 16), "《AI 用嘉立创EDA CLI 设计一块仿生蝴蝶飞控板》· 全片 17 场景风格联系表", font=ft, fill=(232, 238, 249))
d.text((PAD + 4, 56), "139.2 s · 4176 帧 · 1920×1080 · 30 fps · 100 BPM ｜ 中文画面 + 中英双语字幕 ｜ 真实操作日志 / 真实 NGspice 波形 / 公开未登录下单页", font=fs, fill=(131, 145, 171))

for i, (sid, fr, zh) in enumerate(frames):
    r, c = divmod(i, COLS)
    x = PAD + c * (TW + PAD)
    y = TOP + r * (TH + CAP + PAD)
    p = os.path.join(BASE, "out/full", "f%04d.png" % fr)
    if os.path.exists(p):
        im = Image.open(p).convert("RGB").resize((TW, TH), Image.LANCZOS)
        sheet.paste(im, (x, y))
    else:
        d.rectangle([x, y, x + TW, y + TH], fill=(12, 20, 34), outline=(27, 37, 56))
    d.rectangle([x, y, x + TW - 1, y + TH - 1], outline=(27, 37, 56), width=1)
    d.text((x + 2, y + TH + 5), "%02d  %s" % (i + 1, zh[:20]), font=fc, fill=(200, 212, 232))
    d.text((x + 2, y + TH + 25), "frame %d  ·  %s" % (fr, sid), font=fm, fill=(110, 128, 158))

out = os.path.join(BASE, "out/contact_sheet_full.png")
sheet.save(out)
print("saved", out, sheet.size)
