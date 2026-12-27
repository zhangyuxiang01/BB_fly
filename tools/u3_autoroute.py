# -*- coding: utf-8 -*-
"""U3 移动后的局部自动布线：多层 A* + 过孔，生成可注入 CLI 的增删方案。"""
import json, math, heapq, sys, collections

BASE = 'E:/work/Biomimetic_Butterfly/'
g = json.load(open(BASE + 'final-check/u3_geom.json', encoding='utf-8'))
LINES = g['lines']     # [id, net, layer, x1,y1,x2,y2, w]
VIAS  = g['vias']      # [id, net, x,y, d, drill]
PADS  = g['pads']      # [id, comp, num, net, layer, x,y,rot, padSpec]

X0, X1, Y0, Y1, STEP = 620.0, 1080.0, 1890.0, 2320.0, 2.5
NX = int((X1 - X0) / STEP) + 1
NY = int((Y1 - Y0) / STEP) + 1
LAYERS = [1, 15, 16, 2]
W = 5.0
HALF = W / 2.0
CLR = 5.0
MARGIN = 1.0

# 只保留局部对象以加速
EX = 40.0
L_NEAR = [l for l in LINES if not (max(l[3], l[5]) < X0-EX or min(l[3], l[5]) > X1+EX or max(l[4], l[6]) < Y0-EX or min(l[4], l[6]) > Y1+EX)]
V_NEAR = [v for v in VIAS if X0-EX <= v[2] <= X1+EX and Y0-EX <= v[3] <= Y1+EX]
P_NEAR = [p for p in PADS if X0-EX <= p[5] <= X1+EX and Y0-EX <= p[6] <= Y1+EX]


def dseg(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    if dx*dx + dy*dy == 0:
        return math.hypot(px-ax, py-ay)
    t = max(0.0, min(1.0, ((px-ax)*dx + (py-ay)*dy)/(dx*dx+dy*dy)))
    return math.hypot(px-(ax+t*dx), py-(ay+t*dy))


def pad_bbox(p):
    spec = p[8]
    shape = spec[0]
    w, h = float(spec[1]), float(spec[2])
    r = ((float(p[7] or 0) % 360) + 360) % 360
    if abs(r-90) < 1 or abs(r-270) < 1:
        w, h = h, w
    return (p[5]-w/2, p[6]-h/2, p[5]+w/2, p[6]+h/2)


def rect_dist(px, py, b):
    return math.hypot(max(b[0]-px, px-b[2], 0.0), max(b[1]-py, py-b[3], 0.0))


P_BB = [(p, pad_bbox(p)) for p in P_NEAR]


def build_grid(net, extra_lines=(), extra_vias=()):
    """返回 B[lay][ix][iy]=走线是否受阻, V[ix][iy]=是否允许在该点放换层过孔"""
    ls = list(L_NEAR) + list(extra_lines)
    vs = list(V_NEAR) + list(extra_vias)
    B = {}
    for lay in LAYERS:
        l_lay = [l for l in ls if l[2] == lay and l[1] != net]
        p_lay = [b for p, b in P_BB if p[3] != net and (p[4] == 12 or p[4] == lay)]
        mat = [[False]*NY for _ in range(NX)]
        for ix in range(NX):
            x = X0 + ix*STEP
            for iy in range(NY):
                y = Y0 + iy*STEP
                hit = False
                for l in l_lay:
                    if max(l[3], l[5]) < x-14 or min(l[3], l[5]) > x+14 or max(l[4], l[6]) < y-14 or min(l[4], l[6]) > y+14:
                        continue
                    if dseg(x, y, l[3], l[4], l[5], l[6]) < l[7]/2 + HALF + CLR + MARGIN:
                        hit = True; break
                if not hit:
                    for v in vs:
                        if v[1] == net: continue
                        if math.hypot(x-v[2], y-v[3]) < v[4]/2 + HALF + CLR + MARGIN:
                            hit = True; break
                if not hit:
                    for b in p_lay:
                        if b[0]-9 <= x <= b[2]+9 and b[1]-9 <= y <= b[3]+9 and rect_dist(x, y, b) < HALF + CLR + MARGIN:
                            hit = True; break
                mat[ix][iy] = hit
        B[lay] = mat
    V = []
    for ix in range(NX):
        x = X0 + ix*STEP
        row = []
        for iy in range(NY):
            y = Y0 + iy*STEP
            ok = True
            for v in vs:
                if v[1] == net: continue
                if math.hypot(x-v[2], y-v[3]) < v[4]/2 + 6 + CLR + MARGIN:
                    ok = False; break
            if ok:
                for l in ls:
                    if l[1] == net: continue
                    if max(l[3], l[5]) < x-15 or min(l[3], l[5]) > x+15 or max(l[4], l[6]) < y-15 or min(l[4], l[6]) > y+15:
                        continue
                    if dseg(x, y, l[3], l[4], l[5], l[6]) < l[7]/2 + 6 + CLR + MARGIN:
                        ok = False; break
            if ok:
                for p, b in P_BB:
                    if p[3] == net: continue
                    if p[4] not in (1, 2, 12) and p[4] not in LAYERS: continue
                    if rect_dist(x, y, b) < 6 + CLR + MARGIN:
                        ok = False; break
            row.append(ok)
        V.append(row)
    return B, V


def snap(x, y):
    return int(round((x-X0)/STEP)), int(round((y-Y0)/STEP))


def route(net, sx, sy, slay, tx, ty, tlay, extra_lines=(), extra_vias=(), allow_via=True):
    B, V = build_grid(net, extra_lines, extra_vias)
    sxi, syi = snap(sx, sy)
    txi, tyi = snap(tx, ty)
    LAY = LAYERS
    def idx(ix, iy, li): return (li*NX + ix)*NY + iy
    # 起终点强制局部可通行（自身焊盘附近）
    starts = []
    for li, lay in enumerate(LAY):
        if lay == slay or (slay == 12 and lay in LAY):
            for dxi in range(-2, 3):
                for dyi in range(-2, 3):
                    ix, iy = sxi+dxi, syi+dyi
                    if 0 <= ix < NX and 0 <= iy < NY:
                        starts.append((0.0, idx(ix, iy, li)))
    target = set()
    for li, lay in enumerate(LAY):
        if lay == tlay or (tlay == 12 and lay in LAY):
            for dxi in range(-2, 3):
                for dyi in range(-2, 3):
                    ix, iy = txi+dxi, tyi+dyi
                    if 0 <= ix < NX and 0 <= iy < NY:
                        target.add(idx(ix, iy, li))
    DIRS = [(1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)]
    pq = []
    dist = {}
    prev = {}
    for d, k in starts:
        if d < dist.get(k, 1e18):
            dist[k] = d; heapq.heappush(pq, (d, k))
    best = None
    while pq:
        d, k = heapq.heappop(pq)
        if d > dist.get(k, 1e18) + 1e-6: continue
        if k in target: best = k; break
        li, rem = divmod(k, NX*NY); ix, iy = divmod(rem, NY)
        lay = LAY[li]
        for dx, dy in DIRS:
            nx, ny = ix+dx, iy+dy
            if not (0 <= nx < NX and 0 <= ny < NY): continue
            if B[lay][nx][ny]: continue
            if dx and dy and (B[lay][ix+dx][iy] or B[lay][ix][iy+dy]): continue
            nd = d + math.hypot(dx, dy)*STEP + (0.2 if (dx and dy) else 0.0)
            nk = idx(nx, ny, li)
            if nd < dist.get(nk, 1e18):
                dist[nk] = nd; prev[nk] = k; heapq.heappush(pq, (nd, nk))
        if allow_via and V[ix][iy]:
            for nli, nlay in enumerate(LAY):
                if nli == li: continue
                if B[nlay][ix][iy]: continue
                nd = d + 42.0
                nk = idx(ix, iy, nli)
                if nd < dist.get(nk, 1e18):
                    dist[nk] = nd; prev[nk] = k; heapq.heappush(pq, (nd, nk))
    if best is None:
        return None
    path = []
    k = best
    while k in prev:
        li, rem = divmod(k, NX*NY); ix, iy = divmod(rem, NY)
        path.append((X0+ix*STEP, Y0+iy*STEP, LAY[li])); k = prev[k]
    li, rem = divmod(k, NX*NY); ix, iy = divmod(rem, NY)
    path.append((X0+ix*STEP, Y0+iy*STEP, LAY[li]))
    path.reverse()
    # 拼接真实起终点
    if math.hypot(path[0][0]-sx, path[0][1]-sy) > 0.01:
        path.insert(0, (sx, sy, slay if slay in LAY else LAY[0]))
    if math.hypot(path[-1][0]-tx, path[-1][1]-ty) > 0.01:
        path.append((tx, ty, tlay if tlay in LAY else LAY[0]))
    # 简化：按层分段 + 去共线
    segs = []
    cur = [path[0]]
    for p in path[1:]:
        if p[2] != cur[-1][2]:
            segs.append(cur); cur = [p]
        else:
            cur.append(p)
    segs.append(cur)
    out_segs = []
    for seg in segs:
        pts = [(round(p[0], 2), round(p[1], 2)) for p in seg]
        simp = simplify(net, seg[0][2], pts, extra_lines, extra_vias)
        if len(simp) >= 2:
            out_segs.append((seg[0][2], simp))
    vias = []
    for i in range(1, len(path)):
        if path[i][2] != path[i-1][2]:
            vias.append((round(path[i][0], 2), round(path[i][1], 2)))
    return dict(cost=round(dist[best], 1), vias=vias, segs=out_segs)


def seg_clear(net, lay, p1, p2, extra_lines=(), extra_vias=()):
    """精确几何校验：线段对所有异网线/过孔/焊盘是否满足 5mil 间距"""
    ax, ay = p1; bx, by = p2
    def dpoint_seg(px, py): return dseg(px, py, ax, ay, bx, by)
    for l in list(L_NEAR) + list(extra_lines):
        if l[1] == net or l[2] != lay: continue
        if max(l[3], l[5]) < min(ax, bx)-16 or min(l[3], l[5]) > max(ax, bx)+16 or max(l[4], l[6]) < min(ay, by)-16 or min(l[4], l[6]) > max(ay, by)+16:
            continue
        # 线段-线段最小距离：端点互投 + 相交判定
        if seg_intersect((ax, ay), (bx, by), (l[3], l[4]), (l[5], l[6])): return False
        d = min(dpoint_seg(l[3], l[4]), dpoint_seg(l[5], l[6]),
                dseg(ax, ay, l[3], l[4], l[5], l[6]), dseg(bx, by, l[3], l[4], l[5], l[6]))
        if d < l[7]/2 + HALF + CLR - 0.15: return False
    for v in list(V_NEAR) + list(extra_vias):
        if v[1] == net: continue
        if dpoint_seg(v[2], v[3]) < v[4]/2 + HALF + CLR - 0.15: return False
    for p, b in P_BB:
        if p[3] == net or not (p[4] == 12 or p[4] == lay): continue
        d = min(dseg(b[0], b[1], ax, ay, bx, by), dseg(b[2], b[1], ax, ay, bx, by),
                dseg(b[0], b[3], ax, ay, bx, by), dseg(b[2], b[3], ax, ay, bx, by),
                rect_dist(ax, ay, b), rect_dist(bx, by, b))
        if d < HALF + CLR - 0.15: return False
    return True


def seg_intersect(a, b, c, d):
    def cross(o, p, q): return (p[0]-o[0])*(q[1]-o[1]) - (p[1]-o[1])*(q[0]-o[0])
    c1, c2 = cross(a, b, c), cross(a, b, d)
    c3, c4 = cross(c, d, a), cross(c, d, b)
    return (c1*c2 < -1e-9) and (c3*c4 < -1e-9)


def is_manhattan_or_45(p1, p2):
    dx, dy = abs(p2[0]-p1[0]), abs(p2[1]-p1[1])
    return dx < 0.05 or dy < 0.05 or abs(dx-dy) < 0.05


def simplify(net, lay, pts, extra_lines=(), extra_vias=()):
    """在精确碰撞检查下把 A* 锯齿折线拉直成最少段数的横平竖直/45° 折线"""
    if len(pts) <= 2: return pts
    out = [pts[0]]
    i = 0
    while i < len(pts)-1:
        best = i+1
        for j in range(len(pts)-1, i, -1):
            if not is_manhattan_or_45(pts[i], pts[j]): continue
            if seg_clear(net, lay, pts[i], pts[j], extra_lines, extra_vias):
                best = j; break
        out.append(pts[best]); i = best
    return out


def obj_of(oid):
    for p in PADS:
        if p[0] == oid: return ('PAD', p[3], p[4], p[5], p[6])
    for l in LINES:
        if l[0] == oid: return ('LINE', l[1], l[2], l[3], l[4], l[5], l[6])
    for v in VIAS:
        if v[0] == oid: return ('VIA', v[1], 12, v[2], v[3])
    return None


def main():
    rats = g['ratlines']['items']
    # 按端点对象精确取坐标与层
    jobs = []
    for r in rats:
        a = obj_of(r['startId']); b = obj_of(r['endId'])
        if not a or not b:
            print('MISSING OBJ', r['net'], r['startId'], r['endId']); continue
        sa = (r['start']['x'], r['start']['y'], a[2])
        sb = (r['end']['x'], r['end']['y'], b[2])
        jobs.append((r['net'], sa, sb, r['startId'], r['endId']))
    # 同一焊盘/同点的零长度先处理：若同层直接短接，不同层补过孔
    extraL, extraV = [], []
    plans = []
    for net, sa, sb, aid, bid in jobs:
        d = math.hypot(sa[0]-sb[0], sa[1]-sb[1])
        if d < 0.1 and sa[2] == sb[2]:
            plans.append(dict(net=net, kind='same', a=aid, b=bid, note='same-layer coincident endpoints'))
            continue
        res = route(net, sa[0], sa[1], sa[2], sb[0], sb[1], sb[2], extraL, extraV)
        if res is None:
            plans.append(dict(net=net, kind='FAILED', a=(round(sa[0],1),round(sa[1],1),sa[2]), b=(round(sb[0],1),round(sb[1],1),sb[2])))
        else:
            plans.append(dict(net=net, kind='route', a=(round(sa[0],1),round(sa[1],1),sa[2]), b=(round(sb[0],1),round(sb[1],1),sb[2]), **res))
            for lay, pts in res['segs']:
                for i in range(len(pts)-1):
                    extraL.append(['PLAN', net, lay, pts[i][0], pts[i][1], pts[i+1][0], pts[i+1][1], W])
            for vx, vy in res['vias']:
                extraV.append(['PLAN', net, vx, vy, 12, 6])
    json.dump(plans, open(BASE + 'final-check/u3_route_plans.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    for p in plans:
        if p['kind'] == 'route':
            print(p['net'].ljust(10), 'cost', p['cost'], 'vias', len(p['vias']), 'segs', sum(len(s[1])-1 for s in p['segs']), p['a'], '->', p['b'])
        else:
            print(p['net'].ljust(10), p['kind'], p.get('a'), '->', p.get('b'), 'at', p.get('x'), p.get('y'))


if __name__ == '__main__':
    main()
