#!/usr/bin/env python3
"""BF-NET 网表闸门：规模、三份网表一致性、VBAT_ADC 分压拓扑。

用法:
    python tools/netlist_gate.py [--root <项目根>] [--out report.json]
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
    try:
        prefix = gc.final_prefix(root)
        final = gc.parse_protel_netlist(root / "hardware" / f"{prefix}_Netlist.net")
    except Exception as e:  # noqa: BLE001
        return gc.build_result("netlist", "BF-NET", [gc.check("BF-NET-01", False, {"error": str(e)})])

    # 1) 规模
    th = gc.threshold(rules, "BF-NET-01")
    pins = sum(len(v) for v in final.values())
    metrics.update({"nets": len(final), "pins": pins})
    checks.append(gc.check("BF-NET-01", len(final) == th["nets"] and pins == th["pins"],
                           {"nets": len(final), "pins": pins, "expected_nets": th["nets"], "expected_pins": th["pins"]}))

    # 2/3) 与原理图 / PCB 网表逐网络逐引脚比对
    th2 = gc.threshold(rules, "BF-NET-02")
    for rule_id, fname, label in (("BF-NET-02", "sch_netlist.net", "原理图"),
                                  ("BF-NET-03", "pcb_netlist.net", "PCB")):
        th = gc.threshold(rules, rule_id)
        try:
            other = gc.parse_protel_netlist(root / "final-check" / fname)
            diffs = []
            for net in sorted(set(final) | set(other)):
                if final.get(net) != other.get(net):
                    diffs.append({
                        "net": net,
                        "only_final": sorted((final.get(net) or set()) - (other.get(net) or set())),
                        "only_other": sorted((other.get(net) or set()) - (final.get(net) or set())),
                    })
            metrics[f"{fname.split('_')[0]}_diff"] = len(diffs)
            checks.append(gc.check(rule_id, len(diffs) <= th["max_diff"],
                                   {"label": label, "diff_count": len(diffs), "sample": diffs[:5]}))
        except Exception as e:  # noqa: BLE001
            checks.append(gc.check(rule_id, False, {"error": str(e)}))

    # 4) VBAT_ADC 拓扑
    th = gc.threshold(rules, "BF-NET-04")
    try:
        want = set(th["vbat_adc"])
        got = set(final.get("VBAT_ADC", set()))
        vbat_ok = th["vbat_must_contain"] in final.get("VBAT", set())
        gnd_ok = all(p in final.get("GND", set()) for p in th["gnd_must_contain"])
        ok = got == want and vbat_ok and gnd_ok
        checks.append(gc.check("BF-NET-04", ok,
                               {"VBAT_ADC": sorted(got), "expected": sorted(want),
                                "R9-1_in_VBAT": vbat_ok, "R10-2_C15-2_in_GND": gnd_ok}))
    except Exception as e:  # noqa: BLE001
        checks.append(gc.check("BF-NET-04", False, {"error": str(e)}))

    return gc.build_result("netlist", "BF-NET", checks, metrics)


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
