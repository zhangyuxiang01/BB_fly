import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';
import { C, FONT } from '../theme';
import { Tag, Panel, Kicker, BeatBars, fadeUp } from '../components/Fx';
import { clamp, beatPulse, FPB } from '../fx';

/* ---------------- 12 · 背面丝印 / 版本工艺 ---------------- */
const SILK = [
  { t: 'BFLY-FCS V7.0', d: '正面版本号', c: C.brandSoft },
  { t: 'REV7.0 4L1.6', d: '版本 · 层数 · 板厚', c: C.ai },
  { t: 'JLCPCB 4L 1.6MM 1OZ', d: '工艺标注', c: C.amber },
];
export const Scene12Details: React.FC = () => {
  const f = useCurrentFrame();
  const flip = interpolate(f, [8, 70], [0, 180], { extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad) });
  const zoom = interpolate(f, [0, 198], [1.02, 1.1]);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(900px 680px at 70% 44%, rgba(47,123,255,${0.18 + 0.08 * beatPulse(f)}), transparent 66%)` }} />
      <div style={{ position: 'absolute', left: 88, top: 116, ...fadeUp(f, 0, 10) }}><Kicker index="09" text="出板 · 丝印与版本标注" /></div>
      <div style={{ position: 'absolute', right: 88, top: 112 }}><Tag text="真实丝印修正 · step3_fix.out.json" color={C.green} /></div>
      <div style={{ position: 'absolute', right: -40, top: 130, width: 1180, height: 700, perspective: 1600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Img src={staticFile('ray/hero_960.png')} style={{ width: 1000, objectFit: 'contain', transform: `scale(${zoom}) rotateY(${flip}deg) rotate(-2deg)`, filter: `drop-shadow(0 30px 60px rgba(0,0,0,0.7)) contrast(1.05)`, boxShadow: `0 0 60px rgba(47,123,255,0.22)` }} />
      </div>
      <div style={{ position: 'absolute', left: 96, top: 200, width: 720 }}>
        <div style={{ fontFamily: FONT.zh, fontSize: 40, fontWeight: 800, color: C.text, ...fadeUp(f, 6, 12) }}>板子自己会说话</div>
        {SILK.map((s, i) => {
          const t = clamp((f - 26 - i * 18) / 12);
          return (
            <div key={s.t} style={{ marginTop: 18, padding: '16px 22px', borderRadius: 11, border: `1px solid ${s.c}88`, backgroundColor: `${s.c}12`, opacity: t, transform: `translateX(${(1 - t) * 30}px)`, boxShadow: t > 0.9 ? `0 0 28px ${s.c}33` : 'none' }}>
              <div style={{ fontFamily: FONT.mono, fontSize: 27, fontWeight: 700, color: s.c }}>{s.t}</div>
              <div style={{ marginTop: 5, fontFamily: FONT.zh, fontSize: 19, color: C.dim }}>{s.d}</div>
            </div>
          );
        })}
        <div style={{ marginTop: 22, ...fadeUp(f, 88, 14) }}>
          <Tag text="125 位号重排 · 0 压焊盘 / 互叠 / 出框" color={C.green} />
        </div>
      </div>
      <div style={{ position: 'absolute', left: 96, top: 660, width: 700, ...fadeUp(f, 100, 14) }}>
        <div style={{ padding: '16px 20px', borderRadius: 11, border: `1px solid ${C.line}`, backgroundColor: 'rgba(10,16,28,0.9)', fontFamily: FONT.mono, fontSize: 18, lineHeight: 1.8, color: '#BFCBE0' }}>
          <div style={{ color: C.amber, fontFamily: FONT.zh, fontSize: 20, fontWeight: 700 }}>真实修正记录</div>
          BFLY-FCS V1.0 → <span style={{ color: C.ai }}>BFLY-FCS V7.0</span><br />
          REV1.0 4L1.6 → <span style={{ color: C.ai }}>REV7.0 4L1.6</span><br />
          saved: true · DRC 复检 passed / totalCount: 0
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- 13 · 内置光追 ---------------- */
export const Scene13Raytracer: React.FC = () => {
  const f = useCurrentFrame();
  const zoom = interpolate(f, [0, 162], [1.0, 1.16]);
  const sweepX = interpolate(f, [10, 140], [-400, 1500], { extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: -120, top: 60, width: 1400, height: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <Img src={staticFile('ray/hero_960.png')} style={{ width: 1180, objectFit: 'contain', transform: `scale(${zoom}) rotate(-1deg)`, filter: 'drop-shadow(0 40px 80px rgba(0,0,0,0.8)) contrast(1.06)', mixBlendMode: 'screen' }} />
        <div style={{ position: 'absolute', left: sweepX, top: 0, width: 180, height: '100%', background: `linear-gradient(90deg, transparent, rgba(53,224,194,0.16), transparent)`, transform: 'skewX(-18deg)' }} />
      </div>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(4,7,13,0.2) 0%, transparent 55%, rgba(4,7,13,0.8) 100%)' }} />
      <div style={{ position: 'absolute', left: 88, top: 116, ...fadeUp(f, 0, 10) }}><Kicker index="09" text="内置光追渲染器" /></div>
      <div style={{ position: 'absolute', right: 88, top: 150, width: 620 }}>
        <Panel w={620} h={470} glow={C.brand}>
          <div style={{ height: 48, display: 'flex', alignItems: 'center', padding: '0 20px', borderBottom: `1px solid ${C.line}`, backgroundColor: '#0c1424', fontFamily: FONT.mono, fontSize: 18, color: C.dim }}>pcb_RayTracerEngine</div>
          <div style={{ padding: '24px 28px', fontFamily: FONT.mono, fontSize: 19, lineHeight: 2, color: '#BFCBE0' }}>
            <div style={{ color: C.ai }}>setRenderConfigurations({'{'}</div>
            <div style={{ paddingLeft: 20 }}>renderer, background, light,</div>
            <div style={{ paddingLeft: 20 }}>pcbMaterialConfig</div>
            <div style={{ color: C.ai }}>{'}'})</div>
            <div style={{ marginTop: 16, color: C.brandSoft }}>exportImage(960, 540)</div>
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: `1px solid ${C.line}`, color: C.green }}>
              raySaved: true · raySize: 217603 B
            </div>
            <div style={{ color: C.dimSoft, fontSize: 17 }}>rendererMaxSample: 4096 · ACES · 6 bounces</div>
          </div>
        </Panel>
        <div style={{ marginTop: 18, ...fadeUp(f, 60, 14) }}><Tag text="真实光追导出图 · 板色与喷镀可切换" color={C.green} /></div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- 14 · 七色阻焊按拍点换装 ---------------- */
const MASKS = [
  { n: '翡翠绿', en: 'Green', h: 0, c: '#22C55E' },
  { n: '科技蓝', en: 'Blue', h: 95, c: '#3B82F6' },
  { n: '哑光黑', en: 'Black', h: 175, c: '#64748B' },
  { n: '中国红', en: 'Red', h: 240, c: '#EF4444' },
  { n: '纯净白', en: 'White', h: 300, c: '#E2E8F0' },
  { n: '幻紫', en: 'Purple', h: 55, c: '#A855F7' },
  { n: '琥珀黄', en: 'Yellow', h: 145, c: '#F59E0B' },
];
export const Scene14Colors: React.FC = () => {
  const f = useCurrentFrame();
  const idx = Math.min(6, Math.floor(f / 36));
  const local = f - idx * 36;
  const m = MASKS[idx];
  const flash = Math.max(0, 1 - local / 7);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(1000px 700px at 50% 40%, ${m.c}22, transparent 66%)` }} />
      <div style={{ position: 'absolute', left: 88, top: 116, ...fadeUp(f, 0, 10) }}><Kicker index="09" text="七色阻焊 · 按拍点换装" /></div>
      <div style={{ position: 'absolute', right: 88, top: 112 }}><Tag text="阻焊配色示意 · 基于真实光追导出图" color={C.amber} /></div>
      <div style={{ position: 'absolute', left: '50%', top: 190, width: 1120, transform: 'translateX(-50%)', display: 'flex', justifyContent: 'center' }}>
        <Img src={staticFile('ray/hero_960.png')} style={{ width: 1080, objectFit: 'contain', filter: `hue-rotate(${m.h}deg) saturate(1.15) contrast(1.05) brightness(${1 + flash * 0.3}) drop-shadow(0 40px 70px rgba(0,0,0,0.75))`, boxShadow: `0 0 70px ${m.c}44`, borderRadius: 12 }} />
      </div>
      <AbsoluteFill style={{ backgroundColor: '#FFFFFF', opacity: flash * 0.12, pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 760, display: 'flex', justifyContent: 'center', gap: 14 }}>
        {MASKS.map((x, i) => (
          <div key={x.n} style={{ padding: '10px 18px', borderRadius: 10, border: `2px solid ${i === idx ? x.c : C.line}`, backgroundColor: i === idx ? `${x.c}22` : 'rgba(10,16,28,0.85)', boxShadow: i === idx ? `0 0 28px ${x.c}66` : 'none', transform: `scale(${i === idx ? 1.08 : 1})`, textAlign: 'center' }}>
            <div style={{ width: 26, height: 26, borderRadius: 6, backgroundColor: x.c, margin: '0 auto 6px', boxShadow: `0 0 14px ${x.c}` }} />
            <div style={{ fontFamily: FONT.zh, fontSize: 19, fontWeight: i === idx ? 700 : 500, color: i === idx ? C.text : C.dim }}>{x.n}</div>
            <div style={{ fontFamily: FONT.mono, fontSize: 14, color: C.dimSoft }}>{x.en}</div>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 88, top: 700, fontFamily: FONT.mono, fontSize: 19, color: C.dimSoft }}>setRenderConfigurations({'{'} pcbMaterialConfig {'}'})</div>
      <div style={{ position: 'absolute', right: 88, top: 700 }}><BeatBars count={28} color={m.c} f={f} /></div>
    </AbsoluteFill>
  );
};
