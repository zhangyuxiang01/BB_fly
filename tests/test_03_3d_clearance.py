#!/usr/bin/env python3
"""
测试案例 03：关键器件 3D 本体间隙（U1 / U3 不重叠）。

验证 U3（CH9102X）位置与 U1（ESP32-S3-WROOM-1）同层 3D 本体无碰撞、Y 向留有间隙。
运行：python tests/test_03_3d_clearance.py
"""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SUMMARY = ROOT / "final-check" / "u3_recheck_summary.json"
MASTER = ROOT / "final-check" / "component_master.json"


class Test3DClearance(unittest.TestCase):
    def test_3d_clearance(self):
        data = json.loads(SUMMARY.read_text(encoding="utf-8"))
        u = data["u1u3"]

        # 1) 同层且 3D 本体碰撞列表为空
        self.assertTrue(u["sameLayer"], "U1/U3 应在同一贴装面（顶层）")
        self.assertEqual(data.get("bodies3dCollisions", []), [], "存在 3D 本体碰撞")

        # 2) Y 向间隙 > 0：U1 底边 - U3 顶边
        gap_mil = u["u1Box"][1] - u["u3Box"][3]
        self.assertAlmostEqual(gap_mil, 44.194, places=3, msg="U1/U3 Y 向间隙应为 44.194 mil")
        self.assertAlmostEqual(u["signedGapMil"], 44.194, places=3)
        self.assertGreater(gap_mil, 0, "U1 与 U3 本体投影发生重叠")

        # 3) 换算毫米：44.194 mil × 0.0254 = 1.1225 mm
        self.assertAlmostEqual(gap_mil * 0.0254, 1.1225, places=3)

        # 4) 主表坐标与旋转：U3 = (19.304, 54.102) mm / 180° / 顶层
        master = json.loads(MASTER.read_text(encoding="utf-8"))
        by_des = {r["位号"]: r for r in master}
        u3, u1 = by_des["U3"], by_des["U1"]
        self.assertEqual(u3["中心X(mm)"], "19.304")
        self.assertEqual(u3["中心Y(mm)"], "54.102")
        self.assertEqual(u3["旋转(°)"], "180")
        self.assertEqual(u3["贴装层"], "顶层 Top")
        self.assertEqual(u1["贴装层"], "顶层 Top")
        self.assertEqual(u1["中心X(mm)"], "14.605")
        self.assertEqual(u1["中心Y(mm)"], "69.596")


if __name__ == "__main__":
    print("预期结果: PASS（U1/U3 不重叠，Y 向间隙 44.194 mil = 1.1225 mm，3D 碰撞 0）")
    unittest.main(verbosity=2)
