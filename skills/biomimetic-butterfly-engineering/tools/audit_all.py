#!/usr/bin/env python3
"""一键汇总：依次运行全部闸门，输出统一审计报告与退出码。

用法:
    python tools/audit_all.py [--root <项目根>] [--out audit_report.json]
退出码: 0=全部通过; 1=存在未通过闸门。
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import battery_gate  # noqa: E402
import clearance_gate  # noqa: E402
import deliverable_gate  # noqa: E402
import gate_common as gc  # noqa: E402
import netlist_gate  # noqa: E402

GATES = [
    ("deliverable", deliverable_gate.run),
    ("netlist", netlist_gate.run),
    ("clearance", clearance_gate.run),
    ("battery", battery_gate.run),
]


def run(root: Path) -> dict:
    results = []
    for name, fn in GATES:
        try:
            results.append(fn(root))
        except Exception as e:  # noqa: BLE001
            results.append({"gate": name, "passed": False, "failed": ["EXCEPTION"],
                            "checks": [], "metrics": {}, "error": str(e)})
    failed = [r["gate"] for r in results if not r.get("passed")]
    total_checks = sum(len(r.get("checks", [])) for r in results)
    failed_checks = sum(1 for r in results for c in r.get("checks", []) if not c.get("ok"))
    return {
        "skill": "biomimetic-butterfly-engineering",
        "rule_set": "rules/butterfly-rules.json",
        "passed": not failed,
        "summary": {
            "gates": len(results),
            "gates_passed": len(results) - len(failed),
            "checks": total_checks,
            "checks_passed": total_checks - failed_checks,
            "failed_gates": failed,
        },
        "gates": results,
    }


def main() -> int:
    gc.ensure_utf8_stdout()
    ap = argparse.ArgumentParser()
    ap.add_argument("--root")
    ap.add_argument("--out")
    args = ap.parse_args()
    report = run(gc.resolve_root(args.root))
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if args.out:
        Path(args.out).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
