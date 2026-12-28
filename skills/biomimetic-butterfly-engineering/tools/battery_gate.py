#!/usr/bin/env python3
"""BF-PWR 电源/电池采样闸门：BOM 参数、固件分压比、ADC 电压、电量阈值单调性。

用法:
    python tools/battery_gate.py [--root <项目根>] [--out report.json]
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

    # 1) BOM 参数
    th = gc.threshold(rules, "BF-PWR-01")
    try:
        got = {d: gc.bom_value(root, d) for d in th}
        checks.append(gc.check("BF-PWR-01", all(got[d] == th[d] for d in th), {"got": got, "expected": th}))
    except Exception as e:  # noqa: BLE001
        checks.append(gc.check("BF-PWR-01", False, {"error": str(e)}))

    text = ""
    try:
        text = (root / "firmware" / "main" / "bfly_config.h").read_text(encoding="utf-8")
    except Exception as e:  # noqa: BLE001
        for rid in ("BF-PWR-02", "BF-PWR-03", "BF-PWR-04"):
            checks.append(gc.check(rid, False, {"error": str(e)}))
        return gc.build_result("battery", "BF-PWR", checks, metrics)

    # 2) 分压比
    th = gc.threshold(rules, "BF-PWR-02")
    try:
        top = gc.config_float(text, "VBAT_DIVIDER_TOP_K")
        bot = gc.config_float(text, "VBAT_DIVIDER_BOT_K")
        ratio = (top + bot) / bot
        metrics.update({"top_k": top, "bot_k": bot, "ratio": round(ratio, 6)})
        checks.append(gc.check("BF-PWR-02", top == th["top_k"] and bot == th["bot_k"] and abs(ratio - th["ratio"]) < 1e-9,
                               {"top_k": top, "bot_k": bot, "ratio": round(ratio, 6), "expected_ratio": th["ratio"]}))
    except Exception as e:  # noqa: BLE001
        checks.append(gc.check("BF-PWR-02", False, {"error": str(e)}))
        ratio = None

    # 3) ADC 引脚电压
    th = gc.threshold(rules, "BF-PWR-03")
    try:
        full = gc.config_float(text, "VBAT_FULL_V")
        if ratio is None:
            raise ValueError("分压比不可用，无法计算 ADC 电压")
        adc = full / ratio
        metrics.update({"full_v": full, "adc_full_v": round(adc, 4)})
        ok = abs(full - th["full_v"]) <= 1e-9 and abs(adc - th["adc_full_v"]) <= th["tol"] and adc < th["adc_max_v"]
        checks.append(gc.check("BF-PWR-03", ok,
                               {"full_v": full, "adc_full_v": round(adc, 4), "expected_adc_v": th["adc_full_v"],
                                "adc_max_v": th["adc_max_v"], "limit_ok": adc < th["adc_max_v"]}))
    except Exception as e:  # noqa: BLE001
        checks.append(gc.check("BF-PWR-03", False, {"error": str(e)}))

    # 4) 阈值单调性
    th = gc.threshold(rules, "BF-PWR-04")
    try:
        vals = {k: gc.config_float(text, f"VBAT_{k.upper()}_V") for k in ("full", "warn", "crit", "cutoff")}
        monotonic = vals["full"] > vals["warn"] > vals["crit"] > vals["cutoff"]
        ok = monotonic and all(abs(vals[k] - th[k]) <= 1e-9 for k in th)
        checks.append(gc.check("BF-PWR-04", ok, {"values": vals, "expected": th, "monotonic": monotonic}))
    except Exception as e:  # noqa: BLE001
        checks.append(gc.check("BF-PWR-04", False, {"error": str(e)}))

    return gc.build_result("battery", "BF-PWR", checks, metrics)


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
