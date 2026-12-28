#!/usr/bin/env python3
"""
测试案例 01：最终交付物完整性。

验证 hardware/ 下最终版 Gerber / BOM / Pick&Place 与主表数据完整且互相一致。
运行：python tests/test_01_deliverable_integrity.py
"""
import csv
import json
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HARDWARE = ROOT / "hardware"
FINAL = "Biomimetic_Butterfly_v7_FINAL"


class TestDeliverableIntegrity(unittest.TestCase):
    def test_deliverable_integrity(self):
        # 1) Gerber：18 个条目，含 4 铜层 / 丝印 / 阻焊 / 钢网 / 板框 / 钻孔 / 飞针
        gerber = HARDWARE / f"{FINAL}_Gerber.zip"
        self.assertTrue(gerber.is_file(), "缺少最终 Gerber")
        with zipfile.ZipFile(gerber) as z:
            names = z.namelist()
        self.assertEqual(len(names), 18, "Gerber 条目数应为 18")
        for required in (
            "Gerber_TopLayer.GTL",
            "Gerber_BottomLayer.GBL",
            "Gerber_InnerLayer1.G1",
            "Gerber_InnerLayer2.G2",
            "Gerber_TopSilkscreenLayer.GTO",
            "Gerber_BottomSilkscreenLayer.GBO",
            "Gerber_BoardOutlineLayer.GKO",
            "Drill_PTH_Through.DRL",
            "Drill_PTH_Through_Via.DRL",
            "FlyingProbeTesting.json",
        ):
            self.assertIn(required, names, f"Gerber 缺少 {required}")

        # 2) BOM：61 行物料，数量合计 125，位号唯一
        bom_csv = HARDWARE / f"{FINAL}_BOM_UTF8.csv"
        with open(bom_csv, encoding="utf-8-sig", newline="") as f:
            rows = list(csv.reader(f))
        self.assertEqual(rows[0][0], "No.")
        data = rows[1:]
        self.assertEqual(len(data), 61, "BOM 物料行应为 61")
        self.assertEqual(sum(int(r[1]) for r in data), 125, "BOM 数量合计应为 125")
        bom_designators = [d.strip() for r in data for d in r[3].split(",") if d.strip()]
        self.assertEqual(len(bom_designators), 125)
        self.assertEqual(len(set(bom_designators)), 125, "BOM 位号不得重复")

        # 3) Pick&Place：125 行，位号集合与 BOM 完全一致
        pnp_csv = HARDWARE / f"{FINAL}_PickAndPlace_UTF8.csv"
        with open(pnp_csv, encoding="utf-8-sig", newline="") as f:
            pnp_rows = list(csv.reader(f))
        pnp_designators = [r[0] for r in pnp_rows[1:]]
        self.assertEqual(len(pnp_designators), 125, "Pick&Place 应有 125 行")
        self.assertEqual(set(pnp_designators), set(bom_designators),
                         "Pick&Place 与 BOM 位号集合不一致")

        # 4) 主表（Word 元器件表数据源）：125 行，位号一致
        master = json.loads(
            (ROOT / "final-check" / "component_master.json").read_text(encoding="utf-8")
        )
        self.assertEqual(len(master), 125)
        self.assertEqual({r["位号"] for r in master}, set(bom_designators))


if __name__ == "__main__":
    print("预期结果: PASS（Gerber 18 条目 / BOM 61 行 125 器件 / 位号三方一致）")
    unittest.main(verbosity=2)
