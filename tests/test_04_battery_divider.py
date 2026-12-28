#!/usr/bin/env python3
"""
测试案例 04：1S 电池分压采样与固件阈值参数一致。

验证 BOM 中 R9/R10/C15 参数、固件 bfly_config.h 分压比与电量阈值、以及满电 ADC 折算电压。
运行：python tests/test_04_battery_divider.py
"""
import csv
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BOM = ROOT / "hardware" / "Biomimetic_Butterfly_v7_FINAL_BOM_UTF8.csv"
CONFIG = ROOT / "firmware" / "main" / "bfly_config.h"


def bom_value_of(designator):
    """返回包含指定位号的 BOM 行中的 Value 字段。"""
    with open(BOM, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.reader(f))
    for row in rows[1:]:
        if designator in [d.strip() for d in row[3].split(",")]:
            return row[5]
    raise AssertionError(f"BOM 中未找到位号 {designator}")


def config_float(text, macro):
    m = re.search(rf"#define\s+{macro}\s+([0-9.]+)f?", text)
    if not m:
        raise AssertionError(f"bfly_config.h 缺少宏 {macro}")
    return float(m.group(1))


class TestBatteryDivider(unittest.TestCase):
    def test_battery_divider(self):
        # 1) BOM 参数
        self.assertEqual(bom_value_of("R9"), "100kΩ")
        self.assertEqual(bom_value_of("R10"), "100kΩ")
        self.assertEqual(bom_value_of("C15"), "100nF")

        # 2) 固件分压比 = (100k + 100k) / 100k = 2.0
        text = CONFIG.read_text(encoding="utf-8")
        top = config_float(text, "VBAT_DIVIDER_TOP_K")
        bot = config_float(text, "VBAT_DIVIDER_BOT_K")
        self.assertEqual((top, bot), (100.0, 100.0))
        ratio = (top + bot) / bot
        self.assertAlmostEqual(ratio, 2.0, places=6)

        # 3) 1S 电量阈值：满充 > 告警 > 临界 > 截止，且为单调递减
        full = config_float(text, "VBAT_FULL_V")
        warn = config_float(text, "VBAT_WARN_V")
        crit = config_float(text, "VBAT_CRIT_V")
        cutoff = config_float(text, "VBAT_CUTOFF_V")
        self.assertEqual(full, 4.35)
        self.assertEqual((warn, crit, cutoff), (3.75, 3.50, 3.35))
        self.assertTrue(full > warn > crit > cutoff, "阈值必须单调递减")

        # 4) 满充 4.35 V 经 2:1 分压 -> ADC 引脚 2.175 V（ESP32 ADC 量程内）
        adc_full = full / ratio
        self.assertAlmostEqual(adc_full, 2.175, places=3)
        self.assertLess(adc_full, 3.3, "ADC 引脚电压不得超过 3.3V")


if __name__ == "__main__":
    print("预期结果: PASS（R9/R10=100kΩ、C15=100nF，分压比 2.0，满充 4.35V→2.175V，阈值 4.35/3.75/3.50/3.35）")
    unittest.main(verbosity=2)
