import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C, FONT } from '../theme';
import { beatPulse, beatIndex, clamp, rnd, FPB } from '../fx';

/** Global always-on visual layer: HUD frame, beat glow, scan sweep, particles, grid drift */
export const FxLayer: React.FC = () => {
  const f = useCurrentFrame();
  const pulse = beatPulse(f);
  const beat = beatIndex(f);
  const sweepY = ((f * 1.35) % 1400) - 120;
  const drift = (f * 0.22) % 96;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 30 }}>
      {/* beat-driven edge glow */}
      <AbsoluteFill style={{ boxShadow: `inset 0 0 ${90 + 130 * pulse}px rgba(47,123,255,${0.06 + 0.16 * pulse})` }} />
      {/* moving horizontal scan sweep */}
      <div
        style={{
          position: 'absolute', left: 0, right: 0, top: sweepY, height: 2,
          background: `linear-gradient(90deg, transparent, rgba(53,224,194,0.55), rgba(47,123,255,0.35), transparent)`,
          opacity: 0.55, boxShadow: '0 0 26px rgba(53,224,194,0.35)',
        }}
      />
      {/* slow perspective-ish grid drift */}
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(rgba(47,123,255,0.055) 1px, transparent 1px)`,
          backgroundSize: `100% 96px`,
          backgroundPosition: `0 ${drift}px`,
          opacity: 0.5,
          maskImage: 'linear-gradient(90deg, transparent, black 18%, black 82%, transparent)',
        }}
      />
      {/* deterministic floating particles */}
      {Array.from({ length: 34 }, (_, i) => {
        const x = rnd(i * 3 + 1) * 1920;
        const y = (rnd(i * 3 + 2) * 1080 + f * (0.25 + rnd(i * 7) * 0.7)) % 1080;
        const s = 1 + rnd(i * 5) * 2.4;
        const a = 0.12 + rnd(i * 11) * 0.3;
        return <div key={i} style={{ position: 'absolute', left: x, top: y, width: s, height: s, borderRadius: s, backgroundColor: i % 4 === 0 ? C.ai : C.brandSoft, opacity: a, boxShadow: `0 0 ${s * 4}px currentColor` }} />;
      })}
      {/* corner brackets */}
      <Corner x={24} y={24} sx={1} sy={1} />
      <Corner x={1896} y={24} sx={-1} sy={1} />
      <Corner x={24} y={1056} sx={1} sy={-1} />
      <Corner x={1896} y={1056} sx={-1} sy={-1} />
      {/* side ticks */}
      <div style={{ position: 'absolute', left: 26, top: 320, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {Array.from({ length: 16 }, (_, i) => (
          <div key={i} style={{ width: i === beat % 16 ? 24 : 10, height: 2, backgroundColor: i === beat % 16 ? C.ai : 'rgba(120,150,200,0.28)', transition: 'width 120ms' }} />
        ))}
      </div>
      <div style={{ position: 'absolute', right: 28, top: 320, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-end' }}>
        {Array.from({ length: 16 }, (_, i) => (
          <div key={i} style={{ width: i === (beat + 3) % 16 ? 24 : 10, height: 2, backgroundColor: i === (beat + 3) % 16 ? C.brandSoft : 'rgba(120,150,200,0.28)' }} />
        ))}
      </div>
      {/* beat counter */}
      <div style={{ position: 'absolute', left: 8, top: 600, fontFamily: FONT.mono, fontSize: 14, color: 'rgba(131,145,171,0.6)', letterSpacing: 2, writingMode: 'vertical-rl' }}>
        BPM 100 · BEAT {String(beat).padStart(3, '0')} · TC {String(Math.floor(f / 30)).padStart(2, '0')}:{String(Math.floor(((f % 30) / 30) * 60)).padStart(2, '0')}
      </div>
    </AbsoluteFill>
  );
};

const Corner: React.FC<{ x: number; y: number; sx: number; sy: number }> = ({ x, y, sx, sy }) => (
  <div style={{ position: 'absolute', left: x - (sx < 0 ? 34 : 0), top: y - (sy < 0 ? 34 : 0), width: 34, height: 34, borderLeft: sx > 0 ? '2px solid rgba(120,160,255,0.45)' : undefined, borderRight: sx < 0 ? '2px solid rgba(120,160,255,0.45)' : undefined, borderTop: sy > 0 ? '2px solid rgba(120,160,255,0.45)' : undefined, borderBottom: sy < 0 ? '2px solid rgba(120,160,255,0.45)' : undefined }} />
);

/** Glowing panel container */
export const Panel: React.FC<{
  children: React.ReactNode;
  w?: number; h?: number; style?: React.CSSProperties; glow?: string;
}> = ({ children, w, h, style, glow = C.brand }) => (
  <div
    style={{
      width: w, height: h, borderRadius: 16,
      border: `1px solid ${C.line}`,
      background: 'linear-gradient(160deg, rgba(13,21,36,0.97), rgba(7,12,22,0.97))',
      boxShadow: `0 30px 80px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.045), 0 0 40px ${glow}18`,
      overflow: 'hidden',
      ...style,
    }}
  >
    {children}
  </div>
);

/** Small "real / illustrated" badge */
export const Tag: React.FC<{ text: string; color?: string; style?: React.CSSProperties }> = ({ text, color = C.amber, style }) => (
  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 9, padding: '7px 15px', borderRadius: 8, border: `1px solid ${color}88`, backgroundColor: `${color}18`, color, fontFamily: FONT.zh, fontSize: 20, fontWeight: 600, letterSpacing: 0.5, ...style }}>
    <span style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color, boxShadow: `0 0 12px ${color}` }} />
    {text}
  </div>
);

/** Terminal window with typed command + streaming lines */
export const Terminal: React.FC<{
  title?: string; right?: string; command: string; typed: number;
  lines: string[]; shown: number; w?: number; h?: number; style?: React.CSSProperties;
  lineColor?: (line: string, i: number) => string; lineBg?: (line: string) => string;
}> = ({ title = 'bash · lceda-pro', right = '真实 CLI 回包', command, typed, lines, shown, w = 1170, h = 700, style, lineColor, lineBg }) => (
  <Panel w={w} h={h} glow={C.ai} style={style}>
    <div style={{ height: 52, display: 'flex', alignItems: 'center', padding: '0 20px', gap: 10, borderBottom: `1px solid ${C.line}`, backgroundColor: '#0c1424' }}>
      {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <span key={c} style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c }} />)}
      <div style={{ marginLeft: 14, fontFamily: FONT.mono, fontSize: 19, color: C.dim }}>{title}</div>
      <div style={{ marginLeft: 'auto', fontFamily: FONT.mono, fontSize: 17, color: C.ai }}>{right}</div>
    </div>
    <div style={{ padding: '26px 32px 0', fontFamily: FONT.mono, fontSize: 22, lineHeight: 1.6 }}>
      <div>
        <span style={{ color: C.ai, fontWeight: 700 }}>{'$ '}</span>
        <span style={{ color: C.text }}>{command.slice(0, typed)}</span>
        {typed < command.length ? <span style={{ display: 'inline-block', width: 12, height: 24, marginLeft: 4, backgroundColor: C.ai, verticalAlign: 'middle' }} /> : null}
      </div>
      <div style={{ marginTop: 12 }}>
        {lines.slice(0, shown).map((line, i) => (
          <div key={i} style={{ color: lineColor ? lineColor(line, i) : '#BFCBE0', backgroundColor: lineBg ? lineBg(line) : 'transparent', borderLeft: `3px solid ${lineBg && lineBg(line) !== 'transparent' ? C.green : 'transparent'}`, paddingLeft: 8, whiteSpace: 'pre' }}>
            {line}
          </div>
        ))}
      </div>
    </div>
  </Panel>
);

/** Animated beat bars */
export const BeatBars: React.FC<{ count?: number; width?: number; height?: number; color?: string; f?: number }> = ({ count = 32, width = 4, height = 34, color = C.brandSoft, f = 0 }) => (
  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height }}>
    {Array.from({ length: count }, (_, i) => {
      const p = (f / FPB + i * 0.17) % 4;
      const a = 0.25 + 0.75 * Math.abs(Math.sin(p * Math.PI)) * (0.6 + 0.4 * rnd(i * 13));
      return <div key={i} style={{ width, height: height * a, background: color, borderRadius: 2, opacity: 0.35 + 0.65 * a, boxShadow: `0 0 ${8 * a}px ${color}` }} />;
    })}
  </div>
);

/** Section kicker with gradient rule */
export const Kicker: React.FC<{ index: string; text: string; color?: string }> = ({ index, text, color = C.ai }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
    <span style={{ fontFamily: FONT.num, fontSize: 22, fontWeight: 700, color, letterSpacing: 3 }}>{index}</span>
    <span style={{ width: 46, height: 2, background: `linear-gradient(90deg, ${color}, transparent)` }} />
    <span style={{ fontFamily: FONT.zh, fontSize: 22, color: C.dim, letterSpacing: 2 }}>{text}</span>
  </div>
);

/** Numeric stat tile */
export const Stat: React.FC<{ value: string; label: string; color?: string; w?: number }> = ({ value, label, color = C.text, w = 220 }) => (
  <div style={{ width: w, padding: '18px 22px', borderRadius: 12, border: `1px solid ${C.line}`, backgroundColor: 'rgba(10,16,28,0.86)', boxShadow: `inset 0 1px 0 rgba(255,255,255,0.04)` }}>
    <div style={{ fontFamily: FONT.num, fontSize: 46, fontWeight: 700, color, lineHeight: 1, textShadow: `0 0 24px ${color}55` }}>{value}</div>
    <div style={{ marginTop: 8, fontFamily: FONT.zh, fontSize: 19, color: C.dim }}>{label}</div>
  </div>
);

export const fadeUp = (f: number, at = 0, dur = 12, dist = 28) => {
  const t = clamp((f - at) / dur);
  return { opacity: t, transform: `translateY(${(1 - t) * dist}px)` };
};
