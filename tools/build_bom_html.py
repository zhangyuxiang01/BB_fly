# -*- coding: utf-8 -*-
"""按 workbuddy-docx html_rules 生成 V7 详细元器件表 HTML（数据取自 component_master.json）。"""
import html, json, os

ROOT = 'E:/work/Biomimetic_Butterfly'
W = ROOT + '/output/v7-bom-20261227'
rows = json.load(open(ROOT + '/final-check/component_master.json', encoding='utf-8'))
assert len(rows) == 125

def e(x):
    return html.escape(str(x if x is not None else ''), quote=True)

style = """
:root {
  --ff-body: "SimSun", "宋体", serif;
  --ff-heading: "SimHei", "黑体", sans-serif;
  --fs-h1: 16pt;
  --fs-h2: 14pt;
  --fs-body: 12pt;
  --fs-table: 10.5pt;
  --fs-cover-title: 28pt;
  --fs-cover-sub: 15pt;
  --fw-bold: 700;
  --fw-normal: 400;
  --lh-body: 1.6;
  --color-primary: #1F4E79;
  --color-text: #212121;
  --color-muted: #595959;
  --color-border: #C9D3DF;
  --color-head-bg: #DCE6F2;
  --color-alt-bg: #F5F8FC;
  --color-cover-bg: #EEF4FB;
  --spacing-paragraph: 0.75em;
  --spacing-section: 1.8em;
  --margin-page: 2.0cm;
  --margin-landscape: 1.5cm;
}
@page {
  margin: var(--margin-page);
  @bottom-center { content: counter(page); font-family: var(--ff-body); font-size: var(--fs-table); }
}
@page cover {
  margin: var(--margin-page);
  @bottom-center { content: none; }
}
@page landscape {
  margin: var(--margin-landscape);
  @bottom-center { content: counter(page); font-family: var(--ff-body); font-size: var(--fs-table); }
}
section[role="cover"] { page: cover; }
section[role="body"] { page: auto; }
section[role="appendix"] { page: landscape; }
body { font-family: var(--ff-body); font-size: var(--fs-body); line-height: var(--lh-body); color: var(--color-text); }
p { font-family: var(--ff-body); font-size: var(--fs-body); text-indent: 2em; margin-top: var(--spacing-paragraph); margin-bottom: var(--spacing-paragraph); }
h1 { font-family: var(--ff-heading); font-size: var(--fs-h1); font-weight: var(--fw-bold); color: var(--color-primary); margin-top: var(--spacing-section); margin-bottom: var(--spacing-paragraph); }
h2 { font-family: var(--ff-heading); font-size: var(--fs-h2); font-weight: var(--fw-bold); color: var(--color-primary); margin-top: var(--spacing-section); margin-bottom: var(--spacing-paragraph); }
table { width: 100%; border-collapse: collapse; font-family: var(--ff-body); font-size: var(--fs-table); margin-top: var(--spacing-paragraph); margin-bottom: var(--spacing-paragraph); }
caption { font-family: var(--ff-heading); font-size: var(--fs-h2); font-weight: var(--fw-bold); color: var(--color-primary); text-align: left; margin-bottom: var(--spacing-paragraph); }
th, td { border: 0.5pt solid var(--color-border); padding: 0.25em 0.35em; text-align: left; vertical-align: middle; }
thead th { background-color: var(--color-head-bg); font-weight: var(--fw-bold); color: var(--color-primary); }
tbody tr:nth-child(even) { background-color: var(--color-alt-bg); }
.cover-title { font-family: var(--ff-heading); font-size: var(--fs-cover-title); font-weight: var(--fw-bold); color: var(--color-primary); text-align: center; text-indent: 0; margin-top: 6em; }
.cover-sub { font-family: var(--ff-body); font-size: var(--fs-cover-sub); color: var(--color-muted); text-align: center; text-indent: 0; }
.cover-meta { font-family: var(--ff-body); font-size: var(--fs-body); color: var(--color-muted); text-align: center; text-indent: 0; margin-top: 3em; }
.toc-title { font-family: var(--ff-heading); font-size: var(--fs-h1); font-weight: var(--fw-bold); color: var(--color-primary); text-indent: 0; margin-top: 2em; }
.toc-list, .toc-list ol, .toc-list ul { list-style: none; }
.toc-list { font-family: var(--ff-body); font-size: var(--fs-body); }
.toc-list li { margin-top: var(--spacing-paragraph); }
.num { text-align: center; }
"""

def table(caption, headers, data_rows, widths=None):
    out = ['<table>']
    if caption:
        out.append('<caption>' + e(caption) + '</caption>')
    out.append('<thead><tr>')
    for i, h in enumerate(headers):
        w = (' style="width:' + widths[i] + '"') if widths else ''
        out.append('<th' + w + '>' + e(h) + '</th>')
    out.append('</tr></thead><tbody>')
    for r in data_rows:
        out.append('<tr>')
        for c in r:
            out.append('<td>' + e(c) + '</td>')
        out.append('</tr>')
    out.append('</tbody></table>')
    return '\n'.join(out)

cover = """
<section role="cover">
  <p class="cover-title">Biomimetic_Butterfly v7 详细元器件表</p>
  <p class="cover-sub">仿生扑翼蝴蝶飞控 PCB · 最终核查版 BOM 与贴片坐标明细</p>
  <p class="cover-meta">工程：X-Hub/Biomimetic_Butterfly v7（uuid 2c679fad7119476ea927c740ae70489d）</p>
  <p class="cover-meta">板框 30 × 80 mm · 4 层 1.6 mm 1 oz · 125 器件 / 467 焊盘 / 96 网络</p>
  <p class="cover-meta">核查与导出日期：2026-12-27</p>
</section>
"""

toc = """
<section role="cover">
<nav class="doc-toc" aria-label="文档目录">
  <p class="toc-title">目录</p>
  <ol class="toc-list">
    <li><a href="#section-1">一、核查结论与制造数据</a></li>
    <li><a href="#section-2">二、功能分区统计</a></li>
    <li><a href="#section-3">三、125 器件详细明细表</a></li>
    <li><a href="#section-4">四、最终打样文件与关键器件资料</a></li>
  </ol>
</nav>
</section>
"""

body1 = """
<section role="body" data-page-restart="1">
<h1 id="section-1">一、核查结论与制造数据</h1>
<p>本表依据 2026-12-27 最终核查通过的在线工程 X-Hub/Biomimetic_Butterfly v7 导出数据整理，来源为 Biomimetic_Butterfly_v7_FINAL_BOM.csv、Biomimetic_Butterfly_v7_FINAL_PickAndPlace.csv、Biomimetic_Butterfly_v7_FINAL_Netlist.net，以及原理图 P1 / P2_POWER_PROT 与 PCB1 的实时检查结果。</p>
<p>原理图与 PCB 位号一致：125 / 125（无重复、无缺漏）；网表逐引脚比对 421 引脚 / 96 网络，差异 0。原理图 DRC：P1 与 P2 均为 0 error（175 条 warning 为网格与命名类提示）。</p>
<p>PCB 严格 DRC：passed，0 error / 0 warning / 0 飞线；覆铜 2 处（Bottom 与 Inner1，均为 GND）；4 层板 Top / Inner1 / Inner2 / Bottom，1.6 mm，1 oz。器件总数 125，焊盘 467，走线 3700，过孔 479，功能文字标注 20 条；顶层 Top 40 个、底层 Bottom 85 个；17 个功能分区；封装 31 种；器件型号 60 种（BOM 61 行物料）。</p>
<p>38 个空网络焊盘全部为芯片 NC 引脚：U1 4 个、U2 10 个、U3 16 个、U5 1 个、U6 2 个、U19 1 个、U20 1 个、J9 3 个。本轮核查发现并修正 PCB 丝印版本文字由 BFLY-FCS V1.0 / REV1.0 4L1.6 更新为 BFLY-FCS V7.0 / REV7.0 4L1.6，修正后复验严格 DRC 0、飞线 0。</p>
<p>唯一遗留 3D 外形提示：U1（ESP32-S3-WROOM-1 模块外形包围盒）与 U3（CH9102X QFN 5×5 mm）同层投影重叠 10.81 mil（0.274 mm），焊盘无重叠、DRC 不报；贴片前以干摆 + 0.20 mm 塞尺确认金属罩与芯片实体间隙。</p>
"""

compare = table(
    '表 1　V7 实际位号与早期文档对照（采购与贴片以本表为准）',
    ['电路功能', 'V7 最终位号', '早期文档位号'],
    [
        ['1S 线性充电管理 LGS4056HEP-4.35', 'U17', 'U14'],
        ['四通道光耦 TLP281-4', 'U18', 'U13'],
        ['整机高边负载开关 AO4407A', 'Q10', 'Q8（网络名仍为 Q8_G）'],
        ['舵机电流采样 10mΩ 2512', 'R46', 'R31'],
    ]
)

groups = [
    ('6V 升压', 22), ('摄像头电源', 16), ('主控与无线', 12), ('电源转换', 11),
    ('灯带与状态灯', 10), ('舵机驱动', 8), ('充电管理', 7), ('姿态传感', 5),
    ('USB 转串口', 5), ('电源与开关', 5), ('信号隔离', 5), ('电流检测', 4),
    ('接口', 4), ('舵机接口', 4), ('电池检测', 3), ('遥控接口', 3), ('摄像头接口', 1),
]
grows = []
for i in range(0, len(groups), 2):
    left = groups[i]
    right = groups[i + 1] if i + 1 < len(groups) else ('合计', 125)
    grows.append([left[0], str(left[1]), right[0], str(right[1])])

body2 = '<h1 id="section-2">二、功能分区统计</h1>\n<p>按 125 个器件的电路作用归类，统计由 summarize_data.py 按「功能分区」分组 count 得出。</p>\n' + table(
    '表 2　功能分区器件数量分布',
    ['功能分区', '数量', '功能分区', '数量'],
    grows
) + '\n<p>完整明细见下一节横向附表。</p>\n</section>\n'

# 明细表：13 列
DETAIL_HEADERS = ['序号', '位号', '功能分区', '器件/型号', '参数/值', '封装', '贴装层', 'X(mm)', 'Y(mm)', '旋转(°)', '立创料号', '主要网络', '电路作用']
DETAIL_WIDTHS = ['1.2cm', '1.3cm', '2.0cm', '3.2cm', '1.4cm', '2.6cm', '1.8cm', '1.4cm', '1.4cm', '1.2cm', '1.7cm', '3.0cm', '4.0cm']
detail_rows = [[
    r['序号'], r['位号'], r['功能分区'], r['器件/型号'], r['参数/值'], r['封装'], r['贴装层'],
    r['中心X(mm)'], r['中心Y(mm)'], r['旋转(°)'], r['立创料号'], r['主要网络'], r['电路作用']
] for r in rows]

detail = '<section role="appendix" data-orientation="landscape">\n<h1 id="section-3">三、125 器件详细明细表</h1>\n<p>中心坐标原点为板左下角，板框 30 × 80 mm；数据来源为最终 BOM、Pick&Place 与 Protel2 网表合并生成的 component_master_utf8.csv。</p>\n' + table(
    '表 3　Biomimetic_Butterfly v7 全部 125 个元器件明细',
    DETAIL_HEADERS, detail_rows, DETAIL_WIDTHS
)

files = table(
    '表 4　最终打样文件清单（目录 E:\\work\\Biomimetic_Butterfly\\hardware\\）',
    ['文件名', '大小', '说明'],
    [
        ['Biomimetic_Butterfly_v7_FINAL_Gerber.zip', '320,800 B', '18 条目：4 铜层 + 丝印/阻焊/钢网/板框/钻孔/飞针测试'],
        ['Biomimetic_Butterfly_v7_FINAL_BOM.csv', '9,906 B', '61 行物料 / 125 器件，EDA 原生 UTF-16 LE + TSV'],
        ['Biomimetic_Butterfly_v7_FINAL_PickAndPlace.csv', '50,950 B', '125 行坐标，EDA 原生 UTF-16 LE + TSV'],
        ['Biomimetic_Butterfly_v7_FINAL_Netlist.net', '135,422 B', 'Protel2，96 网络 / 421 引脚'],
        ['Biomimetic_Butterfly_v7_FINAL_BOM_UTF8.csv', '标准 UTF-8 CSV', '与原生 BOM 同内容，便于 Excel 打开'],
        ['Biomimetic_Butterfly_v7_FINAL_PickAndPlace_UTF8.csv', '标准 UTF-8 CSV', '与原生坐标同内容，便于 Excel 打开'],
    ]
)

body4 = '<h1 id="section-4">四、最终打样文件与关键器件资料</h1>\n<p>最终打样文件已按修正后的 V7.0 丝印版本重新导出并逐项校验。</p>\n' + files + '\n<p>关键器件数据手册链接（U15 TPS61088RHLR、L2 MWSA1004-1R0MT、U16 INA180A2IDBVT、U17 LGS4056HEP-4.35、U18 TLP281-4、C1 CL05A106MP5NUNC 等）见数据源 component_master_utf8.csv 的 Datasheet 列；表 3 已列出全部 125 个器件的立创料号与主要网络。</p>\n</section>\n'

doc = '<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n<meta name="docx-page-size" content="A4">\n<title>Biomimetic_Butterfly v7 详细元器件表</title>\n<style>' + style + '</style>\n</head>\n<body>\n' + cover + toc + body1 + compare + body2 + detail + body4 + '</body>\n</html>\n'
out = W + '/stage2/formatted-Biomimetic_Butterfly_v7_详细元器件表.html'
open(out, 'w', encoding='utf-8').write(doc)
print('written', out, len(doc), 'bytes, detail rows', len(detail_rows))
