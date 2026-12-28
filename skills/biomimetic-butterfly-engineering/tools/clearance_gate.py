#!/usr/bin/env python3
"""BF-CLR 装配间隙闸门：U1 / U3 3D 本体碰撞、Y 向净空、坐标与旋转。

用法:
    python tools/clearance_gate.py [--root <项目根>] [--out report.json]
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gate_common as gc  # noqa: E402


def run(root: Path) -> dict:
    rules = gc.load_rules()
    checks: list[dict] = []
    metrics: dict = {}

    # 1) 同层碰撞
    try:
        summary = gc.load_json(root / "final-check" / "u3_recheck_summary.json")
        u = summary["u1u3"]
        collisions = summary.get("bodies3dCollisions", [])
        same_layer = bool(u.get("sameLayer"))
        metrics.update({"same_layer": same_layer, "collisions": len(collisions)})
        checks.append(gc.check("BF-CLR-01", same_layer and len(collisions) == 0,
                               {"same_layer": same_layer, "collisions": collisions}))
    except Exception as e:  # noqa: BLE001
        return gc.build_result("clearance", "BF-CLR", [gc.check("BF-CLR-01", False, {"error": str(e)})])

    # 2) 间隙
    th = gc.threshold(rules, "BF-CLR-02")
    gap_mil = round(u["u1Box"][1] - u["u3Box"][3], 4)
    gap_mm = round(gap_mil * 0.0254, 4)
    metrics.update({"gap_mil": gap_mil, "gap_mm": gap_mm})
    ok = (abs(gap_mil - th["gap_mil"]) <= th["tol"]
          and abs(gap_mm - th["gap_mm"]) <= th["tol"] * 10
          and gap_mm >= th["min_gap_mm"])
    checks.append(gc.check("BF-CLR-02", ok,
                           {"gap_mil": gap_mil, "gap_mm": gap_mm, "expected_gap_mil": th["gap_mil"],
                            "min_gap_mm": th["min_gap_mm"],
                            "u1Box": u["u1Box"], "u3Box": u["u3Box"]}))

    # 3) 主表坐标
    th = gc.threshold(rules, "BF-CLR-03")
    try:
        master = gc.load_json(root / "final-check" / "component_master.json")
        by_des = {r["位号"]: r for r in master}
        detail = {}
        ok = True
        for des, want in th.items():
            row = by_des.get(des)
            if row is None:
                detail[des] = {"error": "主表缺少位号"}
                ok = False
                continue
            got = {"x": float(row["中心X(mm)"]), "y": float(row["中心Y(mm)"]),
                   "layer": row["贴装层"]}
            if "rot" in want:
                got["rot"] = int(float(row["旋转(°)"]))
            detail[des] = {"got": got, "want": want}
            for k, v in want.items():
                if isinstance(v, str):
                    if got.get(k) != v:
                        ok = False
                elif abs(float(got.get(k, 1e9)) - float(v)) > 1e-6:
                    ok = False
        checks.append(gc.check("BF-CLR-03", ok, detail))
    except Exception as e:  # noqa: BLE001
        checks.append(gc.check("BF-CLR-03", False, {"error": str(e)}))

    return gc.build_result("clearance", "BF-CLR", checks, metrics)


def main() -> int:
    gc.ensure_utf8_stdout()
    ap = argparse.ArgumentParser()
    ap.add_argument("--root")
    ap.add_argument("--out")
    args = ap.parse_args()
    res = run(gc.resolve_root(args.root))
    gc.dump(res)
    if args.out:
        Path(args.out).write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
    return 0 if res["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
