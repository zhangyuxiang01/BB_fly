# -*- coding: utf-8 -*-
from PIL import Image, ImageDraw, ImageFont
import os, glob

BASE = r"E:/work/Biomimetic_Butterfly/promo-video"
FONT = os.path.join(BASE, "public/fonts/NotoSansSC-VF.ttf")
FONT_MONO = os.path.join(BASE, "public/fonts/CascadiaCode-Regular.ttf")

frames = [
    ("f_0020.png", "0:00.7  钩子 · 6 张机械蝴蝶概念图快切（示意）"),
    ("f_0080.png", "0:02.7  钩子 · 光追板 + 片名 / 数据条"),
    ("f_0130.png", "0:04.3  怎么开始① 安装 · 真实下载页 + 高亮 4.1.140"),
    ("f_0190.png", "0:06.3  安装进度卡（示意）"),
    ("f_0240.png", "0:08.0  已安装 · 真实客户端整窗（副本工程）"),
    ("f_0300.png", "0:10.0  怎么开始② 官方文档 · 面向 AI Agent 提示词"),
    ("f_0385.png", "0:12.8  lceda-pro doctor → connected:true · 桥接点亮"),
]

TW, TH = 640, 360
COLS = 3
ROWS = 3
PAD = 12
TOP = 84
BOTTOM = 20
W = PAD + COLS * (TW + PAD)
H = TOP + ROWS * (TH + 52 + PAD) + BOTTOM

sheet = Image.new("RGB", (W, H), (5, 9, 16))
d = ImageDraw.Draw(sheet)
f_title = ImageFont.truetype(FONT, 34)
f_sub = ImageFont.truetype(FONT, 19)
f_cap = ImageFont.truetype(FONT, 18)
f_info = ImageFont.truetype(FONT, 22)

d.text((PAD + 4, 18), "《AI 用嘉立创EDA CLI 设计一块仿生蝴蝶飞控板》· 阶段 7 风格确认联系表（前三段）", font=f_title, fill=(232, 238, 249))
d.text((PAD + 4, 58), "139.2 s · 4176 帧 · 1920×1080 · 30 fps · 100 BPM ｜ 中文版画面 + 中英双语字幕 ｜ 真画面来源：页面实拍 / 客户端整窗 / 光追导出 / 真实 CLI 回包", font=f_sub, fill=(131, 145, 171))

for i, (fn, cap) in enumerate(frames):
    r, c = divmod(i, COLS)
    x = PAD + c * (TW + PAD)
    y = TOP + r * (TH + 52 + PAD)
    im = Image.open(os.path.join(BASE, "out/contact", fn)).convert("RGB").resize((TW, TH), Image.LANCZOS)
    sheet.paste(im, (x, y))
    d.rectangle([x, y, x + TW - 1, y + TH - 1], outline=(27, 37, 56), width=1)
    d.text((x + 2, y + TH + 12), cap, font=f_cap, fill=(200, 212, 232))

# info tile
r, c = divmod(len(frames), COLS)
x = PAD + c * (TW + PAD)
y = TOP + r * (TH + 52 + PAD)
d.rounded_rectangle([x, y, x + TW - 1, y + TH - 1], radius=12, fill=(10, 16, 28), outline=(27, 37, 56), width=1)
lines = [
    ("本片真实 / 示意 标注", (255, 178, 36)),
    ("真实：下载页实拍、客户端整窗、光追导出、", (232, 238, 249)),
    ("      终端回包、DRC 数据、导出文件。", (232, 238, 249)),
    ("示意：安装进度卡、层叠分解、6 张概念图。", (232, 238, 249)),
    ("（均在画面角标注明）", (131, 145, 171)),
    ("", (0, 0, 0)),
    ("待后续段落：CLI 用法 · 一句话 · 原理图 ·", (131, 145, 171)),
    ("NGspice 仿真 · 布局布线 · DRC · 出板 · 下单", (131, 145, 171)),
]
yy = y + 26
for txt, col in lines:
    if txt:
        d.text((x + 28, yy), txt, font=f_info, fill=col)
    yy += 38

out = os.path.join(BASE, "out/contact_sheet_scenes_1-3.png")
sheet.save(out)
print("saved", out, sheet.size)
