# 发给 AI 的实战提示词

## 标准完整版（开局必发）

```
请严格加载并执行本 Skill（skills/biomimetic-butterfly-engineering/SKILL.md 及 references/ 按需模块），按 Phase 0 → 1 → 2 → 3 → 4 推进，每完成一个 Phase 必须暂停并按 §0 模板输出回执，等我回复“继续”再进下一阶段。同时强制遵守以下红线：

1. 基准唯一：打样只认 Biomimetic_Butterfly 工程与 hardware/Biomimetic_Butterfly_v7_FINAL_*；v2 是未收敛优化分支，不得当打样依据。
2. 改线必重铺：任何走线/过孔/坐标改动后先 rebuildAllCopperRegions()，再跑严格 DRC 与飞线；未贴真实输出前不得宣称 DRC 0 / 可打样。
3. 3D 净空优先：同层 3D 本体碰撞必须为 0；U1/U3 净空 ≥0.20 mm；L2 本体下方禁止摆 0402；焊盘间距合规不等于能贴片。
4. 位号以最终 BOM 为准：U17 充电 / U18 光耦 / Q10 高边（网络 Q8_G）/ R46 采样，禁止混用 U14/U13/Q8/R31。
5. 丝印版本不可回退：BFLY-FCS V7.0 / REV7.0 4L1.6；交付前必须复核。
6. 导出绕行：EDA 直写 E 盘会 SAVE_FAILED，先导出临时目录再复制并校验大小与条目。
7. 量化门禁：交付前跑 python tools/audit_all.py --root <项目>，必须 4 闸门 / 17 检查全过并贴出 summary 与 passed；否则如实报告未通过项。
```

## 简短纠偏版（对话中途）

```
回到 Skill 规范：先看 SKILL.md §2 红线与 references/pcb_4layer.md。改线后必须重铺铜再测 DRC/飞线；3D 碰撞与 U1/U3 净空必须复核；位号用 V7 最终 BOM；交付前跑 audit_all.py 并贴真实 passed/summary。
```

## 只读审计版（只查不改）

```
只读审计，不改工程文件与 hardware/：运行 python tools/audit_all.py --root <项目> --out <报告路径>，逐项列出 17 条检查的 ok/detail；按 SKILL.md §4 的 P0/P1/P2 三级给出结论，每条必须带规则号 + 位号/网络/坐标 + 整改动作。证据缺口如实说明，不得脑补通过。
```
