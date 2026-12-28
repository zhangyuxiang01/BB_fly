#!/usr/bin/env python3
"""单元测试：闸门输出与预期一致 + 负向样本能被拦截。

运行: python -m unittest discover -s tests -v   （在 skill 目录下）
      python tests/test_gates.py
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1]
PROJECT = SKILL.parents[1]
TOOLS = SKILL / "tools"
EXPECTED = SKILL / "cases" / "case1_v7_board" / "expected"

sys.path.insert(0, str(TOOLS))
import battery_gate  # noqa: E402
import clearance_gate  # noqa: E402
import deliverable_gate  # noqa: E402
import gate_common  # noqa: E402
import netlist_gate  # noqa: E402

GATES = {
    "deliverable": TOOLS / "deliverable_gate.py",
    "netlist": TOOLS / "netlist_gate.py",
    "clearance": TOOLS / "clearance_gate.py",
    "battery": TOOLS / "battery_gate.py",
}


def run_cli(script: Path, *extra: str) -> tuple[int, dict]:
    proc = subprocess.run(
        [sys.executable, str(script), "--root", str(PROJECT), *extra],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    return proc.returncode, json.loads(proc.stdout)


def make_project_copy(tmp: Path) -> Path:
    """复制闸门依赖的最小项目影子（hardware/final-check/firmware）。"""
    root = tmp / "proj"
    for rel in ("hardware", "final-check", "firmware/main"):
        shutil.copytree(PROJECT / rel, root / rel)
    return root


class TestGoldenReports(unittest.TestCase):
    """4 个闸门 CLI 对当前项目输出的 JSON 必须与 expected/ 下归档完全一致。"""

    def test_gate_reports_match_expected(self):
        for name, script in GATES.items():
            with self.subTest(gate=name):
                code, report = run_cli(script)
                expected = json.loads((EXPECTED / f"{name}_gate.json").read_text(encoding="utf-8"))
                self.assertEqual(code, 0, f"{name} 闸门应通过（exit 0）")
                self.assertTrue(report["passed"], f"{name} 闸门应 passed=true")
                self.assertEqual(report, expected)

    def test_audit_all_cli(self):
        proc = subprocess.run(
            [sys.executable, str(TOOLS / "audit_all.py"), "--root", str(PROJECT)],
            capture_output=True, text=True, encoding="utf-8", errors="replace",
        )
        report = json.loads(proc.stdout)
        expected = json.loads((EXPECTED / "audit_report.json").read_text(encoding="utf-8"))
        self.assertEqual(proc.returncode, 0)
        self.assertEqual(report, expected)
        self.assertEqual(report["summary"], {"gates": 4, "gates_passed": 4, "checks": 17,
                                             "checks_passed": 17, "failed_gates": []})

    def test_every_rule_is_checked_once(self):
        rules = gate_common.load_rules()
        seen = []
        for fn in (deliverable_gate.run, netlist_gate.run, clearance_gate.run, battery_gate.run):
            seen += [c["rule"] for c in fn(PROJECT)["checks"]]
        self.assertEqual(len(seen), len(rules), "每条规则应恰好被检查一次")
        self.assertEqual(set(seen), set(rules), "规则 JSON 与闸门实现必须一一对应")


class TestNegativeSamples(unittest.TestCase):
    """篡改影子工程，确认闸门确实会拦截（防止全部恒真）。"""

    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory(prefix="bfly_neg_")
        self.root = make_project_copy(Path(self._tmp.name))

    def tearDown(self):
        self._tmp.cleanup()

    def test_gerber_missing_entry(self):
        prefix = gate_common.final_prefix(self.root)
        path = self.root / "hardware" / f"{prefix}_Gerber.zip"
        with zipfile.ZipFile(path) as z:
            items = [(i, z.read(i.filename)) for i in z.infolist()]
        with zipfile.ZipFile(path, "w") as z:
            for info, data in items:
                if info.filename != "FlyingProbeTesting.json":
                    z.writestr(info, data)
        res = deliverable_gate.run(self.root)
        self.assertFalse(res["passed"])
        self.assertIn("BF-DLV-01", res["failed"])

    def test_bom_qty_tampered(self):
        prefix = gate_common.final_prefix(self.root)
        bom = self.root / "hardware" / f"{prefix}_BOM_UTF8.csv"
        text = bom.read_text(encoding="utf-8-sig")
        rows = text.splitlines()
        # 第 2 行（首条物料）数量 +1：61 行不变但合计 126
        cells = rows[1].split(",")
        cells[1] = str(int(cells[1]) + 1)
        rows[1] = ",".join(cells)
        bom.write_text("\n".join(rows) + "\n", encoding="utf-8-sig")
        res = deliverable_gate.run(self.root)
        self.assertFalse(res["passed"])
        self.assertIn("BF-DLV-02", res["failed"])

    def test_version_silk_rolled_back(self):
        fv = self.root / "final-check" / "fix_verify.json"
        d = json.loads(fv.read_text(encoding="utf-8"))
        d["versionStringsAfter"] = ["BFLY-FCS V1.0", "REV1.0 4L1.6"]
        fv.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
        res = deliverable_gate.run(self.root)
        self.assertFalse(res["passed"])
        self.assertIn("BF-DLV-05", res["failed"])

    def test_netlist_pin_removed(self):
        prefix = gate_common.final_prefix(self.root)
        net = self.root / "hardware" / f"{prefix}_Netlist.net"
        lines = net.read_text(encoding="utf-8", errors="replace").splitlines()
        out, in_vbat = [], False
        for ln in lines:
            if ln.strip() == "VBAT_ADC":
                in_vbat = True
                out.append(ln)
                continue
            if in_vbat:
                if ln.strip().startswith("C15-1"):
                    continue  # 删除 C15-1 引脚
                if ln.strip() == ")":
                    in_vbat = False
            out.append(ln)
        net.write_text("\n".join(out) + "\n", encoding="utf-8")
        res = netlist_gate.run(self.root)
        self.assertFalse(res["passed"])
        self.assertIn("BF-NET-04", res["failed"])

    def test_clearance_regressed(self):
        s = self.root / "final-check" / "u3_recheck_summary.json"
        d = json.loads(s.read_text(encoding="utf-8"))
        d["u1u3"]["u3Box"] = [676.181, 1996.181, 873.819, 2238.0]  # U3 顶边逼近 U1 底边
        s.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
        res = clearance_gate.run(self.root)
        self.assertFalse(res["passed"])
        self.assertIn("BF-CLR-02", res["failed"])

    def test_battery_threshold_swapped(self):
        cfg = self.root / "firmware" / "main" / "bfly_config.h"
        text = cfg.read_text(encoding="utf-8")
        text = text.replace("#define VBAT_FULL_V             4.35f", "#define VBAT_FULL_V             4.25f")
        cfg.write_text(text, encoding="utf-8")
        res = battery_gate.run(self.root)
        self.assertFalse(res["passed"])
        self.assertIn("BF-PWR-03", res["failed"])
        self.assertIn("BF-PWR-04", res["failed"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
