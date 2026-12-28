#!/usr/bin/env python3
"""BF-DLV 交付物闸门：Gerber / BOM / Pick&Place / 主表 / 版本丝印 / NC 焊盘。

用法:
    python tools/deliverable_gate.py [--root <项目根>] [--out report.json]
退出码: 0=全部通过; 1=存在未通过项。
"""
from __future__ import annotations

import argparse
import sys
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gate_common as gc  # noqa: E402


def run(root: Path) -> dict:
    rules = gc.load_rules()
    checks: list[dict] = []
    metrics: dict = {}

    try:
        prefix = gc.final_prefix(root)
        hw = root / "hardware"
    except Exception as e:  # noqa: BLE001
        return gc.build_result("deliverable", "BF-DLV", [gc.check("BF-DLV-01", False, {"error": str(e)})])

    # 1) Gerber
    th = gc.threshold(rules, "BF-DLV-01")
    gerber = hw / f"{prefix}_Gerber.zip"
    try:
        with zipfile.ZipFile(gerber) as z:
            names = z.namelist()
        missing = [n for n in th["required"] if n not in names]
        metrics["gerber_entries"] = len(names)
        checks.append(gc.check("BF-DLV-01", len(names) == th["entries"] and not missing,
                               {"entries": len(names), "expected_entries": th["entries"], "missing_required": missing}))
    except Exception as e:  # noqa: BLE001
        checks.append(gc.check("BF-DLV-01", False, {"error": str(e)}))

    # 2) BOM
    th = gc.threshold(rules, "BF-DLV-02")
    bom_designators: list[str] = []
    try:
        _header, rows = gc.read_bom(root)
        for r in rows:
            bom_designators += [d.strip() for d in r[3].split(",") if d.strip()]
        qty = sum(int(r[1]) for r in rows)
        metrics.update({"bom_rows": len(rows), "bom_qty": qty, "bom_designators": len(set(bom_designators))})
        ok = (len(rows) == th["rows"] and qty == th["total_qty"]
              and len(bom_designators) == th["unique_designators"]
              and len(set(bom_designators)) == th["unique_designators"])
        checks.append(gc.check("BF-DLV-02", ok,
                               {"rows": len(rows), "qty": qty, "designators": len(bom_designators),
                                "unique_designators": len(set(bom_designators))}))
    except Exception as e:  # noqa: BLE001
        checks.append(gc.check("BF-DLV-02", False, {"error": str(e)}))

    # 3) Pick&Place 位号集合
    th = gc.threshold(rules, "BF-DLV-03")
    try:
        with open(hw / f"{prefix}_PickAndPlace_UTF8.csv", encoding="utf-8-sig", newline="") as f:
            import csv
            pnp_rows = list(csv.reader(f))
        pnp_designators = [r[0] for r in pnp_rows[1:]]
        same = set(pnp_designators) == set(bom_designators)
        metrics["pnp_rows"] = len(pnp_designators)
        checks.append(gc.check("BF-DLV-03", len(pnp_designators) == th["rows"] and same,
                               {"rows": len(pnp_designators), "designator_set_equal_bom": same,
                                "only_pnp": sorted(set(pnp_designators) - set(bom_designators)),
                                "only_bom": sorted(set(bom_designators) - set(pnp_designators))}))
    except Exception as e:  # noqa: BLE001
        checks.append(gc.check("BF-DLV-03", False, {"error": str(e)}))

    # 4) 主表数据源
    th = gc.threshold(rules, "BF-DLV-04")
    try:
        master = gc.load_json(root / "final-check" / "component_master.json")
        m_des = {r["位号"] for r in master}
        metrics["master_rows"] = len(master)
        checks.append(gc.check("BF-DLV-04", len(master) == th["rows"] and m_des == set(bom_designators),
                               {"rows": len(master), "designator_set_equal_bom": m_des == set(bom_designators),
                                "only_master": sorted(m_des - set(bom_designators)),
                                "only_bom": sorted(set(bom_designators) - m_des)}))
    except Exception as e:  # noqa: BLE001
        checks.append(gc.check("BF-DLV-04", False, {"error": str(e)}))

    # 5) 版本丝印（来自最终 EDA 复验记录）
    th = gc.threshold(rules, "BF-DLV-05")
    try:
        fv = gc.load_json(root / "final-check" / "fix_verify.json")
        strings = list(fv.get("versionStringsAfter", []))
        metrics["version_strings"] = strings
        missing = [s for s in th["required"] if s not in strings]
        leftover = [s for s in th["forbidden"] if s in strings]
        checks.append(gc.check("BF-DLV-05", not missing and not leftover,
                               {"version_strings": strings, "missing": missing, "forbidden_found": leftover}))
    except Exception as e:  # noqa: BLE001
        checks.append(gc.check("BF-DLV-05", False, {"error": str(e)}))

    # 6) NC 空焊盘
    th = gc.threshold(rules, "BF-DLV-06")
    try:
        fv = gc.load_json(root / "final-check" / "fix_verify.json")
        n = int(fv.get("emptyPadsCount", -1))
        metrics["nc_pads"] = n
        checks.append(gc.check("BF-DLV-06", n == th["nc_pads"], {"nc_pads": n, "expected": th["nc_pads"]}))
    except Exception as e:  # noqa: BLE001
        checks.append(gc.check("BF-DLV-06", False, {"error": str(e)}))

    return gc.build_result("deliverable", "BF-DLV", checks, metrics)


def main() -> int:
    gc.ensure_utf8_stdout()
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", help="项目根目录（默认从 skill 位置推两级的上一级）")
    ap.add_argument("--out", help="写入 JSON 报告路径")
    args = ap.parse_args()
    res = run(gc.resolve_root(args.root))
    gc.dump(res)
    if args.out:
        Path(args.out).write_text(__import__("json").dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
    return 0 if res["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
