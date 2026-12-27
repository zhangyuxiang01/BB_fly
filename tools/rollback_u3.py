# -*- coding: utf-8 -*-
"""精确回退：以 21:51 最终 Gerber（21:50 打样态）为基准，撤销 U3 移动后的自动拆线/重布。

判定规则：
- 当前存在、但 21:51 Gerber 中不存在的走线/过孔 -> 我后续新建，删除
- 21:51 Gerber 中存在、但当前不存在的走线/过孔 -> 我后续删除，恢复（几何取自 21:27 原生副本）
"""
import json, re, zipfile, math

BASE = 'E:/work/Biomimetic_Butterfly/'
GERBER = BASE + 'hardware/Biomimetic_Butterfly_v7_FINAL_Gerber.zip'
SRC = BASE + 'promo-video/work/project-copy/Biomimetic_Butterfly v7/pcb/PCB1.epcb2'
CUR = BASE + 'final-check/u3_geom.json'
MIL = 1.0 / 0.0254
LAYER_FILE = {1: 'Gerber_TopLayer.GTL', 15: 'Gerber_InnerLayer1.G1',
              16: 'Gerber_InnerLayer2.G2', 2: 'Gerber_BottomLayer.GBL'}

def parse_epcb2(path):
    lines, vias = {}, {}
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for rec in s.split('|\n'):
        if '||' not in rec: continue
        h, b = rec.split('||', 1)
        try: ho, bo = json.loads(h), json.loads(b)
        except Exception: continue
        t, pid = ho.get('type'), ho.get('id')
        if t == 'LINE':
            lines[pid] = [bo.get('netName', ''), bo.get('layerId'), round(float(bo.get('startX')), 3),
                          round(float(bo.get('startY')), 3), round(float(bo.get('endX')), 3),
                          round(float(bo.get('endY')), 3), bo.get('width')]
        elif t == 'VIA':
            vias[pid] = bo
    return lines, vias

def parse_gerber_lines(text):
    """返回 [(x1,y1,x2,y2)] 单位 mil"""
    segs, pos = [], None
    for m in re.finditer(r'X(-?\d+)Y(-?\d+)D0([123])', text):
        x = int(m.group(1)) / 1e5 * MIL
        y = int(m.group(2)) / 1e5 * MIL
        op = m.group(3)
        if op == '2':
            pos = (x, y)
        elif op == '1' and pos:
            segs.append((pos[0], pos[1], x, y))
            pos = (x, y)
    return segs

z = zipfile.ZipFile(GERBER)
gerbSegs = {}
for lay, fn in LAYER_FILE.items():
    gerbSegs[lay] = parse_gerber_lines(z.read(fn).decode('latin1'))
    print('gerber', lay, fn, len(gerbSegs[lay]))

# 过孔坐标（mm -> mil）
drill = z.read('Drill_PTH_Through_Via.DRL').decode('latin1')
gerbVias = [(float(m.group(1)) * MIL, float(m.group(2)) * MIL)
            for m in re.finditer(r'X(-?[\d.]+)Y(-?[\d.]+)', drill)]
print('gerber vias', len(gerbVias))

def seg_covered(line, segs, tol=0.03):
    """判断原生线段 (x1,y1,x2,y2) 是否被某条 Gerber 线段覆盖"""
    _, lay, x1, y1, x2, y2, _w = line
    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy)
    if L < 1e-6: return False
    ux, uy = dx / L, dy / L
    for gx1, gy1, gx2, gy2 in segs:
        gdx, gdy = gx2 - gx1, gy2 - gy1
        gL = math.hypot(gdx, gdy)
        if gL < 1e-6: continue
        gux, guy = gdx / gL, gdy / gL
        if abs(ux * guy - uy * gux) > 0.002: continue   # 不平行
        # 两端点到 Gerber 直线的垂直距离
        d1 = abs((x1 - gx1) * guy - (y1 - gy1) * gux)
        d2 = abs((x2 - gx1) * guy - (y2 - gy1) * gux)
        if d1 > tol or d2 > tol: continue
        # 投影是否落在 Gerber 线段范围内
        t1 = (x1 - gx1) * gux + (y1 - gy1) * guy
        t2 = (x2 - gx1) * gux + (y2 - gy1) * guy
        if min(t1, t2) >= -tol and max(t1, t2) <= gL + tol:
            return True
    return False

baseL, baseV = parse_epcb2(SRC)
cur = json.load(open(CUR, encoding='utf-8'))
curL = {l[0]: [l[1], l[2], round(float(l[3]), 3), round(float(l[4]), 3),
               round(float(l[5]), 3), round(float(l[6]), 3), l[7]] for l in cur['lines']}
curV = {v[0]: v[1:] for v in cur['vias']}

# 1) 当前文档中的线，按 Gerber 判定是否属于 21:50 原有
deleteL = [k for k, v in curL.items() if not seg_covered(v, gerbSegs.get(v[1], []))]
keepNotBase = [k for k in curL if k not in baseL and k not in set(deleteL)]
print('current lines:', len(curL), 'delete (not in 21:50 Gerber):', len(deleteL),
      'kept but not in 21:27 IDs:', len(keepNotBase))

# 2) 当前过孔，按 Gerber 钻孔判定
def via_in_gerber(a):
    x, y = float(a[1]), float(a[2])
    return any(math.hypot(x - gx, y - gy) <= 0.05 for gx, gy in gerbVias)
deleteV = [k for k, v in curV.items() if not via_in_gerber(v)]
print('current vias:', len(curV), 'delete (not in 21:50 drill):', len(deleteV))

# 3) 恢复我删除的原始对象（21:27 原生副本几何）
myDelL = set("""0035093b869d92ea 08278d0e46805b19 128ec2f3d923fc68 29d567148d4bb920 3eae2ec945c8631c
4bdac2ad80425865 4c4728f58b57db1e 4eeba50398df0d6e 55ba1bf644fc95ea 571d0abd0c369961
58aeb06e588bb5bf 5a4bfe579f6caed2 64bec865a947ac4f 64e28cd411db0e29 6aa8c5bf7d0a536a
725b4b168415f7d1 727e49f23778e14b 7628a389c08b268a 89423e0d8ff5593d 8f8fbe3a81959633
9392dd7e5bdb7606 9b6cca091b29d0b0 d795f09b3f7169ba da48903e78af7920 de341cc90c1abfd0
df73d027bbea1868 ea51bf055b80866a a0f3358bd4991a20 b52aad457592fc67 42afd7c1578875a5""".split())
myDelV = set("""09407f65a076b33a 1983aa7c36be9b2d 2435e268072c3605 4131cec5b6350ef3
70a3615b7df4081d ac69d541714c24aa b962c1d828f49785 c0a59cecd3bfb620 ee57e6db46600fb9""".split())
restoreL = {k: baseL[k] for k in sorted(myDelL & set(baseL))}
restoreV = {k: baseV[k] for k in sorted(myDelV & set(baseV))}
print('restore lines:', len(restoreL), 'restore vias:', len(restoreV))
print('expected counts after rollback: lines', len(curL) - len(deleteL) + len(restoreL),
      'vias', len(curV) - len(deleteV) + len(restoreV))

plan = {
    'deleteLines': sorted(deleteL), 'deleteVias': sorted(deleteV),
    'restoreLines': restoreL, 'restoreVias': restoreV,
}
with open(BASE + 'final-check/u3_rollback_plan.json', 'w', encoding='utf-8') as f:
    json.dump(plan, f, ensure_ascii=False, indent=1)
print('saved u3_rollback_plan.json')
