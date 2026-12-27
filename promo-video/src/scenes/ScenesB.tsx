import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';
import { C, FONT } from '../theme';
import { Tag, Panel, Kicker, BeatBars, Stat, fadeUp } from '../components/Fx';
import { clamp, beatPulse, rnd, FPB } from '../fx';

/* deterministic 45-degree-style track field */
const TRACKS = Array.from({ length: 150 }, (_, i) => {
  const x = 60 + rnd(i * 7 + 1) * 1700;
  const y = 130 + rnd(i * 7 + 2) * 660;
  const len = 40 + rnd(i * 7 + 3) * 150;
  const diag = rnd(i * 7 + 4) > 0.62;
  const layer = i % 4;
  return { x, y, len, diag, layer, w: 1.5 + rnd(i * 5) * 2.2 };
});
const LAYERS = [
  { id: '1', name: 'Top', color: '#FF5B5B' },
  { id: '15', name: 'Inner1', color: '#FFB224' },
  { id: '16', name: 'Inner2', color: '#3DDC84' },
  { id: '2', name: 'Bottom', color: '#2F7BFF' },
];

/* ---------------- 08 · 布局布线 ---------------- */
export const Scene08Layout: React.FC = () => {
  const f = useCurrentFrame();
  const p = clamp(f / 560);
  const shown = Math.floor(p * TRACKS.length);
  const activeLayer = Math.min(3, Math.floor(f / 150));
  const pulse = beatPulse(f);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <Img src={staticFile('gui/client_window.png')} style={{ position: 'absolute', width: 1920, transform: `scale(${interpolate(f, [0, 666], [1.03, 1.13])})`, filter: 'brightness(0.34) saturate(0.75)' }} />
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(4,7,13,0.82) 0%, rgba(4,7,13,0.35) 45%, rgba(4,7,13,0.86) 100%)` }} />
      <svg width={1920} height={880} style={{ position: 'absolute', left: 0, top: 0, opacity: 0.9 }}>
        {TRACKS.slice(0, shown).map((t, i) => {
          const col = LAYERS[t.layer].color;
          const on = t.layer === activeLayer;
          const d = t.diag
            ? `M ${t.x} ${t.y} l ${t.len * 0.55} ${-t.len * 0.55} l ${t.len} 0`
            : `M ${t.x} ${t.y} l ${t.len} 0 l 0 ${t.len * 0.4}`;
          return <path key={i} d={d} fill="none" stroke={col} strokeWidth={t.w} opacity={on ? 0.75 + 0.25 * pulse : 0.18} style={{ filter: on ? `drop-shadow(0 0 5px ${col})` : 'none' }} />;
        })}
        {TRACKS.slice(0, shown).filter((_, i) => i % 9 === 0).map((t, i) => (
          <circle key={`v${i}`} cx={t.x + t.len} cy={t.y} r={4} fill="none" stroke={C.ai} strokeWidth={1.5} opacity={0.8} />
        ))}
      </svg>
      <div style={{ position: 'absolute', left: 88, top: 116, ...fadeUp(f, 0, 10) }}><Kicker index="06" text="布局布线 · 3700 段走线按连通顺序生长" /></div>
      <div style={{ position: 'absolute', right: 88, top: 112, display: 'flex', gap: 10 }}>
        <Tag text="真实工程：125 器件 / 3700 走线 / 479 过孔" color={C.green} />
        <Tag text="走线生长为数据可视化示意" color={C.amber} />
      </div>
      <div style={{ position: 'absolute', left: 88, bottom: 246, display: 'flex', gap: 16 }}>
        <Stat value={String(125)} label="器件 · 467 焊盘" color={C.brandSoft} w={250} />
        <Stat value={String(Math.round(p * 3700))} label="走线段" color={C.ai} w={250} />
        <Stat value={String(Math.round(p * 479))} label="过孔" color={C.amber} w={210} />
        <Stat value="96" label="网络" color={C.green} w={210} />
      </div>
      <div style={{ position: 'absolute', left: 88, bottom: 214, width: 1744, height: 6, borderRadius: 3, backgroundColor: C.line, overflow: 'hidden' }}>
        <div style={{ width: `${p * 100}%`, height: '100%', background: `linear-gradient(90deg, ${C.brand}, ${C.ai})`, boxShadow: `0 0 20px ${C.ai}` }} />
      </div>
      <div style={{ position: 'absolute', right: 88, bottom: 246, width: 300 }}>
        {LAYERS.map((l, i) => (
          <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 12px', borderRadius: 7, border: `1px solid ${i === activeLayer ? l.color : C.line}`, backgroundColor: i === activeLayer ? `${l.color}22` : 'rgba(10,16,28,0.8)', marginBottom: 7 }}>
            <span style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: l.color, boxShadow: i === activeLayer ? `0 0 14px ${l.color}` : 'none' }} />
            <span style={{ fontFamily: FONT.num, fontSize: 20, fontWeight: 700, color: l.color, width: 34 }}>{l.id}</span>
            <span style={{ fontFamily: FONT.zh, fontSize: 19, color: C.text }}>{l.name}</span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- 09 · 叠层 / 规则检查 ---------------- */
const RULES = [
  ['板厚 / 铜厚', '1.6 mm · 1 oz', '叠层'],
  ['线宽 / 间距', '5 / 5 mil', 'Spacing'],
  ['过孔', '12 / 6 mil', 'Drill Hole Analysis'],
  ['主覆铜', 'GND 平面 · rebuildAllCopperRegions()', 'Plane'],
  ['规则集', '自定义配置 · 8 类检查项', 'Physics / Expansion'],
  ['铜皮与丝印', 'Copper / Silkscreen / Solder Mask', 'Analysis'],
];
export const Scene09Stackup: React.FC = () => {
  const f = useCurrentFrame();
  const open = Easing.out(Easing.cubic)(clamp(f / 90));
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(900px 700px at 32% 48%, rgba(47,123,255,${0.18 + 0.08 * beatPulse(f)}), transparent 66%)` }} />
      <div style={{ position: 'absolute', left: 88, top: 116, ...fadeUp(f, 0, 10) }}><Kicker index="07" text="版图检查 · 四层叠起来看" /></div>
      <div style={{ position: 'absolute', right: 88, top: 112 }}><Tag text="真实规则配置 · 自定义配置" color={C.green} /></div>
      {/* stacked layer plates */}
      <div style={{ position: 'absolute', left: 130, top: 210, width: 820, height: 560 }}>
        {LAYERS.map((l, i) => {
          const y = 300 - i * (34 + 76 * open);
          const sc = 1 - i * 0.025;
          return (
            <div key={l.id} style={{ position: 'absolute', left: 60, top: y, width: 700 * sc, height: 150, borderRadius: 10, border: `2px solid ${l.color}`, background: `linear-gradient(120deg, ${l.color}33, rgba(10,16,28,0.92))`, boxShadow: `0 0 ${30 + 20 * beatPulse(f)}px ${l.color}55, 0 24px 40px rgba(0,0,0,0.55)`, transform: `skewY(-9deg) scale(${sc})`, display: 'flex', alignItems: 'center', padding: '0 32px', gap: 18 }}>
              <span style={{ fontFamily: FONT.num, fontSize: 46, fontWeight: 800, color: l.color, textShadow: `0 0 22px ${l.color}` }}>{l.id}</span>
              <span style={{ fontFamily: FONT.zh, fontSize: 30, fontWeight: 700, color: C.text }}>{l.name}</span>
              <span style={{ marginLeft: 'auto', fontFamily: FONT.mono, fontSize: 18, color: C.dim }}>{i === 0 ? '元件 / 信号' : i === 3 ? '元件 / 信号' : i === 1 ? 'GND 平面' : '电源 / 信号'}</span>
            </div>
          );
        })}
        <div style={{ position: 'absolute', left: 60, top: 540, fontFamily: FONT.mono, fontSize: 18, color: C.dimSoft }}>1 Top / 15 Inner1 / 16 Inner2 / 2 Bottom</div>
      </div>
      {/* rule checklist */}
      <div style={{ position: 'absolute', left: 1000, top: 178, width: 830 }}>
        <div style={{ fontFamily: FONT.zh, fontSize: 30, fontWeight: 700, color: C.text, marginBottom: 18 }}>逐项核对</div>
        {RULES.map((r, i) => {
          const on = f > 26 + i * 22;
          return (
            <div key={r[0]} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '13px 20px', borderRadius: 10, border: `1px solid ${on ? 'rgba(61,220,132,0.5)' : C.line}`, backgroundColor: on ? 'rgba(61,220,132,0.08)' : 'rgba(10,16,28,0.8)', marginBottom: 11, opacity: on ? 1 : 0.35, transform: `translateX(${(1 - clamp((f - (26 + i * 22)) / 10)) * 26}px)` }}>
              <span style={{ width: 26, height: 26, borderRadius: 7, border: `2px solid ${on ? C.green : C.dimSoft}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT.sym, fontSize: 18, color: on ? C.green : 'transparent' }}>✓</span>
              <span style={{ fontFamily: FONT.zh, fontSize: 21, color: C.text, width: 150 }}>{r[0]}</span>
              <span style={{ fontFamily: FONT.mono, fontSize: 19, color: on ? C.ai : C.dimSoft, flex: 1 }}>{r[1]}</span>
              <span style={{ fontFamily: FONT.mono, fontSize: 16, color: C.dimSoft }}>{r[2]}</span>
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: 1000, bottom: 244 }}><BeatBars count={40} f={f} color={C.brandSoft} /></div>
    </AbsoluteFill>
  );
};

/* ---------------- 10 · DRC 11 → 0 ---------------- */
export const Scene10DRC: React.FC = () => {
  const f = useCurrentFrame();
  const n = Math.max(0, 11 - Math.floor(f / 6));
  const passed = f >= 66;
  const pulse = beatPulse(f);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(800px 620px at 30% 44%, rgba(61,220,132,${0.10 + 0.12 * pulse}), transparent 66%), radial-gradient(700px 520px at 82% 70%, rgba(47,123,255,0.14), transparent 66%)` }} />
      <div style={{ position: 'absolute', left: 88, top: 116, ...fadeUp(f, 0, 8) }}><Kicker index="08" text="严格 DRC" color={C.green} /></div>
      <div style={{ position: 'absolute', left: 88, top: 190, display: 'flex', alignItems: 'baseline', gap: 26 }}>
        <span style={{ fontFamily: FONT.num, fontSize: 170, fontWeight: 800, color: passed ? C.green : C.red, lineHeight: 1, textShadow: `0 0 60px ${passed ? C.green : C.red}77` }}>{n}</span>
        <span style={{ fontFamily: FONT.zh, fontSize: 40, color: C.dim }}>条 Safe Spacing</span>
        <span style={{ fontFamily: FONT.num, fontSize: 70, color: C.dimSoft }}>→</span>
        <span style={{ fontFamily: FONT.num, fontSize: 170, fontWeight: 800, color: C.green, lineHeight: 1, opacity: passed ? 1 : 0.25, textShadow: `0 0 60px ${C.green}88` }}>0</span>
      </div>
      <div style={{ position: 'absolute', left: 96, top: 396, display: 'flex', gap: 14 }}>
        {['0 error', '0 warning', '0 unrouted', 'state: passed'].map((t, i) => (
          <div key={t} style={{ padding: '12px 22px', borderRadius: 10, border: `1px solid ${C.green}88`, backgroundColor: 'rgba(61,220,132,0.10)', fontFamily: FONT.mono, fontSize: 24, color: C.green, opacity: clamp((f - 30 - i * 8) / 8), boxShadow: `0 0 26px rgba(61,220,132,0.18)` }}>{t}</div>
        ))}
      </div>
      {/* the requested small caption about the REAL v7 repair history */}
      <div style={{ position: 'absolute', left: 96, top: 486, width: 880, ...fadeUp(f, 18, 14) }}>
        <div style={{ padding: '18px 24px', borderRadius: 12, border: `1px solid ${C.amber}77`, backgroundColor: 'rgba(255,178,36,0.06)' }}>
          <div style={{ fontFamily: FONT.zh, fontSize: 21, fontWeight: 700, color: C.amber, letterSpacing: 1 }}>v7 历史修复记录（真实）· 11 → 0</div>
          <div style={{ marginTop: 10, fontFamily: FONT.zh, fontSize: 19, lineHeight: 1.75, color: '#C6D2E6' }}>
            首轮 run_drc 报 11 条 Safe Spacing；按 A/B/C/D/E/F/G 七个集群定位，逐处改线、换层、过孔预检并重建覆铜后清零；期间还修复过 18 条飞线与外部并发改动。最终 DRC 0 / 飞线 0，网表与原始定稿逐引脚 0 差异。
          </div>
          <div style={{ marginTop: 8, fontFamily: FONT.mono, fontSize: 16, color: C.dimSoft }}>依据：Agent.md 第 10 / 12 节与 .workbuddy/memory 工作日志 · 副本严格复检 totalCount: 0</div>
        </div>
      </div>
      <div style={{ position: 'absolute', right: 96, top: 200, width: 520 }}>
        <Panel w={520} h={430} glow={C.green}>
          <div style={{ height: 48, display: 'flex', alignItems: 'center', padding: '0 20px', borderBottom: `1px solid ${C.line}`, backgroundColor: '#0c1424', fontFamily: FONT.mono, fontSize: 18, color: C.dim }}>eda_check · run_drc</div>
          <div style={{ padding: '22px 26px', fontFamily: FONT.mono, fontSize: 20, lineHeight: 1.9, color: '#BFCBE0' }}>
            <div>{'{'}</div>
            <div style={{ paddingLeft: 18 }}><span style={{ color: C.brandSoft }}>"state"</span>: <span style={{ color: C.green }}>"passed"</span>,</div>
            <div style={{ paddingLeft: 18 }}><span style={{ color: C.brandSoft }}>"totalCount"</span>: <span style={{ color: C.green, fontWeight: 700 }}>0</span>,</div>
            <div style={{ paddingLeft: 18 }}><span style={{ color: C.brandSoft }}>"failedItems"</span>: 0,</div>
            <div style={{ paddingLeft: 18 }}><span style={{ color: C.brandSoft }}>"violations"</span>: 0,</div>
            <div style={{ paddingLeft: 18 }}><span style={{ color: C.brandSoft }}>"checkedAt"</span>: 1798371018497</div>
            <div>{'}'}</div>
            <div style={{ marginTop: 16, color: C.green, fontSize: 22, fontWeight: 700 }}>✓ DRC PASSED</div>
          </div>
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- 11 · 制造文件导出 ---------------- */
const FILES = [
  { n: 'Gerber', f: 'Biomimetic_Butterfly_v7_cli_gerber.zip', s: 322081, c: C.brandSoft, api: 'pcb_ManufactureData.exportGerber' },
  { n: 'BOM', f: 'Biomimetic_Butterfly_v7_cli_bom.csv', s: 9906, c: C.ai, api: 'pcb_ManufactureData.exportBom' },
  { n: 'Pick & Place', f: 'Biomimetic_Butterfly_v7_cli_pickplace.csv', s: 50946, c: C.amber, api: 'pcb_ManufactureData.exportPickPlace' },
  { n: 'Netlist', f: 'Biomimetic_Butterfly_v7_cli_netlist.net', s: 135422, c: C.green, api: 'pcb_ManufactureData.exportNetlist' },
];
export const Scene11Finished: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(900px 620px at 50% 34%, rgba(47,123,255,${0.16 + 0.08 * beatPulse(f)}), transparent 66%)` }} />
      <div style={{ position: 'absolute', left: 88, top: 116, ...fadeUp(f, 0, 10) }}><Kicker index="09" text="出板 · 制造文件一次导出" /></div>
      <div style={{ position: 'absolute', right: 88, top: 112 }}><Tag text="真实导出文件 · step4_export.out.json" color={C.green} /></div>
      <div style={{ position: 'absolute', left: 130, top: 200, right: 130 }}>
        {FILES.map((x, i) => {
          const t = clamp((f - 12 - i * 30) / 16);
          return (
            <div key={x.n} style={{ display: 'flex', alignItems: 'center', gap: 22, padding: '20px 28px', borderRadius: 12, border: `1px solid ${t > 0.9 ? x.c + '99' : C.line}`, backgroundColor: 'rgba(10,16,28,0.9)', boxShadow: t > 0.9 ? `0 0 34px ${x.c}33` : 'none', marginBottom: 16, opacity: t, transform: `translateY(${(1 - t) * 34}px)` }}>
              <div style={{ width: 52, height: 52, borderRadius: 12, border: `2px solid ${x.c}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT.sym, fontSize: 28, color: x.c, boxShadow: `0 0 20px ${x.c}44` }}>✓</div>
              <div style={{ width: 190 }}>
                <div style={{ fontFamily: FONT.zh, fontSize: 27, fontWeight: 700, color: C.text }}>{x.n}</div>
                <div style={{ marginTop: 3, fontFamily: FONT.mono, fontSize: 16, color: C.dimSoft }}>{x.api}</div>
              </div>
              <div style={{ flex: 1, fontFamily: FONT.mono, fontSize: 20, color: '#BFCBE0' }}>{x.f}</div>
              <div style={{ fontFamily: FONT.num, fontSize: 30, fontWeight: 700, color: x.c }}>{x.s.toLocaleString()}<span style={{ fontSize: 17, color: C.dim }}> B</span></div>
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: 130, top: 700, display: 'flex', gap: 16, alignItems: 'center', ...fadeUp(f, 130, 14) }}>
        <Tag text="SYS_FileManager · 临时目录导出后复制" color={C.brandSoft} />
        <span style={{ fontFamily: FONT.mono, fontSize: 19, color: C.dimSoft }}>errors: {'{}'} · saved: true × 4</span>
      </div>
    </AbsoluteFill>
  );
};
