#!/usr/bin/env python3
"""公共工具：路径定位、规则加载、BOM / 网表 / 固件宏解析、JSON 输出。仅标准库。"""
from __future__ import annotations

import csv
import json
import re
import sys
from pathlib import Path

SKILL_DIR = Path(__file__).resolve().parents[1]
DEFAULT_ROOT = SKILL_DIR.parents[1]  # <project>/skills/<skill>/tools -> <project>


def ensure_utf8_stdout() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def rules_path() -> Path:
    return SKILL_DIR / "rules" / "butterfly-rules.json"


def load_rules() -> dict:
    """返回 {rule_id: rule_dict}。"""
    data = json.loads(rules_path().read_text(encoding="utf-8"))
    return {r["id"]: r for r in data["rules"]}


def threshold(rules: dict, rule_id: str) -> dict:
    return rules[rule_id]["threshold"]


def resolve_root(argv_root: str | None) -> Path:
    root = Path(argv_root).expanduser() if argv_root else DEFAULT_ROOT
    return root.resolve()


def final_prefix(root: Path) -> str:
    """从 hardware/ 下 *_FINAL_Gerber.zip 推断统一文件名前缀。"""
    hits = sorted((root / "hardware").glob("*_FINAL_Gerber.zip"))
    if not hits:
        raise FileNotFoundError(f"hardware/ 下未找到 *_FINAL_Gerber.zip：{root}")
    return hits[0].name[: -len("_Gerber.zip")]


def read_bom(root: Path) -> tuple[list[str], list[list[str]]]:
    """返回 (表头, 数据行)。优先 UTF-8 逗号版，缺失时回退原生 UTF-16 TSV 版。"""
    prefix = final_prefix(root)
    hw = root / "hardware"
    utf8 = hw / f"{prefix}_BOM_UTF8.csv"
    raw = hw / f"{prefix}_BOM.csv"
    if utf8.is_file():
        with open(utf8, encoding="utf-8-sig", newline="") as f:
            rows = list(csv.reader(f))
    elif raw.is_file():
        with open(raw, encoding="utf-16", newline="") as f:
            rows = [r for r in csv.reader(f, delimiter="\t")]
    else:
        raise FileNotFoundError("缺少 BOM：hardware/*_FINAL_BOM_UTF8.csv")
    return rows[0], rows[1:]


def bom_value(root: Path, designator: str) -> str:
    header, rows = read_bom(root)
    col = {name: i for i, name in enumerate(header)}
    for row in rows:
        designators = [d.strip() for d in row[col["Designator"]].split(",") if d.strip()]
        if designator in designators:
            return row[col["Value"]]
    raise KeyError(f"BOM 中未找到位号 {designator}")


def parse_protel_netlist(path: Path) -> dict[str, set[str]]:
    """解析 Protel2 网表：返回 {网络名: {位号-引脚, ...}}。"""
    text = path.read_text(encoding="utf-8", errors="replace")
    idx = text.find("\n(\n")
    if idx < 0:
        raise ValueError(f"网表中未找到网络段: {path}")
    nets: dict[str, set[str]] = {}
    for block in re.findall(r"\n\(\n(.*?)\n\)", text[idx:], re.S):
        lines = [ln.strip() for ln in block.splitlines() if ln.strip()]
        if len(lines) < 2:
            continue
        name = lines[0]
        nets[name] = {ln.split()[0] for ln in lines[1:]}
    return nets


def config_float(text: str, macro: str) -> float:
    m = re.search(rf"#define\s+{macro}\s+([0-9.]+)f?", text)
    if not m:
        raise KeyError(f"bfly_config.h 缺少宏 {macro}")
    return float(m.group(1))


def load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def build_result(gate: str, prefix: str, checks: list[dict], metrics: dict | None = None) -> dict:
    failed = [c["rule"] for c in checks if not c["ok"]]
    return {
        "gate": gate,
        "rule_prefix": prefix,
        "passed": len(failed) == 0,
        "failed": failed,
        "checks": checks,
        "metrics": metrics or {},
    }


def check(rule_id: str, ok: bool, detail: dict) -> dict:
    return {"rule": rule_id, "ok": bool(ok), "detail": detail}


def dump(result: dict) -> None:
    print(json.dumps(result, ensure_ascii=False, indent=2))
