#!/usr/bin/env python3
"""
统一测试入口：逐案例运行 tests/test_*.py，打印 PASS/FAIL 与预期结果。
用法:
    python tests/run_all.py [--json out.json]
退出码: 0=全部通过; 1=存在失败。
"""
import argparse
import json
import sys
import unittest
from pathlib import Path

TESTS_DIR = Path(__file__).resolve().parent

# 与 README 测试案例表一致
EXPECTED = {
    "test_01_deliverable_integrity": "Gerber 18 条目 / BOM 61 行 125 器件 / 位号三方一致",
    "test_02_netlist_consistency": "96 网络 / 421 引脚，三份网表 0 差异",
    "test_03_3d_clearance": "U1/U3 不重叠，Y 向间隙 44.194 mil = 1.1225 mm",
    "test_04_battery_divider": "分压比 2.0，满充 4.35V→ADC 2.175V，阈值递减",
}


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", dest="json_out")
    args = ap.parse_args()

    sys.path.insert(0, str(TESTS_DIR))
    suite = unittest.TestLoader().discover(str(TESTS_DIR), pattern="test_*.py")
    result = unittest.TextTestRunner(verbosity=2).run(suite)

    print("\n== 预期结果对照 ==")
    for mod, expected in EXPECTED.items():
        print(f"  {mod}: {expected}")

    total = result.testsRun
    failed = len(result.failures) + len(result.errors)
    passed = total - failed
    print(f"\n汇总: {passed}/{total} 通过")
    ok = failed == 0 and total > 0
    print("结果:", "ALL PASS" if ok else "FAILED")

    if args.json_out:
        Path(args.json_out).write_text(json.dumps(
            {"total": total, "passed": passed, "failed": failed,
             "failures": [str(t) for t, _ in result.failures],
             "errors": [str(t) for t, _ in result.errors]},
            ensure_ascii=False, indent=2), encoding="utf-8")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
