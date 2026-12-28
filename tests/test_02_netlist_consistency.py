#!/usr/bin/env python3
"""
测试案例 02：网表一致性。

验证最终 Protel2 网表与 final-check 下的原理图/PCB 网表逐引脚一致，且分压网络拓扑正确。
运行：python tests/test_02_netlist_consistency.py
"""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FINAL_NETLIST = (
    ROOT / "hardware" / "Biomimetic_Butterfly_v7_FINAL_Netlist.net"
)
SCH_NETLIST = ROOT / "final-check" / "sch_netlist.net"
PCB_NETLIST = ROOT / "final-check" / "pcb_netlist.net"


def parse_protel_netlist(path):
    """解析 Protel2 网表：返回 {网络名: {位号-引脚, ...}}。"""
    text = path.read_text(encoding="utf-8", errors="replace")
    idx = text.find("\n(\n")
    if idx < 0:
        raise ValueError(f"网表中未找到网络段: {path}")
    nets = {}
    for block in re.findall(r"\n\(\n(.*?)\n\)", text[idx:], re.S):
        lines = [ln.strip() for ln in block.splitlines() if ln.strip()]
        name = lines[0]
        nets[name] = {ln.split()[0] for ln in lines[1:]}
    return nets


class TestNetlistConsistency(unittest.TestCase):
    def test_netlist_consistency(self):
        final = parse_protel_netlist(FINAL_NETLIST)

        # 1) 规模：96 网络 / 421 引脚
        self.assertEqual(len(final), 96, "最终网表应为 96 个网络")
        self.assertEqual(sum(len(pins) for pins in final.values()), 421, "应为 421 个引脚")

        # 2) 与原理图网表、PCB 网表逐网络逐引脚比对：0 差异
        sch = parse_protel_netlist(SCH_NETLIST)
        pcb = parse_protel_netlist(PCB_NETLIST)
        self.assertEqual(set(final), set(sch), "最终网表与原理图网络名不一致")
        self.assertEqual(set(final), set(pcb), "最终网表与 PCB 网络名不一致")
        for net in final:
            self.assertEqual(final[net], sch[net], f"网络 {net} 与原理图不一致")
            self.assertEqual(final[net], pcb[net], f"网络 {net} 与 PCB 不一致")

        # 3) 分压采样网络拓扑：VBAT --R9--> VBAT_ADC --R10/C15--> GND
        self.assertEqual(
            final["VBAT_ADC"],
            {"C15-1", "R9-2", "U1-4", "R10-1"},
            "VBAT_ADC 应由 C15-1 / R9-2 / U1-4 / R10-1 组成",
        )
        self.assertIn("R9-1", final["VBAT"], "R9 高端应接 VBAT")
        self.assertIn("R10-2", final["GND"], "R10 低端应接 GND")
        self.assertIn("C15-2", final["GND"], "C15 滤波端应接 GND")


if __name__ == "__main__":
    print("预期结果: PASS（96 网络 / 421 引脚，三份网表 0 差异，VBAT_ADC 拓扑正确）")
    unittest.main(verbosity=2)
