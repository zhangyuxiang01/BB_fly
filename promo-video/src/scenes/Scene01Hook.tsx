import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate } from 'remotion';
import { C, FONT } from '../theme';

const CONCEPTS = [
  'images/brass_clockwork_butterfly.png',
  'images/cyber_neon_butterfly.png',
  'images/fiber_optic_butterfly.png',
  'images/solar_space_butterfly.png',
  'images/stealth_drone_butterfly.png',
  'images/titanium_recon_butterfly.png',
];

export const Scene01Hook: React.FC = () => {
  const frame = useCurrentFrame();

  if (frame < 54) {
    const idx = Math.min(5, Math.floor(frame / 9));
    const local = frame - idx * 9;
    const scale = interpolate(local, [0, 8], [1.1, 1.02]);
    const dir = idx % 2 === 0 ? 1 : -1;
    const tx = interpolate(local, [0, 8], [-18 * dir, 18 * dir]);
    return (
      <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: C.bg }}>
        <Img
          src={staticFile(CONCEPTS[idx])}
          style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${scale}) translateX(${tx}px)`,
            filter: 'brightness(0.82) saturate(1.08) contrast(1.04)',
          }}
        />
        <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(4,7,13,0.9) 0%, rgba(4,7,13,0.25) 48%, rgba(4,7,13,0.75) 100%)' }} />
        <AbsoluteFill style={{ background: 'linear-gradient(0deg, rgba(4,7,13,0.9) 0%, transparent 42%)' }} />
        <div style={{ position: 'absolute', top: 112, left: 96, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.amber }} />
          <div style={{ fontFamily: FONT.zh, fontSize: 22, letterSpacing: 3, color: C.amber }}>概念画面 · 示意</div>
        </div>
        <div style={{ position: 'absolute', left: 96, top: 250, width: 1100 }}>
          <div style={{ fontFamily: FONT.num, fontSize: 22, letterSpacing: 5, color: C.brandSoft, fontWeight: 600 }}>BIOMIMETIC BUTTERFLY · JLCEDA PRO CLI</div>
          <div style={{ marginTop: 16, fontFamily: FONT.zh, fontSize: 92, fontWeight: 800, color: C.text, lineHeight: 1.1, letterSpacing: 1 }}>
            一块会飞的板
          </div>
          <div style={{ marginTop: 14, fontFamily: FONT.zh, fontSize: 40, fontWeight: 500, color: '#C7D3E8' }}>从一句话需求，到可打样</div>
        </div>
        <div style={{ position: 'absolute', left: 96, bottom: 220, fontFamily: FONT.mono, fontSize: 22, color: C.dim }}>concept frames · AI generated · 非实物</div>
      </AbsoluteFill>
    );
  }

  const p = frame - 54;
  const fade = interpolate(p, [0, 12], [0, 1], { extrapolateRight: 'clamp' });
  const boardScale = interpolate(p, [0, 54], [1.07, 1.14]);
  const titleY = interpolate(fade, [0, 1], [24, 0]);
  const cursorOn = Math.floor(p / 9) % 2 === 0;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: C.bg }}>
      <AbsoluteFill style={{ background: 'radial-gradient(900px 700px at 73% 42%, rgba(47,123,255,0.28), transparent 62%)' }} />
      <div style={{ position: 'absolute', right: -60, top: 40, width: 1120, height: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Img
          src={staticFile('ray/hero_960.png')}
          style={{
            width: 1080,
            height: 608,
            objectFit: 'contain',
            transform: `scale(${boardScale}) rotate(-1deg)`,
            filter: 'drop-shadow(0 30px 60px rgba(0,0,0,0.65)) contrast(1.04)',
            mixBlendMode: 'screen',
          }}
        />
      </div>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(4,7,13,0.98) 0%, rgba(4,7,13,0.86) 34%, rgba(4,7,13,0.12) 62%, rgba(4,7,13,0.35) 100%)' }} />
      <AbsoluteFill style={{ background: 'linear-gradient(0deg, rgba(4,7,13,0.92) 0%, transparent 36%)' }} />
      <div style={{ position: 'absolute', left: 96, top: 170, width: 980, opacity: fade, transform: `translateY(${titleY}px)` }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, padding: '8px 16px', borderRadius: 999, border: `1px solid rgba(53,224,194,0.45)`, backgroundColor: 'rgba(53,224,194,0.10)' }}>
          <span style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: C.ai, boxShadow: `0 0 12px ${C.ai}` }} />
          <span style={{ fontFamily: FONT.zh, fontSize: 21, letterSpacing: 2, color: C.ai, fontWeight: 600 }}>嘉立创EDA CLI 能力宣发片</span>
        </div>
        <div style={{ marginTop: 34, fontFamily: FONT.zh, fontSize: 76, fontWeight: 800, lineHeight: 1.16, color: C.text, letterSpacing: 1 }}>
          AI 用嘉立创EDA <span style={{ color: C.brandSoft }}>CLI</span>
          <br />
          设计一块仿生蝴蝶飞控板
        </div>
        <div style={{ marginTop: 26, fontFamily: FONT.zh, fontSize: 29, color: '#AEBBD2', fontWeight: 400, lineHeight: 1.5 }}>
          从一句话需求，到 DRC 0 / 飞线 0、制造文件导出的一轮真实操作
        </div>
        <div style={{ marginTop: 34, display: 'flex', gap: 14 }}>
          {['125 器件', '96 网络', '4 层 · 30×80 mm'].map((chip) => (
            <div key={chip} style={{ padding: '10px 20px', borderRadius: 10, border: `1px solid ${C.line}`, backgroundColor: 'rgba(10,16,28,0.85)', fontFamily: FONT.zh, fontSize: 24, color: C.text, fontWeight: 600 }}>
              {chip}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 46, display: 'inline-flex', alignItems: 'center', padding: '16px 24px', borderRadius: 14, border: `1px solid ${C.line}`, backgroundColor: 'rgba(6,10,18,0.92)', boxShadow: '0 16px 40px rgba(0,0,0,0.45)' }}>
          <span style={{ fontFamily: FONT.mono, fontSize: 28, color: C.ai, fontWeight: 700 }}>{'>'}_</span>
          <span style={{ marginLeft: 14, fontFamily: FONT.mono, fontSize: 28, color: C.text }}>lceda-pro</span>
          <span style={{ marginLeft: 6, display: 'inline-block', width: 14, height: 30, backgroundColor: cursorOn ? C.ai : 'transparent', verticalAlign: 'middle' }} />
        </div>
      </div>
      <div style={{ position: 'absolute', left: 96, bottom: 232, fontFamily: FONT.mono, fontSize: 18, color: C.dim, opacity: fade }}>真实光追渲染 · PCB_RayTracerEngine.exportImage()</div>
    </AbsoluteFill>
  );
};
